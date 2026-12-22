/* evidence.js — the Evidence Bank page

   Part of Subliminally. Plain script, loaded after evidence-logic.js. It is a
   Ritual feature: a free account sees what it is and is offered the upgrade,
   and the database refuses writes from anyone not on Ritual regardless of what
   this page does (see the policies in supabase/migrations/20261201_*).

   Deposit when you are confident. Withdraw when you are doubtful. Withdrawing
   only counts a view — nothing here deletes an entry except the explicit Delete
   button on the entry itself. */

let evTab = 'deposit';
let evEntries = [];
let evLoaded = false;
let evEditingId = null;
let evPhotoUrls = {};
let evMandalaChoices = [];
let evPendingGoal = null;  // a Life Plan step to pre-link the next deposit to
let evShown = null;        // the entry showing in Withdraw, for "another one"
let evWithdrawResults = null;
let evAll = { query: '', category: 'all', tag: '' };

const EV_PHOTO_BUCKET = 'evidence-photos';
const EV_PROMPTS = ['Show me evidence that I can do hard things', 'Remind me of a time I overcame self-doubt',
  'Show me evidence that I can be consistent', "Remind me of how far I've come", 'Show me evidence that I am capable of achieving my goals'];
const EV_CHIPS = [['Hard things', 'hard things'], ['Overcame doubt', 'overcame self-doubt'], ['Consistent', 'consistent'],
  ['How far I\u2019ve come', "how far I've come"], ['My goals', 'goals']];

function evEl(id){ return document.getElementById(id); }
function evMsg(text, kind){ const m = evEl('evMsg'); if (m){ m.textContent = text || ''; m.className = 'save-msg' + (kind ? ' ' + kind : ''); } }
function evCategoryLabel(key){ const c = EvidenceLogic.EVIDENCE_CATEGORIES.find(x => x.key === key); return c ? c.label : 'A moment that mattered'; }

function showEvidencePage(tab){
  if (!currentUser){ openAuthModal(); return; }
  document.body.setAttribute('data-view', 'evidence');
  window.scrollTo(0,0);
  history.pushState({ page:'evidence' }, '', '#evidence');
  if (tab) evTab = tab;
  renderEvidenceState();
}

