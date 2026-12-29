/* evidence.js — the Evidence Bank page

   Part of Subliminally. Plain script, loaded after evidence-logic.js. It is a
   Ritual feature: a free account sees what it is and is offered the upgrade,
   and the database refuses writes from anyone not on Ritual regardless of what
   this page does (see the policies in supabase/migrations/20261201_*).

   Deposit when you are confident. Withdraw when you are doubtful. Withdrawing
   only counts a view — nothing here deletes an entry except the explicit Delete
   button on the entry itself. */

let evTab = 'home';          // home | deposit | banked | withdraw | reveal | all
let evEntries = [];
let evLoaded = false;
let evEditingId = null;
let evPhotoUrls = {};
let evMandalaChoices = [];
let evPendingGoal = null;  // a Life Plan step to pre-link the next deposit to
let evPrefill = null;      // a draft handed over from elsewhere (e.g. a finished routine task); never saved without a tap
let evShown = null;        // the entry showing in Withdraw, for "another one"
let evQueue = [];          // the real entries a withdrawal found, in order
let evQueuePos = 0;
let evShortcut = null;     // the chosen shortcut chip on the Withdraw screen
let evMode = 'search';     // 'search' or 'surprise'
let evAll = { query: '', category: 'all', tag: '' };

const EV_PHOTO_BUCKET = 'evidence-photos';
const EV_SHORTCUTS = [['courage', 'Courage', 'courage afraid scared hard'], ['growth', 'Growth', 'growth grown progress'], ['consistency', 'Consistency', 'consistent consistency routine']];
const EV_PROMPTS = ['Show me evidence that I can do hard things', 'Remind me of a time I overcame self-doubt',
  'Show me evidence that I can be consistent', "Remind me of how far I've come", 'Show me evidence that I am capable of achieving my goals'];
function evEl(id){ return document.getElementById(id); }
function evMsg(text, kind){ const m = evEl('evMsg'); if (m){ m.textContent = text || ''; m.className = 'save-msg' + (kind ? ' ' + kind : ''); } }
function evCategoryLabel(key){ const c = EvidenceLogic.EVIDENCE_CATEGORIES.find(x => x.key === key); return c ? c.label : 'A moment that mattered'; }


function showEvidencePage(tab){
  if (!currentUser){ openAuthModal(); return; }
  document.body.setAttribute('data-view', 'evidence');
  window.scrollTo(0,0);
  history.pushState({ page:'evidence' }, '', '#evidence');
  evTab = tab || 'home';
  renderEvidenceState();
}

async function renderEvidenceState(){
  const signedOut = evEl('evidenceLocked'), upgrade = evEl('evidenceUpgrade'), panel = evEl('evidencePanel'), page = evEl('evidence');
  if (!panel) return;
  panel.style.display = 'none'; upgrade.style.display = 'none';
  page.classList.remove('pl-on');
  signedOut.style.display = currentUser ? 'none' : 'block';
  if (!currentUser) return;
  const tier = normalizeTier(await getMyTier());
  if (!tierHasFeature(tier, 'evidence_bank')){
    evEl('evidenceUpgradeText').textContent =
      `The Evidence Bank comes with Ritual — ${tierPriceText('ritual')}. Deposit real proof of what you are capable of, and take it back out on the days you doubt it.`;
    upgrade.style.display = 'block';
    return;
  }
  panel.style.display = 'block';
  page.classList.add('pl-on');
  evBody().innerHTML = '<div class="pl-sub" role="status">Opening your bank…</div>';
  await loadEvidence();
  setEvidenceTab(evTab);
}

/* Only the newest load may write the cache. Two loads can be in flight at once
   (opening the page, a save, a delete), and the slower, older one used to land
   last and put back a row that had just been deleted. */
