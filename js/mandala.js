/* mandala.js — the Mandala Life Plan page

   Part of Subliminally. Plain script, loaded after mandala-logic.js. A Ritual
   feature: the page offers the upgrade to anyone else, and the database refuses
   writes from anyone not on Ritual whatever this page does. A plan is private to
   its owner; every query below is also filtered by row-level security.

   One vision in the middle, eight life categories as petals around it, up to eight
   steps inside each. Tap a petal to open its steps. Nothing here ever wilts or
   counts against anyone: colour only ever grows with steps done. */

let mPlan = null;
let mNodes = [];
let mView = 'overview';      // 'overview', or a category node id
let mEditId = null;          // id of the step whose details are open, if any
let mLinks = {};             // step id -> the routine task it is linked to
let mBloom = false;          // play the seedling-to-flower animation once
let mCounts = {};            // evidence entries linked to each node

function mEl(id){ return document.getElementById(id); }
function mMsg(t, kind){ const m = mEl('mdMsg'); if (m){ m.textContent = t || ''; m.className = 'save-msg' + (kind ? ' ' + kind : ''); } }

function showMandalaPage(){
  if (!currentUser){ openAuthModal(); return; }
  document.body.setAttribute('data-view', 'mandala');
  window.scrollTo(0,0);
  history.pushState({ page:'mandala' }, '', '#mandala');
  mView = 'overview'; mEditId = null;   // opening the page always starts from the whole plan
  renderMandalaState();
}

async function renderMandalaState(){
  const signedOut = mEl('mandalaLocked'), upgrade = mEl('mandalaUpgrade'), panel = mEl('mandalaPanel'), page = mEl('mandala');
  if (!panel) return;
  panel.style.display = 'none'; upgrade.style.display = 'none'; page.classList.remove('pl-on');
  signedOut.style.display = currentUser ? 'none' : 'block';
  if (!currentUser) return;
  const tier = normalizeTier(await getMyTier());
  if (!tierHasFeature(tier, 'mandala_plan')){
    mEl('mandalaUpgradeText').textContent =
      `The Mandala Life Plan comes with Ritual — ${tierPriceText('ritual')}. Turn the person you want to become into eight areas of life and sixty-four steps you can actually take.`;
    upgrade.style.display = 'block';
    return;
  }
  panel.style.display = 'block'; page.classList.add('pl-on');
  mEl('mandalaBody').innerHTML = '<div class="pl-sub" role="status">Opening your garden…</div>';
  await loadMandala();
  paintMandala();
}

/* Newest load wins, as in evidence.js: an older, slower load must never put back
   a step that was just cleared. */
let mLoadSeq = 0;
async function loadMandala(){
  const mine = ++mLoadSeq;
  const { data: plans, error } = await sb.from('mandala_plans').select('*').eq('archived', false).order('created_at', { ascending: true }).limit(1);
  if (mine !== mLoadSeq) return;
  if (error){ mMsg(navigator.onLine === false ? "You're offline — your plan will be here when you're back." : "Couldn't load your plan — check your connection.", 'err'); return; }
  const plan = plans && plans[0] || null;
  let nodes = [], counts = {}, links = {};
  if (plan){
    const r = await sb.from('mandala_nodes').select('*').eq('plan_id', plan.id);
    nodes = r.data || [];
    try {
      const { data: ev } = await sb.from('evidence_entries').select('id,mandala_node_id');
      (ev || []).forEach(e => { if (e.mandala_node_id) counts[e.mandala_node_id] = (counts[e.mandala_node_id] || 0) + 1; });
    } catch(e){}
    try {
      const { data: hs } = await sb.from('habits').select('id,name,days_of_week,once_on,mandala_node_id,archived').eq('archived', false).not('mandala_node_id', 'is', null);
      (hs || []).forEach(h => { if (h.mandala_node_id) links[h.mandala_node_id] = h; });
    } catch(e){}
  }
  if (mine !== mLoadSeq) return;
  mPlan = plan; mNodes = nodes; mCounts = counts; mLinks = links;
}

