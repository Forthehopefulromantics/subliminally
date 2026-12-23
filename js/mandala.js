/* mandala.js — the Mandala Life Plan page

   Part of Subliminally. Plain script, loaded after mandala-logic.js. A Ritual
   feature: the page offers the upgrade to anyone else, and the database refuses
   writes from anyone not on Ritual whatever this page does. A plan is private to
   its owner; every query below is also filtered by row-level security.

   One vision in the middle, eight life categories around it, eight steps inside
   each — drawn as a 3x3 grid that you open one category at a time. */

let mPlan = null;
let mNodes = [];
let mView = 'overview';      // 'overview', or a category node id
let mEditPos = null;         // position of the step being edited, if any
let mCounts = {};            // evidence entries linked to each node
let mLinks = {};             // step id -> the Morning Routine task it is linked to

function mEl(id){ return document.getElementById(id); }
function mMsg(t, kind){ const m = mEl('mdMsg'); if (m){ m.textContent = t || ''; m.className = 'save-msg' + (kind ? ' ' + kind : ''); } }

function showMandalaPage(){
  if (!currentUser){ openAuthModal(); return; }
  document.body.setAttribute('data-view', 'mandala');
  window.scrollTo(0,0);
  history.pushState({ page:'mandala' }, '', '#mandala');
  mView = 'overview'; mEditPos = null;   // opening the page always starts from the whole plan
  renderMandalaState();
}

async function renderMandalaState(){
  const signedOut = mEl('mandalaLocked'), upgrade = mEl('mandalaUpgrade'), panel = mEl('mandalaPanel');
  if (!panel) return;
  panel.style.display = 'none'; upgrade.style.display = 'none';
  signedOut.style.display = currentUser ? 'none' : 'block';
  if (!currentUser) return;
  const tier = normalizeTier(await getMyTier());
  if (!tierHasFeature(tier, 'mandala_plan')){
    mEl('mandalaUpgradeText').textContent =
      `The Mandala Life Plan comes with Ritual — ${tierPriceText('ritual')}. Turn the person you want to become into eight areas of life and sixty-four steps you can actually take.`;
    upgrade.style.display = 'block';
    return;
  }
  panel.style.display = 'block';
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
  if (error){ mMsg("Couldn't load your plan — check your connection.", 'err'); return; }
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
  const { data: plan, error } = await sb.from('mandala_plans').insert({ user_id: currentUser.id, vision: vision || null, archived: false }).select().single();
  if (error){ mMsg("Couldn't start your plan — try again.", 'err'); return; }
  const rows = MandalaLogic.newCategoryRows(plan.id, currentUser.id);
  const { error: e2 } = await sb.from('mandala_nodes').insert(rows);
  if (e2){ await sb.from('mandala_plans').delete().eq('id', plan.id); mMsg("Couldn't set up your categories — try again.", 'err'); return; }
  await loadMandala(); mView = 'overview'; paintMandala();
}

/* ---------------- drawing ---------------- */
function mProgressRing(pct){
  const r = 15, c = 2 * Math.PI * r;
  return `<svg class="md-ring" width="38" height="38" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="3"/>
    <circle cx="19" cy="19" r="${r}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}" transform="rotate(-90 19 19)"/></svg>`;
}

async function mReload(){ const keep = mView; await loadMandala(); mView = keep; paintMandala(); }

function paintMandala(){
  const host = mEl('mandalaBody'); if (!host) return;
  if (!mPlan){
    host.innerHTML = `<div class="md-start">
      <h3>Start with the person you are becoming</h3>
      <p>Write your central vision in a sentence or two. You can change it any time — and every category around it is yours to rename.</p>
      <textarea id="mdStartVision" rows="3" maxlength="280" placeholder="I am a calm, capable person who builds a life on purpose."></textarea>
      <button class="mini-btn candlebtn" onclick="startMandalaPlan()">Create my Life Plan</button></div>`;
    return;
  }
  if (mView !== 'overview' && !mNodes.find(n => n.id === mView)) mView = 'overview';
  host.innerHTML = mView === 'overview' ? mOverviewHtml() : mCategoryHtml(mView);
}