let evLoadSeq = 0;
async function loadEvidence(){
  if (!sb || !currentUser) return;
  const mine = ++evLoadSeq;
  const { data, error } = await sb.from('evidence_entries').select('*').order('occurred_on', { ascending: false });
  if (mine !== evLoadSeq) return;
  if (error){ evEntries = []; evMsg(navigator.onLine === false ? "You're offline — your evidence will be here when you're back." : "Couldn't load your evidence — check your connection and try again.", 'err'); return; }
  const entries = data || [];
  const paths = entries.filter(e => e.photo_path).map(e => e.photo_path);
  const urls = {};
  if (paths.length){
    const { data: signed } = await sb.storage.from(EV_PHOTO_BUCKET).createSignedUrls(paths, 3600);
    (signed || []).forEach(x => { if (x.signedUrl) urls[x.path] = x.signedUrl; });
    if (mine !== evLoadSeq) return;
  }
  evEntries = entries; evLoaded = true; evPhotoUrls = urls;
  await evLoadMandalaChoices();
}

/* The goals a deposit can be tied to: the categories and steps of the active plan. */
async function evLoadMandalaChoices(){
  evMandalaChoices = [];
  try {
    const { data: plans } = await sb.from('mandala_plans').select('id').eq('archived', false).order('created_at', { ascending: true }).limit(1);
    if (!plans || !plans[0]) return;
    const { data: nodes } = await sb.from('mandala_nodes').select('id,kind,parent_id,title').eq('plan_id', plans[0].id);
    const cats = {}; (nodes || []).filter(n => n.kind === 'category').forEach(c => { cats[c.id] = c.title; });
    (nodes || []).forEach(n => {
      if (!n.title) return;
      evMandalaChoices.push({ id: n.id, label: n.kind === 'category' ? n.title : `${cats[n.parent_id] || 'Goal'} › ${n.title}` });
    });
  } catch(e){ /* the Life Plan is optional here */ }
}


function evBody(){ return evEl('evBody'); }
function evBack(){ return '<button type="button" class="pl-back" onclick="setEvidenceTab(\'home\')">\u2190 Back to Evidence Bank</button>'; }
function evCountText(){ const n = evEntries.length; return `<div class="pl-count" role="status"><b>${n}</b><span>${n === 1 ? 'moment' : 'moments'} banked</span></div>`; }
function evBurst(){ return '<div class="pl-burst" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'; }

function setEvidenceTab(tab){
  if (tab !== 'withdraw') evStopMotion();
  evTab = tab;
  evMsg('');
  const host = evBody(); if (!host) return;
  if (tab === 'deposit') renderEvidenceDeposit();
  else if (tab === 'withdraw') renderEvidenceWithdraw();
  else if (tab === 'all') renderEvidenceAll();
  else renderEvidenceHome();
  window.scrollTo(0, 0);
}

/* ---------------- HOME: the piggy bank ---------------- */
function renderEvidenceHome(){
  evEditingId = null;
  const latest = evEntries.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
  evBody().innerHTML = `
    <h2 class="sx-h">Evidence</h2>
    <p class="sx-tag">Deposit when you\u2019re confident. Withdraw when you\u2019re doubtful.</p>
    <div class="sx-bank">
      <div class="pl-pig big" id="plPig">${PlayfulArt.pigSvg({ label: 'Your lilac piggy bank' })}</div>
      ${evCountText()}
      <div class="sx-bankrow">
        <button class="pl-btn" onclick="setEvidenceTab('deposit')">Deposit</button>
        <button class="pl-btn soft" onclick="setEvidenceTab('withdraw')">Withdraw</button>
      </div>
      <h3>Recent proof</h3>
      ${latest ? `<div class="sx-ticket"><i aria-hidden="true">\u2605</i><span>${pwEscape(latest.title)}</span></div>`
        : '<p>Your bank is empty. Tap Deposit and write down one thing you did, however small.</p>'}
      <button class="pl-btn cream" onclick="setEvidenceTab('all')">All evidence</button>
    </div>
    ${PlayfulArt.prefsHtml()}`;
}