async function renderEvidenceState(){
  const signedOut = evEl('evidenceLocked'), upgrade = evEl('evidenceUpgrade'), panel = evEl('evidencePanel');
  if (!panel) return;
  panel.style.display = 'none'; upgrade.style.display = 'none';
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
  if (error){ evEntries = []; evMsg("Couldn't load your evidence — check your connection and try again.", 'err'); return; }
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

function setEvidenceTab(tab){
  evTab = tab;
  document.querySelectorAll('#evidencePanel .journal-tabs button').forEach(b => b.classList.toggle('active', b.dataset.evtab === tab));
  ['deposit','withdraw','all'].forEach(t => { const el = evEl('evTab_' + t); if (el) el.style.display = t === tab ? 'block' : 'none'; });
  evMsg('');
  if (tab === 'deposit') renderEvidenceDeposit();
  if (tab === 'withdraw') renderEvidenceWithdraw();
  if (tab === 'all') renderEvidenceAll();
  renderEvidenceCount();
}
function renderEvidenceCount(){
  const el = evEl('evidenceCount');
  if (!el) return;
  const n = evEntries.length;
  el.textContent = n ? `${n} piece${n === 1 ? '' : 's'} of evidence banked` : '';
}

/* ---------------- DEPOSIT ---------------- */
function renderEvidenceDeposit(prefill){
  const host = evEl('evTab_deposit');
  const e = prefill || (evEditingId ? evEntries.find(x => x.id === evEditingId) : null) || (evPendingGoal ? { mandala_node_id: evPendingGoal } : {});
  const choices = evMandalaChoices.map(c => `<option value="${pwEscape(c.id)}"${e.mandala_node_id === c.id ? ' selected' : ''}>${pwEscape(c.label)}</option>`).join('');
  const habitNames = (typeof habitsCache !== 'undefined' && Array.isArray(habitsCache)) ? habitsCache.map(h => h.name).filter(Boolean) : [];
  host.innerHTML = `
    <div class="ev-prompt">What happened today that reminded you of what you\u2019re capable of?</div>
    <form class="ev-form" id="evForm" onsubmit="submitEvidence(event)" novalidate>
      <label class="ev-field"><span>Title</span>
        <input id="evTitle" type="text" maxlength="120" placeholder="I finished the thing I was afraid to start" value="${pwEscape(e.title || '')}"></label>
      <label class="ev-field"><span>What happened</span>
        <textarea id="evDesc" rows="4" maxlength="4000" placeholder="The details, so future you believes it.">${pwEscape(e.description || '')}</textarea></label>
      <div class="ev-row">
        <label class="ev-field"><span>Date</span><input id="evDate" type="date" value="${pwEscape(e.occurred_on || localDateStr())}" max="${localDateStr()}"></label>
        <label class="ev-field"><span>Category</span>
          <select id="evCategory">${EvidenceLogic.EVIDENCE_CATEGORIES.map(c => `<option value="${c.key}"${(e.category || 'moment') === c.key ? ' selected' : ''}>${pwEscape(c.label)}</option>`).join('')}</select></label>
      </div>
      <label class="ev-field"><span>Tags <em>(comma separated)</em></span>
        <input id="evTags" type="text" placeholder="courage, work, consistency" value="${pwEscape((e.tags || []).join(', '))}"></label>
      <label class="ev-field"><span>Photo or screenshot <em>(optional)</em></span>
        <input id="evPhoto" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label>
      ${e.photo_path && evPhotoUrls[e.photo_path] ? `<div class="ev-photo-keep"><img src="${pwEscape(evPhotoUrls[e.photo_path])}" alt="Your saved photo"> <span>Keeping the photo you saved. Choose a new one to replace it.</span></div>` : ''}
      <label class="ev-field"><span>Connect to a Life Plan goal <em>(optional)</em></span>
        <select id="evGoal"><option value="">Not linked</option>${choices}</select></label>
      ${evMandalaChoices.length ? '' : '<div class="ev-hint">Your Life Plan goals will appear here once you have made a plan.</div>'}
      <div class="ev-row">
        <label class="ev-field"><span>Connect to</span>
          <select id="evLinkKind"><option value="">Nothing</option>
            <option value="affirmation"${e.link_kind === 'affirmation' ? ' selected' : ''}>An affirmation</option>
            <option value="habit"${e.link_kind === 'habit' ? ' selected' : ''}>A habit</option></select></label>
        <label class="ev-field"><span>Which one</span>
          <input id="evLinkLabel" type="text" maxlength="120" list="evHabitList" placeholder="I keep the promises I make to myself" value="${pwEscape(e.link_label || '')}">
          <datalist id="evHabitList">${habitNames.map(n => `<option value="${pwEscape(n)}">`).join('')}</datalist></label>
      </div>
      <div class="ev-actions">
        <button class="mini-btn candlebtn" type="submit" id="evSubmit">${evEditingId ? 'Save changes' : 'Deposit evidence'}</button>
        ${evEditingId ? '<button class="mini-btn ghostbtn" type="button" onclick="cancelEvidenceEdit()">Cancel</button>' : ''}
      </div>
    </form>`;
}

async function submitEvidence(ev){
  ev.preventDefault();
  if (!sb || !currentUser) return;
  const tier = normalizeTier(await getMyTier());
  if (!EvidenceLogic.evidenceAccess(tier).canCreate){ openUpgradeModal('evidence_bank', { trigger:'evidence_deposit' }); return; }
  const checked = EvidenceLogic.validateDeposit({
    title: evEl('evTitle').value, description: evEl('evDesc').value, occurred_on: evEl('evDate').value,
    category: evEl('evCategory').value, tags: evEl('evTags').value, mandala_node_id: evEl('evGoal').value || null,
    link_kind: evEl('evLinkKind').value || null, link_label: evEl('evLinkKind').value ? evEl('evLinkLabel').value : '',
  });
  if (!checked.ok){ evMsg(checked.errors[0], 'err'); return; }
  const file = evEl('evPhoto').files && evEl('evPhoto').files[0];
  const photoCheck = EvidenceLogic.checkPhoto(file);
  if (!photoCheck.ok){ evMsg(photoCheck.error, 'err'); return; }

  const btn = evEl('evSubmit'); btn.disabled = true; evMsg('Saving…');
  const row = Object.assign({}, checked.value, { updated_at: new Date().toISOString() });
  let id = evEditingId, oldPhoto = null;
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
      if (up.error){ evMsg('Saved, but the photo did not upload — try adding it again.', 'err'); }
      else {
        await sb.from('evidence_entries').update({ photo_path: path }).eq('id', id);
        if (oldPhoto) await sb.storage.from(EV_PHOTO_BUCKET).remove([oldPhoto]);
      }
    }
    const edited = !!evEditingId; evEditingId = null; evPendingGoal = null;
    evWithdrawResults = null; paintWithdrawResults();   // results hold copies of entries; an edit makes them stale
    await loadEvidence();
    renderEvidenceDeposit();
    renderEvidenceCount();
    evMsg(edited ? 'Changes saved.' : 'Deposited. That is real, and it is yours now.', 'ok');
  } catch (err){
    evMsg(err && /row-level security|policy/i.test(err.message || '') ? 'The Evidence Bank needs an active Ritual plan.' : "Couldn't save that — try again.", 'err');
  } finally { const b = evEl('evSubmit'); if (b) b.disabled = false; }
}