async function startMandalaPlan(){
  const tier = normalizeTier(await getMyTier());
  if (!MandalaLogic.mandalaAccess(tier).canCreate){ openUpgradeModal('mandala_plan', { trigger:'mandala_create' }); return; }
  const vision = (mEl('mdStartVision').value || '').trim().slice(0, 280);
  if (!vision){ mMsg('Write a sentence or two about who you are becoming — you can change it any time.', 'err'); mEl('mdStartVision').focus(); return; }
  const btn = mEl('mdPlantBtn'); if (btn) btn.disabled = true;
  const { data: plan, error } = await sb.from('mandala_plans').insert({ user_id: currentUser.id, vision, archived: false }).select().single();
  if (error){ if (btn) btn.disabled = false; mMsg("Couldn't plant your vision — your words are still here, try again.", 'err'); return; }
  const rows = MandalaLogic.newCategoryRows(plan.id, currentUser.id);
  const { error: e2 } = await sb.from('mandala_nodes').insert(rows);
  if (e2){ await sb.from('mandala_plans').delete().eq('id', plan.id); if (btn) btn.disabled = false; mMsg("Couldn't set up your petals — try again.", 'err'); return; }
  mMsg('');
  PlayfulArt.haptic(30);
  await loadMandala(); mView = 'overview'; mBloom = true; paintMandala();
}

/* ---------------- drawing ---------------- */
function paintMandala(){
  const host = mEl('mandalaBody'); if (!host) return;
  if (!mPlan){
    host.innerHTML = `<div class="pl-eyebrow">Mandala Life Plan</div>
      <h2 class="pl-title">My life in bloom</h2>
      <div class="pl-flowerline">${PlayfulArt.miniFlower(5)}</div>
      <div class="pl-seedling">${PlayfulArt.seedlingSvg()}</div>
      <div class="pl-plant"><h3>Who are you becoming?</h3>
        <textarea id="mdStartVision" rows="3" maxlength="280" aria-label="Who are you becoming?" placeholder="I am creating a life that feels like me."></textarea>
        <button class="pl-btn" id="mdPlantBtn" onclick="startMandalaPlan()">Plant my vision</button></div>
      ${PlayfulArt.prefsHtml()}`;
    return;
  }
  if (mView !== 'overview' && !mNodes.find(n => n.id === mView)) mView = 'overview';
  host.innerHTML = mView === 'overview' ? mOverviewHtml() : mCategoryHtml(mView);
  if (mView === 'overview') mWirePetals();
}

function mCatSummary(c){
  const pr = MandalaLogic.categoryProgress(MandalaLogic.actionsOf(mNodes, c.id).filter(Boolean));
  return { id: c.id, title: c.title, done: pr.done, total: pr.total, pct: pr.pct };
}
function mOverviewHtml(){
  const cats = MandalaLogic.categories(mNodes).map(c => c ? mCatSummary(c) : null);
  const total = MandalaLogic.planProgress(mNodes);
  let sparkleId = null;
  try { sparkleId = sessionStorage.getItem('pl_sparkle'); if (sparkleId) sessionStorage.removeItem('pl_sparkle'); } catch(e){}
  const bloom = mBloom; mBloom = false;
  const vision = mPlan.vision || '';
  const short = vision.length > 56 ? vision.slice(0, 55) + '…' : vision;
  return `<div class="pl-eyebrow">Mandala Life Plan</div>
    <h2 class="pl-title">Mandala Life Plan</h2>
    <div class="pl-flowerline">${PlayfulArt.miniFlower(5)}</div>
    <div class="pl-flower">${PlayfulArt.flowerSvg(cats, { bloom, sparkleId, label: 'Your life plan: eight petals around your vision' })}
      <button class="pl-center" onclick="editMandalaVision()" aria-label="My vision: ${pwEscape(vision || 'not written yet')}. Edit it.">${short ? pwEscape(short) : 'My vision'}<small>${short ? 'tap to edit' : 'tap to write'}</small></button></div>
    <div class="pl-summary" role="status">${total.actions ? `${total.done} of ${total.actions} steps done \u00b7 every step counts` : 'Tap a petal to add your first step.'}</div>
    <div id="mdVisionEdit"></div>
    <div class="pl-tools">
      <button class="pl-btn sm cream" onclick="exportMandalaJson()">Export (JSON)</button>
      <button class="pl-btn sm cream" onclick="printMandala()">Print or save as PDF</button>
      <button class="pl-btn sm cream" onclick="deleteMandalaPlan()" style="color:#A3392B">Delete this plan</button>
    </div>
    ${PlayfulArt.prefsHtml()}`;
}
/* Petals are SVG groups: wire the click and the keyboard here. */
function mWirePetals(){
  document.querySelectorAll('#mandalaBody .pl-petal').forEach(g => {
    g.addEventListener('click', () => openMandalaCategory(g.dataset.cat));
    g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); openMandalaCategory(g.dataset.cat); } });
  });
}