/* ---------------- DEPOSIT: the ticket ---------------- */
function renderEvidenceDeposit(prefill){
  const e = prefill || (evEditingId ? evEntries.find(x => x.id === evEditingId) : null) || evPrefill || (evPendingGoal ? { mandala_node_id: evPendingGoal } : {});
  const choices = evMandalaChoices.map(c => `<option value="${pwEscape(c.id)}"${e.mandala_node_id === c.id ? ' selected' : ''}>${pwEscape(c.label)}</option>`).join('');
  const habitNames = (typeof habitsCache !== 'undefined' && Array.isArray(habitsCache)) ? habitsCache.map(h => h.name).filter(Boolean) : [];
  const editing = !!evEditingId;
  evBody().innerHTML = `
    ${evBack()}
    <h2 class="pl-title">${editing ? 'Edit this deposit' : 'Make a deposit'}</h2>
    <p class="pl-sub">${editing ? 'Change anything, then save.' : 'Add a piece of real proof to your Evidence Bank.'}</p>
    <div class="pl-pig" style="width:min(190px,52vw);position:relative;z-index:1;margin-bottom:-6px;">${PlayfulArt.pigSvg({ label: 'The piggy bank, waiting for your deposit' })}</div>
    <form class="pl-ticket ev-form" id="evForm" onsubmit="submitEvidence(event)" novalidate>
      <div class="pl-ticket-head"><div>EVIDENCE BANK</div><h3>${PlayfulArt.star(9, 9, 8)}<span>DEPOSIT TICKET</span>${PlayfulArt.star(9, 9, 8)}</h3></div>
      <label class="ev-field"><span>Accomplishment</span>
        <input id="evTitle" type="text" maxlength="120" placeholder="I finished the thing I was afraid to start" value="${pwEscape(e.title || '')}"></label>
      <label class="ev-field"><span>What happened?</span>
        <textarea id="evDesc" rows="3" maxlength="4000" placeholder="The details, so future you believes it.">${pwEscape(e.description || '')}</textarea></label>
      <label class="ev-field"><span>What does this prove?</span>
        <textarea id="evProves" rows="2" maxlength="500" placeholder="I follow through, even when I\u2019m scared.">${pwEscape(e.proves || '')}</textarea></label>
      <div class="ev-row">
        <label class="ev-field"><span>Date</span><input id="evDate" type="date" value="${pwEscape(e.occurred_on || localDateStr())}" max="${localDateStr()}"></label>
        <label class="ev-field"><span>Category</span>
          <select id="evCategory">${EvidenceLogic.EVIDENCE_CATEGORIES.map(c => `<option value="${c.key}"${(e.category || 'moment') === c.key ? ' selected' : ''}>${pwEscape(c.label)}</option>`).join('')}</select></label>
      </div>
      <label class="ev-field"><span>Tags <em>(optional, comma separated)</em></span>
        <input id="evTags" type="text" placeholder="courage, work, consistency" value="${pwEscape((e.tags || []).join(', '))}"></label>
      <details${e.photo_path || e.mandala_node_id || e.link_kind ? ' open' : ''}><summary>${evMandalaChoices.length ? 'Photo, Life Plan goal and more' : 'Photo and more'}</summary>
        <label class="ev-field"><span>Photo or screenshot <em>(optional)</em></span>
          <input id="evPhoto" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label>
        ${e.photo_path && evPhotoUrls[e.photo_path] ? `<div class="ev-photo-keep"><img src="${pwEscape(evPhotoUrls[e.photo_path])}" alt="Your saved photo"> <span>Keeping the photo you saved. Choose a new one to replace it.</span></div>` : ''}
        <label class="ev-field"${evMandalaChoices.length ? '' : ' hidden'}><span>Connect to a Life Plan goal <em>(optional)</em></span>
          <select id="evGoal"><option value="">Not linked</option>${choices}</select></label>
        <div class="ev-row">
          <label class="ev-field"><span>Connect to</span>
            <select id="evLinkKind"><option value="">Nothing</option>
              <option value="affirmation"${e.link_kind === 'affirmation' ? ' selected' : ''}>An affirmation</option>
              <option value="habit"${e.link_kind === 'habit' ? ' selected' : ''}>A habit</option></select></label>
          <label class="ev-field"><span>Which one</span>
            <input id="evLinkLabel" type="text" maxlength="120" list="evHabitList" placeholder="I keep the promises I make to myself" value="${pwEscape(e.link_label || '')}">
            <datalist id="evHabitList">${habitNames.map(n => `<option value="${pwEscape(n)}">`).join('')}</datalist></label>
        </div>
      </details>
      <div class="save-msg" id="evFormMsg" role="alert"></div>
      <button class="pl-btn" type="submit" id="evSubmit">${editing ? 'Save changes' : 'Deposit my evidence'}</button>
      ${editing ? '<button class="pl-btn cream" type="button" onclick="cancelEvidenceEdit()">Cancel</button>' : ''}
    </form>`;
  evPrefill = null; evPendingGoal = null;   // a handed-over draft is shown once, never kept
  const t = evEl('evTitle'); if (t && !e.title) t.focus({ preventScroll: true });
}
function evFormMsg(text){ const m = evEl('evFormMsg'); if (m) m.textContent = text || ''; else evMsg(text, 'err'); }