function editEvidence(id){ evEditingId = id; setEvidenceTab('deposit'); window.scrollTo(0, 0); }
function cancelEvidenceEdit(){ evEditingId = null; renderEvidenceDeposit(); evMsg(''); }

async function deleteEvidence(id){
  const e = evEntries.find(x => x.id === id);
  if (!e || !confirm('Delete this evidence for good? This cannot be undone.')) return;
  const { error } = await sb.from('evidence_entries').delete().eq('id', id);
  if (error){ evMsg("Couldn't delete that — try again.", 'err'); return; }
  if (e.photo_path) await sb.storage.from(EV_PHOTO_BUCKET).remove([e.photo_path]);
  if (evShown && evShown.id === id) evShown = null;
  evEntries = evEntries.filter(x => x.id !== id);   // gone from the screen now, whatever load is still in flight
  evWithdrawResults = null; paintWithdrawResults();   // and never left showing in the Withdraw tab
  await loadEvidence(); setEvidenceTab(evTab);
  evMsg('Deleted.', 'ok');
}

/* ---------------- WITHDRAW ---------------- */
function renderEvidenceWithdraw(){
  const host = evEl('evTab_withdraw');
  host.innerHTML = `
    <div class="ev-prompt">What do you need to be reminded of?</div>
    <div class="ev-ask">
      <input id="evAsk" type="text" placeholder="${pwEscape(EV_PROMPTS[Math.floor(Math.random() * EV_PROMPTS.length)])}" onkeydown="if(event.key==='Enter') withdrawEvidence()">
      <button class="mini-btn candlebtn" onclick="withdrawEvidence()">Withdraw</button>
    </div>
    <div class="ev-chips">${EV_CHIPS.map(([label, q]) => `<button type="button" class="ev-chip" onclick="withdrawEvidence(${pwEscape(JSON.stringify(q))})">${pwEscape(label)}</button>`).join('')}
      <button type="button" class="ev-chip ev-chip-random" onclick="withdrawRandomEvidence()">✦ Surprise me</button></div>
    <div id="evWithdrawOut"></div>`;
  paintWithdrawResults();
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

function withdrawEvidence(q){
  if (typeof q === 'string') evEl('evAsk').value = q;
  const query = evEl('evAsk').value.trim();
  if (!evEntries.length){ evWithdrawResults = { empty: true }; return paintWithdrawResults(); }
  if (!query){ evEl('evAsk').focus(); return; }
  const found = EvidenceLogic.searchEvidence(evEntries, { query });
  evWithdrawResults = { query, found };
  if (found.length) recordWithdrawal(found.slice(0, 5));
  paintWithdrawResults();
}
function withdrawRandomEvidence(){
  if (!evEntries.length){ evWithdrawResults = { empty: true }; return paintWithdrawResults(); }
  const pick = EvidenceLogic.pickRandom(evEntries, { avoidId: evShown && evShown.id });
  evShown = pick;
  evWithdrawResults = { random: true, found: [pick] };
  recordWithdrawal([pick]);
  paintWithdrawResults();
}

function evidenceCardHtml(e, opts){
  const o = opts || {};
  const photo = e.photo_path && evPhotoUrls[e.photo_path] ? `<img class="ev-photo" src="${pwEscape(evPhotoUrls[e.photo_path])}" alt="">` : '';
  const goal = e.mandala_node_id ? evMandalaChoices.find(c => c.id === e.mandala_node_id) : null;
  const link = e.link_kind && e.link_label ? `${e.link_kind === 'habit' ? 'Habit' : 'Affirmation'}: ${e.link_label}` : '';
  return `<article class="ev-card${o.big ? ' ev-card-big' : ''}" data-id="${pwEscape(e.id)}">
    ${photo}
    <div class="ev-card-meta"><span>${pwEscape(evFormatDate(e.occurred_on))}</span><span class="ev-dot">·</span><span>${pwEscape(evCategoryLabel(e.category))}</span></div>
    <h4>${pwEscape(e.title)}</h4>
    ${e.description ? `<p>${pwEscape(e.description)}</p>` : ''}
    ${(e.tags || []).length ? `<div class="ev-tags">${e.tags.map(t => `<button type="button" class="ev-tag" onclick="evFilterTag(${pwEscape(JSON.stringify(t))})">#${pwEscape(t)}</button>`).join('')}</div>` : ''}
    ${goal ? `<div class="ev-linked">Life Plan: ${pwEscape(goal.label)}</div>` : ''}
    ${link ? `<div class="ev-linked">${pwEscape(link)}</div>` : ''}
    ${o.manage ? `<div class="ev-card-actions"><button class="mini-btn ghostbtn" onclick="editEvidence('${pwEscape(e.id)}')">Edit</button>
      <button class="mini-btn ghostbtn danger-btn" onclick="deleteEvidence('${pwEscape(e.id)}')">Delete</button></div>` : ''}
  </article>`;
}
function evFormatDate(d){
  const t = Date.parse(d + 'T12:00:00'); if (Number.isNaN(t)) return d || '';
  return new Date(t).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' });
}

function paintWithdrawResults(){
  const out = evEl('evWithdrawOut');
  if (!out) return;
  const r = evWithdrawResults;
  if (!r){ out.innerHTML = ''; return; }
  if (r.empty){
    out.innerHTML = `<div class="ev-empty"><h4>Your bank is waiting for its first deposit</h4>
      <p>Evidence you save now is what you will be glad to find on a harder day.</p>
      <button class="mini-btn candlebtn" onclick="setEvidenceTab('deposit')">Make a deposit</button></div>`;
    return;
  }
  if (!r.found.length){
    out.innerHTML = `<div class="ev-empty"><h4>Nothing matched \u201c${pwEscape(r.query)}\u201d yet</h4>
      <p>Try one of the words you used in a title or tag, or let a random piece find you. Anything you deposit today is there next time.</p>
      <button class="mini-btn ghostbtn" onclick="withdrawRandomEvidence()">✦ Surprise me</button></div>`;
    return;
  }
  const head = r.random ? 'Something you have already done' : `${r.found.length} real thing${r.found.length === 1 ? '' : 's'} from your own bank`;
  out.innerHTML = `<div class="ev-result-head">${head}</div>
    <div class="ev-list">${r.found.map(e => evidenceCardHtml(e, { big: r.random })).join('')}</div>
    <div class="ev-note">These are entries you wrote. Nothing is added or changed, and they stay in your bank.</div>
    ${r.random ? '<button class="mini-btn ghostbtn" onclick="withdrawRandomEvidence()">Show me another</button>' : ''}`;
}

/* ---------------- ALL / SEARCH ---------------- */
function renderEvidenceAll(){
  const host = evEl('evTab_all');
  if (!evEntries.length){
    host.innerHTML = `<div class="ev-empty"><h4>Nothing banked yet — and that is fine</h4>
      <p>Start with one thing from this week, however small. Proof compounds.</p>
      <button class="mini-btn candlebtn" onclick="setEvidenceTab('deposit')">Make your first deposit</button></div>`;
    return;
  }
  const allTags = [...new Set(evEntries.flatMap(e => e.tags || []))].sort();
  host.innerHTML = `
    <div class="ev-filters">
      <input id="evSearch" type="search" placeholder="Search your evidence" value="${pwEscape(evAll.query)}" oninput="evAll.query=this.value; paintEvidenceList()">
      <select id="evCatFilter" onchange="evAll.category=this.value; paintEvidenceList()">
        <option value="all">All categories</option>${EvidenceLogic.EVIDENCE_CATEGORIES.map(c => `<option value="${c.key}"${evAll.category === c.key ? ' selected' : ''}>${pwEscape(c.label)}</option>`).join('')}</select>
      <select id="evTagFilter" onchange="evAll.tag=this.value; paintEvidenceList()">
        <option value="">All tags</option>${allTags.map(t => `<option value="${pwEscape(t)}"${evAll.tag === t ? ' selected' : ''}>#${pwEscape(t)}</option>`).join('')}</select>
    </div><div id="evAllList"></div>`;
  paintEvidenceList();
}
function evFilterTag(tag){ evAll = { query: '', category: 'all', tag }; setEvidenceTab('all'); }
function paintEvidenceList(){
  const list = evEl('evAllList'); if (!list) return;
  const found = EvidenceLogic.searchEvidence(evEntries, evAll);
  list.innerHTML = found.length
    ? `<div class="ev-list">${found.map(e => evidenceCardHtml(e, { manage: true })).join('')}</div>`
    : '<div class="journal-empty">No evidence matches that. Clear a filter to see everything.</div>';
}