function mCategoryHtml(catId){
  const cat = mNodes.find(n => n.id === catId);
  const acts = MandalaLogic.actionsOf(mNodes, catId);
  const real = acts.filter(a => a && a.title);
  const pr = MandalaLogic.categoryProgress(real);
  const today = localDateStr();
  const idx = PlayfulArt.PETAL_HUES ? Math.max(0, MandalaLogic.categories(mNodes).findIndex(c => c && c.id === catId)) : 0;
  const rows = real.map((a, i) => {
    const link = mLinks[a.id];
    const meta = [a.due_on ? 'by ' + evFormatDate(a.due_on) : '', mCounts[a.id] ? mCounts[a.id] + ' evidence' : '', MandalaLogic.overdue(a, today) ? 'a gentle nudge: this one is waiting' : ''].filter(Boolean).join(' \u00b7 ');
    return `<li class="pl-step${a.done ? ' done' : ''}" data-id="${a.id}">
      <button class="pl-leaf" role="checkbox" aria-checked="${!!a.done}" aria-label="${pwEscape(a.title)}: ${a.done ? 'done' : 'not done'}" onclick="toggleMandalaDone('${a.id}')">${PlayfulArt.leafSvg(!!a.done)}</button>
      <div class="pl-step-main">
        <button class="pl-step-title" onclick="editMandalaAction('${a.id}')">${pwEscape(a.title)}</button>
        ${meta ? `<div class="pl-step-meta">${pwEscape(meta)}</div>` : ''}
        ${link ? `<span class="pl-linkbadge">${PlayfulArt.miniFlower(idx)} In your Morning Routine \u00b7 ${pwEscape(MandalaLogic.scheduleLabel(link))}</span>` : ''}
        <div class="pl-step-actions">
          ${link ? `<button class="pl-link" onclick="openRoutineSheet('${a.id}')">Edit routine</button>` : `<button class="pl-link" onclick="openRoutineSheet('${a.id}')">\u2600 Add to Morning Routine</button>`}
          <button class="pl-link" onclick="editMandalaAction('${a.id}')">Details</button>
        </div>
      </div>
      <div class="pl-reorder"><button class="pl-iconbtn" aria-label="Move ${pwEscape(a.title)} up" ${i === 0 ? 'disabled' : ''} onclick="moveMandalaStep('${a.id}','${i > 0 ? real[i - 1].id : ''}')">\u25b2</button>
        <button class="pl-iconbtn" aria-label="Move ${pwEscape(a.title)} down" ${i === real.length - 1 ? 'disabled' : ''} onclick="moveMandalaStep('${a.id}','${i < real.length - 1 ? real[i + 1].id : ''}')">\u25bc</button></div>
    </li>`;
  }).join('');
  const editing = mEditId ? mNodes.find(n => n.id === mEditId) : null;
  return `<button class="pl-back" onclick="openMandalaCategory(null)">\u2190 Back to my flower</button>
    <div class="pl-cat-head"><h2 class="pl-title">${pwEscape(cat.title)}</h2>
      <div class="pl-sub" role="status" style="margin-bottom:2px">${pr.total ? `${pr.done} of ${pr.total} steps done` : 'No steps yet \u2014 add the first one below.'}</div>
      <button class="pl-link" onclick="renameMandalaCategory('${cat.id}')">Rename this area</button></div>
    <div class="pl-leafcard">
      ${real.length ? `<ul class="pl-steps">${rows}</ul>` : ''}
      ${real.length < MandalaLogic.SLOTS ? `<form class="pl-addstep" onsubmit="addMandalaStep(event)"><input id="mdNewStep" type="text" maxlength="120" aria-label="Add a step" placeholder="${real.length ? 'Add another step' : 'What is one small step?'}">
        <button class="pl-btn sm" type="submit" style="margin:0">Add a step</button></form>` : '<div class="pl-step-meta" style="text-align:center;padding:10px 0 2px">This area has all eight steps. Finish or clear one to make room.</div>'}
    </div>
    <div class="pl-note">Steps in your Morning Routine check in each day it\u2019s scheduled. A daily step is never finished by one day \u2014 tick its leaf yourself when the whole goal is done.</div>
    ${editing ? mEditorHtml(cat, editing) : ''}`;
}