async function submitEvidence(ev){
  ev.preventDefault();
  if (!sb || !currentUser) return;
  if (navigator.onLine === false){ evFormMsg("You're offline. Your words are still here \u2014 try again when you're back online."); return; }
  const tier = normalizeTier(await getMyTier());
  if (!EvidenceLogic.evidenceAccess(tier).canCreate){ openUpgradeModal('evidence_bank', { trigger:'evidence_deposit' }); return; }
  const checked = EvidenceLogic.validateDeposit({
    title: evEl('evTitle').value, description: evEl('evDesc').value, proves: evEl('evProves').value, occurred_on: evEl('evDate').value,
    category: evEl('evCategory').value, tags: evEl('evTags').value, mandala_node_id: evEl('evGoal').value || null,
    link_kind: evEl('evLinkKind').value || null, link_label: evEl('evLinkKind').value ? evEl('evLinkLabel').value : '',
  });
  if (!checked.ok){ evFormMsg(checked.errors[0]); return; }
  const file = evEl('evPhoto').files && evEl('evPhoto').files[0];
  const photoCheck = EvidenceLogic.checkPhoto(file);
  if (!photoCheck.ok){ evFormMsg(photoCheck.error); return; }

  const btn = evEl('evSubmit'); btn.disabled = true; evFormMsg('Saving\u2026');
  const row = Object.assign({}, checked.value, { updated_at: new Date().toISOString() });
  let id = evEditingId, oldPhoto = null, photoNote = '';
  try {
    if (evEditingId){
      oldPhoto = (evEntries.find(x => x.id === evEditingId) || {}).photo_path || null;
      const { error } = await sb.from('evidence_entries').update(row).eq('id', evEditingId);
      if (error) throw error;
    } else {
      row.user_id = currentUser.id;
      const { data, error } = await sb.from('evidence_entries').insert(row).select().single();
      if (error) throw error;
      id = data.id;
    }
    if (file){
      const path = EvidenceLogic.photoPath(currentUser.id, id + '-' + Date.now().toString(36), file.type);
      const up = await sb.storage.from(EV_PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
      if (up.error){ photoNote = 'Saved, but the photo did not upload \u2014 you can add it again from All evidence.'; }
      else {
        await sb.from('evidence_entries').update({ photo_path: path }).eq('id', id);
        if (oldPhoto) await sb.storage.from(EV_PHOTO_BUCKET).remove([oldPhoto]);
      }
    }
    const edited = !!evEditingId; evEditingId = null; evPendingGoal = null; evPrefill = null;
    evQueue = []; evShown = null;   // anything on the Withdraw screen holds copies of entries; an edit makes them stale
    await loadEvidence();
    if (edited){ setEvidenceTab('all'); evMsg('Changes saved.', 'ok'); }
    else renderEvidenceBanked(row.title, photoNote);
  } catch (err){
    const b = evEl('evSubmit'); if (b) b.disabled = false;
    evFormMsg(err && /row-level security|policy/i.test(err.message || '') ? 'The Evidence Bank needs an active Ritual plan.' : "Couldn't save that \u2014 your words are still here, so try again.");
  }
}

/* The ticket folds and slides up into the pig, the pig bounces, a few stars. */
function renderEvidenceBanked(title, note){
  evTab = 'banked';
  evBody().innerHTML = `
    <div class="pl-banked pl-banking">
      <div class="pl-stage">
        <div class="pl-pig big" id="plPig">${PlayfulArt.pigSvg()}${evBurst()}</div>
        <div class="pl-ticket" aria-hidden="true" style="max-width:260px;padding:14px 12px;text-align:center;font:italic 600 16px var(--serif);color:var(--pl-plum)">${pwEscape(title)}</div>
      </div>
      <h3 id="plBankedMsg" role="status">Your evidence is safely banked.</h3>
      ${evCountText()}
      ${note ? `<p class="pl-sub">${pwEscape(note)}</p>` : ''}
      <button class="pl-btn" onclick="setEvidenceTab('deposit')">Deposit another</button>
      <button class="pl-btn soft" onclick="setEvidenceTab('home')">Back to my bank</button>
    </div>`;
  PlayfulArt.haptic(30);
  const pig = evEl('plPig');
  if (!PlayfulArt.motionOk()){ document.querySelector('.pl-banking .pl-ticket').style.display = 'none'; return; }
  setTimeout(() => { if (pig) pig.classList.add('bounce'); }, 950);
}

function editEvidence(id){ evEditingId = id; setEvidenceTab('deposit'); }
function cancelEvidenceEdit(){ evEditingId = null; setEvidenceTab('all'); }

async function deleteEvidence(id){
  const e = evEntries.find(x => x.id === id);
  if (!e || !confirm('Delete this evidence for good? This cannot be undone.')) return;
  const { error } = await sb.from('evidence_entries').delete().eq('id', id);
  if (error){ evMsg("Couldn't delete that \u2014 try again.", 'err'); return; }
  if (e.photo_path) await sb.storage.from(EV_PHOTO_BUCKET).remove([e.photo_path]);
  if (evShown && evShown.id === id) evShown = null;
  evEntries = evEntries.filter(x => x.id !== id);   // gone from the screen now, whatever load is still in flight
  evQueue = evQueue.filter(x => x.id !== id);
  await loadEvidence(); setEvidenceTab(evTab);
  evMsg('Deleted.', 'ok');
}

async function evToggleFavorite(id){
  const e = evEntries.find(x => x.id === id) || (evShown && evShown.id === id ? evShown : null);
  if (!e) return;
  const next = !e.is_favorite;
  const { error } = await sb.from('evidence_entries').update({ is_favorite: next }).eq('id', id);
  if (error){ evMsg("Couldn't save that \u2014 try again.", 'err'); return; }
  evEntries.forEach(x => { if (x.id === id) x.is_favorite = next; });
  e.is_favorite = next;
  if (evTab === 'reveal') paintReveal(); else if (evTab === 'all') paintEvidenceList();
}

/* ---------------- WITHDRAW: shake the bank ---------------- */
function renderEvidenceWithdraw(){
  evBody().innerHTML = `
    ${evBack()}
    <h2 class="pl-title">Make a withdrawal</h2>
    <p class="pl-sub">Get a reminder of what you\u2019re capable of.</p>
    <div class="pl-pig" id="plPig" style="width:min(230px,62vw)">${PlayfulArt.pigSvg({ label: 'The piggy bank, ready to be shaken' })}</div>
    <div class="pl-q">What do you need to be reminded of?</div>
    <div class="pl-askrow"><input id="evAsk" type="text" maxlength="120" aria-label="What do you need to be reminded of?" placeholder="${pwEscape(EV_PROMPTS[Math.floor(Math.random() * EV_PROMPTS.length)])}"
      onkeydown="if(event.key==='Enter'){ event.preventDefault(); shakeBank(); }" oninput="evPickShortcut(null)"></div>
    <div class="pl-chips" role="group" aria-label="Shortcuts">
      ${EV_SHORTCUTS.map(([k, label]) => `<button type="button" class="pl-chip" data-sc="${k}" aria-pressed="${evShortcut === k}" onclick="evPickShortcut('${k}')">${label}</button>`).join('')}
      <button type="button" class="pl-chip gold" data-sc="surprise" aria-pressed="${evShortcut === 'surprise'}" onclick="evPickShortcut('surprise')">\u2726 Surprise me</button>
    </div>
    <div class="save-msg" id="evAskMsg" role="status" aria-live="polite" style="text-align:center;min-height:20px"></div>
    <button class="pl-btn" id="evShakeBtn" onclick="shakeBank()">Shake my bank</button>
    <div style="text-align:center"><button class="pl-link" id="evMotionBtn" onclick="evEnableMotion()">Or shake your phone instead</button></div>
    ${PlayfulArt.prefsHtml()}`;
  if (evMotionOn) evStartMotion();
}
function evPickShortcut(k){
  evShortcut = (k && evShortcut === k) ? null : k;
  document.querySelectorAll('#evBody .pl-chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sc === evShortcut)));
  if (k){ const a = evEl('evAsk'); if (a) a.value = ''; }
}

async function recordWithdrawal(entries){
  // Counting a view is best-effort and never blocks showing the evidence.
  const now = new Date().toISOString();
  for (const e of entries){
    const patch = EvidenceLogic.withdrawalPatch(e, now);
    Object.assign(e, patch);
    try { await sb.from('evidence_entries').update(patch).eq('id', e.id); } catch(err){}
  }
}

let evShaking = false;
function evAskMsg(t){ const m = evEl('evAskMsg'); if (m) m.textContent = t || ''; }
async function shakeBank(){
  if (evShaking || evTab !== 'withdraw') return;
  if (!evEntries.length){ evBody().innerHTML = `${evBack()}<div class="pl-empty" style="background:var(--pl-cream);border-radius:22px;max-width:420px;margin:12px auto"><h4>Your bank is waiting for its first deposit</h4>
      <p>Evidence you save now is what you will be glad to find on a harder day.</p><button class="pl-btn sm" onclick="setEvidenceTab('deposit')">Make a deposit</button></div>`; return; }
  const typed = (evEl('evAsk').value || '').trim();
  let found;
  if (evShortcut === 'surprise' || (!typed && !evShortcut)){
    evMode = 'surprise';
    const first = EvidenceLogic.pickRandom(evEntries, { avoidId: evShown && evShown.id });
    found = [first];
  } else {
    evMode = 'search';
    const sc = EV_SHORTCUTS.find(x => x[0] === evShortcut);
    found = EvidenceLogic.searchEvidence(evEntries, { query: typed || sc[2] });
  }
  if (!found.length){ evAskMsg(`Nothing in your bank matched \u201c${typed || (EV_SHORTCUTS.find(x => x[0] === evShortcut) || [])[1]}\u201d yet. Try another word, or choose Surprise me.`); return; }
  evQueue = found; evQueuePos = 0;
  evShaking = true; evAskMsg('');
  PlayfulArt.haptic([40, 30, 40]);
  const pig = evEl('plPig');
  if (pig && PlayfulArt.motionOk()){ pig.classList.add('shake'); await new Promise(r => setTimeout(r, 950)); }
  evShaking = false;
  if (evTab !== 'withdraw') return;   // they left while it shook
  revealCurrent();
}
function revealCurrent(){
  evShown = evQueue[evQueuePos];
  evTab = 'reveal';
  recordWithdrawal([evShown]);
  paintReveal();
  window.scrollTo(0, 0);
}
function paintReveal(){
  const e = evShown; if (!e) return setEvidenceTab('home');
  const photo = e.photo_path && evPhotoUrls[e.photo_path] ? `<img src="${pwEscape(evPhotoUrls[e.photo_path])}" alt="">` : '';
  evBody().innerHTML = `
    ${evBack()}
    <h2 class="pl-title">A little reminder</h2>
    <div class="pl-pig" style="width:min(210px,56vw);position:relative;z-index:2">${PlayfulArt.pigSvg({ label: 'The piggy bank, holding a folded ticket' })}</div>
    <div class="pl-release"><article class="pl-paper" data-id="${pwEscape(e.id)}" tabindex="-1" id="plPaper">
      <div class="k">EVIDENCE BANK</div>
      <h3>${pwEscape(e.title)}</h3>
      ${photo}
      ${e.description ? `<p>${pwEscape(e.description)}</p>` : ''}
      ${e.proves ? `<p class="proves"><b>This proves:</b> ${pwEscape(e.proves)}</p>` : ''}
      <div class="when">${pwEscape(evFormatDate(e.occurred_on))} \u00b7 ${pwEscape(evCategoryLabel(e.category))}</div>
    </article></div>
    <p class="ev-note" style="color:var(--haze)">This is something you wrote. Nothing was added or changed, and it stays in your bank.</p>
    <div class="pl-reveal-actions">
      <button class="pl-btn" onclick="setEvidenceTab('home')">Keep this close</button>
      <button class="pl-btn soft pl-fav" aria-pressed="${!!e.is_favorite}" onclick="evToggleFavorite('${pwEscape(e.id)}')">${e.is_favorite ? '\u2605 Saved as a favorite' : '\u2606 Save as a favorite'}</button>
      <button class="pl-btn cream" onclick="withdrawAnother()">Withdraw another reminder</button>
    </div>`;
  const p = evEl('plPaper'); if (p) p.focus({ preventScroll: true });
}
function withdrawAnother(){
  if (evMode === 'surprise' || evQueue.length <= 1){
    const pick = EvidenceLogic.pickRandom(evEntries, { avoidId: evShown && evShown.id });
    evQueue = [pick]; evQueuePos = 0;
  } else evQueuePos = (evQueuePos + 1) % evQueue.length;
  evTab = 'withdraw';   // the same real entries, one at a time
  revealCurrent();
}

/* Optional: shake the phone. Never required, and the permission is only asked for
   when the person taps the button (iOS insists on that). */
let evMotionOn = false, evMotionHandler = null, evLastShake = 0, evPrevMag = 0;
function evStartMotion(){
  if (evMotionHandler) return;
  evMotionHandler = ev => {
    const a = ev.accelerationIncludingGravity; if (!a) return;
    const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0), jump = Math.abs(mag - evPrevMag); evPrevMag = mag;
    const now = Date.now();
    if (jump > 18 && now - evLastShake > 2000 && evTab === 'withdraw' && !document.hidden){ evLastShake = now; shakeBank(); }
  };
  window.addEventListener('devicemotion', evMotionHandler);
}
function evStopMotion(){ if (evMotionHandler){ window.removeEventListener('devicemotion', evMotionHandler); evMotionHandler = null; } }
async function evEnableMotion(){
  if (typeof DeviceMotionEvent === 'undefined'){ evAskMsg('This device can\u2019t sense shaking \u2014 the button works everywhere.'); return; }
  if (typeof DeviceMotionEvent.requestPermission === 'function'){
    let r = 'denied'; try { r = await DeviceMotionEvent.requestPermission(); } catch(e){}
    if (r !== 'granted'){ evAskMsg('No problem \u2014 you can always tap \u201cShake my bank\u201d.'); return; }
  }
  evMotionOn = true; evStartMotion(); evAskMsg('Okay \u2014 give your phone a shake.');
}

function evFormatDate(d){
  const t = Date.parse(d + 'T12:00:00'); if (Number.isNaN(t)) return d || '';
  return new Date(t).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' });
}

/* ---------------- ALL: the bankbook ---------------- */
function evRowHtml(e){
  const goal = e.mandala_node_id ? evMandalaChoices.find(c => c.id === e.mandala_node_id) : null;
  const link = e.link_kind && e.link_label ? `${e.link_kind === 'habit' ? 'Habit' : 'Affirmation'}: ${e.link_label}` : '';
  const photo = e.photo_path && evPhotoUrls[e.photo_path] ? `<img class="ev-photo" src="${pwEscape(evPhotoUrls[e.photo_path])}" alt="" style="max-height:160px;margin:6px 0">` : '';
  return `<li class="pl-row ev-card" data-id="${pwEscape(e.id)}">
    <div class="m"><span>${pwEscape(evFormatDate(e.occurred_on))}</span><span>\u00b7</span><span>${pwEscape(evCategoryLabel(e.category))}</span></div>
    <h4>${e.is_favorite ? '\u2605 ' : ''}${pwEscape(e.title)}</h4>
    ${photo}
    ${e.description ? `<p>${pwEscape(e.description)}</p>` : ''}
    ${e.proves ? `<div class="proves">Proves: ${pwEscape(e.proves)}</div>` : ''}
    ${(e.tags || []).length ? `<div class="tags">${e.tags.map(t => `<button type="button" class="tag" onclick="evFilterTag(${pwEscape(JSON.stringify(t))})">#${pwEscape(t)}</button>`).join('')}</div>` : ''}
    ${goal ? `<div class="linked">Life Plan: ${pwEscape(goal.label)}</div>` : ''}
    ${link ? `<div class="linked">${pwEscape(link)}</div>` : ''}
    <div class="acts"><button class="pl-link" aria-pressed="${!!e.is_favorite}" onclick="evToggleFavorite('${pwEscape(e.id)}')">${e.is_favorite ? '\u2605 Favorite' : '\u2606 Favorite'}</button>
      <button class="pl-link" onclick="editEvidence('${pwEscape(e.id)}')">Edit</button>
      <button class="pl-link danger" onclick="deleteEvidence('${pwEscape(e.id)}')">Delete</button></div>
  </li>`;
}
function renderEvidenceAll(){
  const n = evEntries.length;
  if (!n){
    evBody().innerHTML = `${evBack()}<h2 class="pl-title">All evidence</h2>
      <div class="pl-book"><div class="pl-book-cover">My bankbook</div><div class="pl-page"><div class="pl-empty"><h4>Nothing banked yet \u2014 and that is fine</h4>
      <p>Start with one thing from this week, however small. Proof compounds.</p>
      <button class="pl-btn sm" onclick="setEvidenceTab('deposit')">Make your first deposit</button></div></div></div>`;
    return;
  }
  const allTags = [...new Set(evEntries.flatMap(e => e.tags || []))].sort();
  evBody().innerHTML = `${evBack()}<h2 class="pl-title">All evidence</h2>
    <div class="pl-book"><div class="pl-book-cover">${PlayfulArt.star(11, 11, 10)} My bankbook \u00b7 ${n} ${n === 1 ? 'deposit' : 'deposits'}</div>
      <div class="pl-filters">
        <input id="evSearch" type="search" aria-label="Search your evidence" placeholder="Search your evidence" value="${pwEscape(evAll.query)}" oninput="evAll.query=this.value; paintEvidenceList()">
        <select id="evCatFilter" aria-label="Category" onchange="evAll.category=this.value; paintEvidenceList()">
          <option value="all">All categories</option>${EvidenceLogic.EVIDENCE_CATEGORIES.map(c => `<option value="${c.key}"${evAll.category === c.key ? ' selected' : ''}>${pwEscape(c.label)}</option>`).join('')}</select>
        <select id="evTagFilter" aria-label="Tag" onchange="evAll.tag=this.value; paintEvidenceList()">
          <option value="">All tags</option>${allTags.map(t => `<option value="${pwEscape(t)}"${evAll.tag === t ? ' selected' : ''}>#${pwEscape(t)}</option>`).join('')}</select>
        <label class="pl-prefs" style="color:#fff;align-items:flex-start;margin:0"><span><input type="checkbox" id="evFavOnly" ${evAll.fav ? 'checked' : ''} onchange="evAll.fav=this.checked; paintEvidenceList()"> Favorites only</span></label>
      </div>
      <div class="pl-page" id="evAllList"></div></div>`;
  paintEvidenceList();
}
function evFilterTag(tag){ evAll = { query: '', category: 'all', tag }; setEvidenceTab('all'); }
function paintEvidenceList(){
  const list = evEl('evAllList'); if (!list) return;
  let found = EvidenceLogic.searchEvidence(evEntries, evAll);
  if (evAll.fav) found = found.filter(e => e.is_favorite);
  list.innerHTML = found.length
    ? `<ul class="pl-ledger">${found.map(evRowHtml).join('')}</ul>`
    : '<div class="pl-empty"><p>No evidence matches that. Clear a filter to see everything.</p></div>';
}