function mOverviewHtml(){
  const cats = MandalaLogic.categories(mNodes);
  const total = MandalaLogic.planProgress(mNodes);
  const cells = Array(9).fill('');
  let sparkleId = null;
  try { sparkleId = sessionStorage.getItem('pl_sparkle'); if (sparkleId) sessionStorage.removeItem('pl_sparkle'); } catch(e){}
  cats.forEach((c, p) => {
    if (!c) return;
    const pr = MandalaLogic.categoryProgress(MandalaLogic.actionsOf(mNodes, c.id).filter(Boolean));
    cells[MandalaLogic.GRID_CELL[p]] = `<button class="md-cell md-cat${c.id === sparkleId ? ' md-sparkle' : ''}" onclick="openMandalaCategory('${c.id}')" aria-label="${pwEscape(c.title)}, ${pr.done} of ${pr.total} steps done">
      ${mProgressRing(pr.pct)}<span class="md-cell-title">${pwEscape(c.title)}</span><span class="md-cell-sub">${pr.total ? `${pr.done}/${pr.total} steps` : 'Add steps'}</span></button>`;
  });
  cells[MandalaLogic.CENTER_CELL] = `<div class="md-cell md-center"><span class="md-cell-kicker">My vision</span>
    <span class="md-cell-vision">${pwEscape(mPlan.vision || 'Write the person you are becoming.')}</span>
    <button class="md-link" onclick="editMandalaVision()">Edit</button></div>`;
  return `<div class="md-summary">${total.actions ? `${total.done} of ${total.actions} steps done · ${total.pct}%` : 'Open a category to add your first step.'}</div>
    <div class="md-grid" role="group" aria-label="Life plan">${cells.join('')}</div>
    <div id="mdVisionEdit"></div>
    <div class="md-tools">
      <button class="mini-btn ghostbtn" onclick="exportMandalaJson()">Export (JSON)</button>
      <button class="mini-btn ghostbtn" onclick="printMandala()">Print or save as PDF</button>
      <button class="mini-btn ghostbtn danger-btn" onclick="deleteMandalaPlan()">Delete this plan</button>
    </div>`;
}

function mCategoryHtml(catId){
  const cat = mNodes.find(n => n.id === catId);
  const acts = MandalaLogic.actionsOf(mNodes, catId);
  const pr = MandalaLogic.categoryProgress(acts.filter(Boolean));
  const today = localDateStr();
  const cells = Array(9).fill('');
  acts.forEach((a, p) => {
    const cell = MandalaLogic.GRID_CELL[p];
    const cls = 'md-cell md-act' + (a && a.title ? '' : ' md-empty') + (a && a.done ? ' md-done' : '') + (MandalaLogic.overdue(a, today) ? ' md-overdue' : '') + (mEditPos === p ? ' md-active' : '');
    cells[cell] = `<button class="${cls}" onclick="editMandalaAction(${p})" aria-label="Step ${p + 1}${a && a.title ? ': ' + pwEscape(a.title) : ', empty'}">
      ${a && a.title ? `<span class="md-check" aria-hidden="true">${a.done ? '✓' : ''}</span><span class="md-cell-title">${pwEscape(a.title)}</span>
        <span class="md-cell-sub">${a.due_on ? pwEscape(evFormatDate(a.due_on)) : ''}${mCounts[a.id] ? ` · ${mCounts[a.id]} evidence` : ''}${mLinks[a.id] ? ' · ☀ routine' : ''}</span>` : '<span class="md-plus">+</span><span class="md-cell-sub">Add a step</span>'}</button>`;
  });
  cells[MandalaLogic.CENTER_CELL] = `<div class="md-cell md-center md-center-cat"><span class="md-cell-kicker">${pr.total ? `${pr.done}/${pr.total} done` : 'Category'}</span>
    <span class="md-cell-vision">${pwEscape(cat.title)}</span><button class="md-link" onclick="renameMandalaCategory('${cat.id}')">Rename</button></div>`;
  return `<button class="md-back" onclick="openMandalaCategory(null)">← All areas of life</button>
    <div class="md-grid" role="group" aria-label="${pwEscape(cat.title)} steps">${cells.join('')}</div>
    <div id="mdEditor">${mEditPos != null ? mEditorHtml(cat, acts[mEditPos], mEditPos) : '<div class="md-hint">Tap a square to add or edit a step. Eight steps per area, sixty-four in all.</div>'}</div>`;
}

function mEditorHtml(cat, a, pos){
  const x = a || {};
  return `<form class="md-editor" onsubmit="saveMandalaAction(event, ${pos})" novalidate>
    <label class="ev-field"><span>Step ${pos + 1} in ${pwEscape(cat.title)}</span><input id="mdTitle" type="text" maxlength="120" placeholder="What is one concrete step?" value="${pwEscape(x.title || '')}"></label>
    <label class="ev-field"><span>Notes</span><textarea id="mdNote" rows="3" maxlength="1000">${pwEscape(x.note || '')}</textarea></label>
    <label class="ev-field"><span>Deadline <em>(optional)</em></span><input id="mdDue" type="date" value="${pwEscape(x.due_on || '')}"></label>
    <label class="md-donerow"><input id="mdDone" type="checkbox" ${x.done ? 'checked' : ''}> <span>This step is done</span></label>
    <div class="ev-actions">
      <button class="mini-btn candlebtn" type="submit">Save step</button>
      <button class="mini-btn ghostbtn" type="button" onclick="closeMandalaEditor()">Close</button>
      ${x.id ? `<button class="mini-btn ghostbtn" type="button" onclick="openRoutineSheet('${x.id}')">${mLinks[x.id] ? '☀ Edit morning routine (' + pwEscape(MandalaLogic.scheduleLabel(mLinks[x.id])) + ')' : '☀ Add to Morning Routine'}</button>
      <button class="mini-btn ghostbtn" type="button" onclick="addEvidenceForNode('${x.id}')">Add evidence</button>
      <button class="mini-btn ghostbtn danger-btn" type="button" onclick="clearMandalaAction('${x.id}')">Clear step</button>` : ''}
    </div></form>`;
}