function mEditorHtml(cat, x){
  return `<form class="pl-editor md-editor" onsubmit="saveMandalaAction(event, '${x.id}')" novalidate>
    <label class="ev-field"><span>Step in ${pwEscape(cat.title)}</span><input id="mdTitle" type="text" maxlength="120" placeholder="What is one concrete step?" value="${pwEscape(x.title || '')}"></label>
    <label class="ev-field"><span>Notes</span><textarea id="mdNote" rows="3" maxlength="1000">${pwEscape(x.note || '')}</textarea></label>
    <label class="ev-field"><span>Deadline <em>(optional)</em></span><input id="mdDue" type="date" value="${pwEscape(x.due_on || '')}"></label>
    <label class="md-donerow"><input id="mdDone" type="checkbox" ${x.done ? 'checked' : ''}> <span>This step is done</span></label>
    <div class="ev-actions">
      <button class="pl-btn sm" type="submit">Save step</button>
      <button class="pl-btn sm cream" type="button" onclick="closeMandalaEditor()">Close</button>
      <button class="pl-btn sm cream" type="button" onclick="addEvidenceForNode('${x.id}')">Add evidence</button>
      <button class="pl-btn sm cream" type="button" style="color:#A3392B" onclick="clearMandalaAction('${x.id}')">Clear step</button>
    </div></form>`;
}

/* ---------------- actions ---------------- */
function openMandalaCategory(id){ mView = id || 'overview'; mEditId = null; paintMandala(); window.scrollTo(0,0); }
function editMandalaAction(id){ mEditId = id; paintMandala(); const t = mEl('mdTitle'); if (t){ t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'center' }); } }
function closeMandalaEditor(){ mEditId = null; paintMandala(); }

async function mRequireRitual(trigger){
  const tier = normalizeTier(await getMyTier());
  if (MandalaLogic.mandalaAccess(tier).canEdit) return true;
  openUpgradeModal('mandala_plan', { trigger }); return false;
}
async function mReload(){ const keep = mView; await loadMandala(); mView = keep; paintMandala(); }

async function addMandalaStep(ev){
  ev.preventDefault();
  if (!(await mRequireRitual('mandala_edit'))) return;
  const cat = mNodes.find(n => n.id === mView); if (!cat) return;
  const input = mEl('mdNewStep');
  const v = MandalaLogic.validateAction({ title: input.value });
  if (!v.ok || !v.value.title){ mMsg('Give the step a few words.', 'err'); return; }
  const pos = MandalaLogic.firstFreePosition(MandalaLogic.actionsOf(mNodes, cat.id));
  if (pos < 0){ mMsg('This area already has eight steps.', 'err'); return; }
  const { error } = await sb.from('mandala_nodes').insert({ plan_id: mPlan.id, user_id: currentUser.id, parent_id: cat.id, kind: 'action', position: pos, title: v.value.title });
  if (error){ mMsg("Couldn't add that step \u2014 try again.", 'err'); return; }
  mMsg(''); await mReload(); const n = mEl('mdNewStep'); if (n) n.focus({ preventScroll: true });
}