/* ---------------- actions ---------------- */
function openMandalaCategory(id){ mView = id || 'overview'; mEditPos = null; paintMandala(); window.scrollTo(0,0); }
function editMandalaAction(pos){ mEditPos = pos; paintMandala(); const t = mEl('mdTitle'); if (t) t.focus({ preventScroll: true }); }
function closeMandalaEditor(){ mEditPos = null; paintMandala(); }

async function mRequireRitual(trigger){
  const tier = normalizeTier(await getMyTier());
  if (MandalaLogic.mandalaAccess(tier).canEdit) return true;
  openUpgradeModal('mandala_plan', { trigger }); return false;
}

async function saveMandalaAction(ev, pos){
  ev.preventDefault();
  if (!(await mRequireRitual('mandala_edit'))) return;
  const cat = mNodes.find(n => n.id === mView); if (!cat) return;
  const v = MandalaLogic.validateAction({ title: mEl('mdTitle').value, note: mEl('mdNote').value, due_on: mEl('mdDue').value, done: mEl('mdDone').checked });
  if (!v.ok){ mMsg(v.errors[0], 'err'); return; }
  const existing = MandalaLogic.actionsOf(mNodes, cat.id)[pos];
  const patch = Object.assign({}, v.value, { done_at: v.value.done ? ((existing && existing.done_at) || new Date().toISOString()) : null, updated_at: new Date().toISOString() });
  let error;
  if (existing) ({ error } = await sb.from('mandala_nodes').update(patch).eq('id', existing.id));
  else ({ error } = await sb.from('mandala_nodes').insert(Object.assign({ plan_id: mPlan.id, user_id: currentUser.id, parent_id: cat.id, kind: 'action', position: pos }, patch)));
  if (error){ mMsg("Couldn't save that step — try again.", 'err'); return; }
  const keep = mView; await loadMandala(); mView = keep; mEditPos = null; paintMandala(); mMsg('Saved.', 'ok');
}

async function clearMandalaAction(id){
  if (!(await mRequireRitual('mandala_edit'))) return;
  if (!confirm('Clear this step?')) return;
  const { error } = await sb.from('mandala_nodes').delete().eq('id', id);
  if (error){ mMsg("Couldn't clear that — try again.", 'err'); return; }
  const keep = mView; await loadMandala(); mView = keep; mEditPos = null; paintMandala();
}

async function renameMandalaCategory(id){
  if (!(await mRequireRitual('mandala_edit'))) return;
  const cat = mNodes.find(n => n.id === id);
  const name = prompt('Rename this area of life', cat.title || '');
  if (name == null) return;
  const t = name.trim().slice(0, 120); if (!t) return;
  const { error } = await sb.from('mandala_nodes').update({ title: t, updated_at: new Date().toISOString() }).eq('id', id);
  if (error){ mMsg("Couldn't rename that — try again.", 'err'); return; }
  const keep = mView; await loadMandala(); mView = keep; paintMandala();
}

function editMandalaVision(){
  mEl('mdVisionEdit').innerHTML = `<div class="md-editor"><label class="ev-field"><span>My vision</span>
    <textarea id="mdVision" rows="3" maxlength="280">${pwEscape(mPlan.vision || '')}</textarea></label>
    <div class="ev-actions"><button class="mini-btn candlebtn" onclick="saveMandalaVision()">Save vision</button>
    <button class="mini-btn ghostbtn" onclick="paintMandala()">Cancel</button></div></div>`;
  mEl('mdVision').focus({ preventScroll: true });
}
async function saveMandalaVision(){
  if (!(await mRequireRitual('mandala_edit'))) return;
  const vision = mEl('mdVision').value.trim().slice(0, 280);
  const { error } = await sb.from('mandala_plans').update({ vision: vision || null, updated_at: new Date().toISOString() }).eq('id', mPlan.id);
  if (error){ mMsg("Couldn't save that — try again.", 'err'); return; }
  await loadMandala(); paintMandala();
}

async function deleteMandalaPlan(){
  if (!confirm('Delete your whole Life Plan, including every step? This cannot be undone. (Evidence you linked to it stays in your Evidence Bank.)')) return;
  const { error } = await sb.from('mandala_plans').delete().eq('id', mPlan.id);
  if (error){ mMsg("Couldn't delete the plan — try again.", 'err'); return; }
  mView = 'overview'; await loadMandala(); paintMandala();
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