async function toggleMandalaDone(id){
  if (!(await mRequireRitual('mandala_edit'))) return;
  const a = mNodes.find(n => n.id === id); if (!a) return;
  const done = !a.done;
  const { error } = await sb.from('mandala_nodes').update({ done, done_at: done ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', id);
  if (error){ mMsg("Couldn't save that \u2014 try again.", 'err'); return; }
  PlayfulArt.haptic(15);
  await mReload();
}

/* Reordering swaps two neighbours in one database call (the function is
   security invoker, so the same owner + Ritual rules apply as to any edit). */
async function moveMandalaStep(a, b){
  if (!b) return;
  if (!(await mRequireRitual('mandala_edit'))) return;
  const { error } = await sb.rpc('swap_mandala_steps', { a, b });
  if (error){ mMsg("Couldn't move that step \u2014 try again.", 'err'); return; }
  await mReload();
  const el = document.querySelector(`.pl-step[data-id="${a}"] .pl-reorder .pl-iconbtn:not(:disabled)`); if (el) el.focus({ preventScroll: true });
}

async function saveMandalaAction(ev, id){
  ev.preventDefault();
  if (!(await mRequireRitual('mandala_edit'))) return;
  const existing = mNodes.find(n => n.id === id); if (!existing) return;
  const v = MandalaLogic.validateAction({ title: mEl('mdTitle').value, note: mEl('mdNote').value, due_on: mEl('mdDue').value, done: mEl('mdDone').checked });
  if (!v.ok || !v.value.title){ mMsg(v.ok ? 'Give the step a title.' : v.errors[0], 'err'); return; }
  const patch = Object.assign({}, v.value, { done_at: v.value.done ? (existing.done_at || new Date().toISOString()) : null, updated_at: new Date().toISOString() });
  const { error } = await sb.from('mandala_nodes').update(patch).eq('id', id);
  if (error){ mMsg("Couldn't save that step \u2014 try again.", 'err'); return; }
  mEditId = null; await mReload(); mMsg('Saved.', 'ok');
}

async function clearMandalaAction(id){
  if (!(await mRequireRitual('mandala_edit'))) return;
  const linked = mLinks[id];
  if (!confirm(linked ? 'Clear this step? Its Morning Routine task stays in your routine, just no longer linked.' : 'Clear this step?')) return;
  const { error } = await sb.from('mandala_nodes').delete().eq('id', id);
  if (error){ mMsg("Couldn't clear that \u2014 try again.", 'err'); return; }
  mEditId = null; await mReload();
  if (linked && typeof loadHabits === 'function') loadHabits({ force: true, silent: true });
}

async function renameMandalaCategory(id){
  if (!(await mRequireRitual('mandala_edit'))) return;
  const cat = mNodes.find(n => n.id === id);
  const name = prompt('Rename this area of life', cat.title || '');
  if (name == null) return;
  const t = name.trim().slice(0, 120); if (!t) return;
  const { error } = await sb.from('mandala_nodes').update({ title: t, updated_at: new Date().toISOString() }).eq('id', id);
  if (error){ mMsg("Couldn't rename that \u2014 try again.", 'err'); return; }
  await mReload();
}

function editMandalaVision(){
  mEl('mdVisionEdit').innerHTML = `<div class="pl-editor md-editor"><label class="ev-field"><span>My vision</span>
    <textarea id="mdVision" rows="3" maxlength="280">${pwEscape(mPlan.vision || '')}</textarea></label>
    <div class="ev-actions"><button class="pl-btn sm" onclick="saveMandalaVision()">Save vision</button>
    <button class="pl-btn sm cream" onclick="paintMandala()">Cancel</button></div></div>`;
  mEl('mdVision').focus({ preventScroll: true });
}
async function saveMandalaVision(){
  if (!(await mRequireRitual('mandala_edit'))) return;
  const vision = mEl('mdVision').value.trim().slice(0, 280);
  const { error } = await sb.from('mandala_plans').update({ vision: vision || null, updated_at: new Date().toISOString() }).eq('id', mPlan.id);
  if (error){ mMsg("Couldn't save that \u2014 try again.", 'err'); return; }
  await loadMandala(); paintMandala();
}

async function deleteMandalaPlan(){
  if (!confirm('Delete your whole Life Plan, including every step? This cannot be undone. (Evidence you linked to it stays in your Evidence Bank, and routine tasks you linked stay in your Morning Routine.)')) return;
  const { error } = await sb.from('mandala_plans').delete().eq('id', mPlan.id);
  if (error){ mMsg("Couldn't delete the plan \u2014 try again.", 'err'); return; }
  mView = 'overview'; await loadMandala(); paintMandala();
  if (typeof loadHabits === 'function') loadHabits({ force: true, silent: true });
}

function addEvidenceForNode(nodeId){ evPendingGoal = nodeId; showEvidencePage('deposit'); }

/* ---------------- export ---------------- */
function mExportData(){ return MandalaLogic.exportPlan(mPlan, mNodes, mCounts); }
function exportMandalaJson(){
  const blob = new Blob([JSON.stringify(mExportData(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'my-mandala-life-plan.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function printMandala(){
  const d = mExportData();
  mEl('mandalaPrint').innerHTML = `<h1>${pwEscape(d.title)}</h1><p class="mp-vision">${pwEscape(d.vision)}</p>
    <p>${d.progress.done} of ${d.progress.actions} steps done</p>
    ${d.categories.map(c => `<h2>${pwEscape(c.title)} <small>${c.progress.done}/${c.progress.total}</small></h2>
      <ul>${c.actions.map(a => `<li>${a.done ? '☑' : '☐'} ${pwEscape(a.title)}${a.due_on ? ` — by ${pwEscape(a.due_on)}` : ''}${a.note ? `<br><em>${pwEscape(a.note)}</em>` : ''}</li>`).join('') || '<li><em>No steps yet</em></li>'}</ul>`).join('')}`;
  document.body.classList.add('mandala-printing');
  const done = () => { document.body.classList.remove('mandala-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}
