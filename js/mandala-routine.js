/* mandala-routine.js — Life Plan steps in the Morning Routine

   Part of Subliminally. Plain script, loaded after mandala.js and habits.js.

   A Mandala step is linked to a routine task by a reference on the task
   (habits.mandala_node_id), never by copying progress:
     - the schedule is the routine's own (habits.days_of_week, plus once_on for
       a one-time task);
     - every completion is the routine's own check-in, one per task per day;
     - a ONE-TIME task completes its step (the database does this, so it is the
       same on every device); a RECURRING task never does -- the person marks
       the larger goal done themselves;
     - unlinking, or removing the task, never deletes the step.
   The database enforces who may link what (own step, Ritual only, one live task
   per step); this file only makes that pleasant. */

let plSheetFrom = null;      // the element to give focus back to
let plOrigins = {};          // step id -> { cat, idx }  (for the little flower on a routine row)

/* ---------- where a routine task came from ---------- */
async function plLoadOrigins(){
  try {
    const ids = [...new Set((habitsCache || []).map(h => h.mandala_node_id).filter(Boolean))];
    if (!ids.length || !sb){ plOrigins = {}; return; }
    const { data: steps } = await sb.from('mandala_nodes').select('id,parent_id').in('id', ids);
    const parents = [...new Set((steps || []).map(n => n.parent_id).filter(Boolean))];
    const { data: cats } = parents.length ? await sb.from('mandala_nodes').select('id,title,position').in('id', parents) : { data: [] };
    const byId = {}; (cats || []).forEach(c => { byId[c.id] = c; });
    const out = {};
    (steps || []).forEach(n => { const c = byId[n.parent_id]; if (c) out[n.id] = { cat: c.title, idx: c.position }; });
    plOrigins = out;
  } catch(e){ plOrigins = {}; }
}
function habitOriginChip(h){
  const o = h && h.mandala_node_id && plOrigins[h.mandala_node_id];
  if (!o) return '';
  return `<span class="pl-origin" title="From your Life Plan">${PlayfulArt.miniFlower(o.idx)}<span>${pwEscape(o.cat)}</span></span>`;
}

/* ---------- the bottom sheet ---------- */
function plCloseSheet(){
  const el = document.getElementById('plSheetScrim'); if (el) el.remove();
  document.removeEventListener('keydown', plSheetKey);
  if (plSheetFrom && document.contains(plSheetFrom)) plSheetFrom.focus({ preventScroll: true });
  plSheetFrom = null;
}
function plSheetKey(ev){
  if (ev.key === 'Escape'){ plCloseSheet(); return; }
  if (ev.key !== 'Tab') return;
  const box = document.getElementById('plSheet'); if (!box) return;
  const f = [...box.querySelectorAll('button,input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (ev.shiftKey && document.activeElement === first){ ev.preventDefault(); last.focus(); }
  else if (!ev.shiftKey && document.activeElement === last){ ev.preventDefault(); first.focus(); }
}

async function openRoutineSheet(nodeId){
  if (!(await mRequireRitual('mandala_routine'))) return;
  plSheetFrom = document.activeElement;
  if (typeof loadHabits === 'function') await loadHabits({ force: true, silent: true });
  const node = mNodes.find(n => n.id === nodeId); if (!node) return;
  const cat = mNodes.find(n => n.id === node.parent_id);
  const existing = MandalaLogic.linkedHabit(habitsCache, nodeId);
  const sched = MandalaLogic.fieldsToSchedule(existing || {});
  const idx = cat ? cat.position : 0;
  const days = MandalaLogic.DAY_NAMES.map((d, i) => `<button type="button" class="pl-day" data-d="${i}" aria-pressed="${sched.days.includes(i) && sched.kind === 'custom'}" onclick="plToggleDay(this)">${d}</button>`).join('');
  const kinds = [['daily', 'Daily'], ['weekdays', 'Weekdays'], ['custom', 'Custom days'], ['once', 'Once']];
  const scrim = document.createElement('div');
  scrim.className = 'pl-scrim'; scrim.id = 'plSheetScrim';
  scrim.addEventListener('click', ev => { if (ev.target === scrim) plCloseSheet(); });
  scrim.innerHTML = `<div class="pl-sheet" id="plSheet" role="dialog" aria-modal="true" aria-labelledby="plSheetTitle">
    <div class="pl-grab" aria-hidden="true"></div>
    <h3 id="plSheetTitle">${existing ? 'Your morning routine step' : 'Add to morning routine'}</h3>
    <div class="origin"><span>From your Mandala:</span> <span class="pl-linkbadge">${PlayfulArt.miniFlower(idx)} ${pwEscape(cat ? cat.title : 'Life Plan')}</span></div>
    <p style="font-size:14px;margin:-4px 0 12px;color:#5A4670">${pwEscape(node.title)}</p>
    <label class="ev-field"><span>Routine task</span><input id="plTaskName" type="text" maxlength="80" value="${pwEscape(existing ? existing.name : node.title)}"></label>
    <fieldset class="pl-seg"><legend>Schedule</legend>
      ${kinds.map(([k, l]) => `<label><input type="radio" name="plKind" value="${k}" ${sched.kind === k ? 'checked' : ''} onchange="plKindChanged()"> ${l}</label>`).join('')}
    </fieldset>
    <div id="plCustomDays" class="pl-days" role="group" aria-label="Days of the week" style="display:${sched.kind === 'custom' ? 'flex' : 'none'}">${days}</div>
    <label class="ev-field" id="plOnceRow" style="display:${sched.kind === 'once' ? 'flex' : 'none'}"><span>Which day?</span><input id="plOnceDate" type="date" value="${pwEscape(sched.once_on || localDateStr())}" min="${localDateStr()}"></label>
    <p class="pl-step-meta" id="plRuleNote" style="margin:0 0 8px"></p>
    <div class="save-msg" id="plSheetMsg" role="alert"></div>
    <button class="pl-btn" id="plSheetSave" onclick="plSaveRoutine('${nodeId}')">${existing ? 'Save my routine step' : 'Add to my routine'}</button>
    ${existing ? `<button class="pl-btn cream" onclick="plUnlink('${nodeId}', false)">Unlink from my Mandala (keep it in my routine)</button>
      <button class="pl-btn cream" style="color:#A3392B" onclick="plUnlink('${nodeId}', true)">Remove from my routine</button>` : ''}
    <button class="pl-btn cream" onclick="plCloseSheet()">Not now</button>
  </div>`;
  document.body.appendChild(scrim);
  document.addEventListener('keydown', plSheetKey);
  plKindChanged();
  const n = document.getElementById('plTaskName'); if (n) n.focus({ preventScroll: true });
}
function plSelectedKind(){ const r = document.querySelector('input[name="plKind"]:checked'); return r ? r.value : 'daily'; }
function plToggleDay(btn){ btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true')); }
function plKindChanged(){
  const k = plSelectedKind();
  document.getElementById('plCustomDays').style.display = k === 'custom' ? 'flex' : 'none';
  document.getElementById('plOnceRow').style.display = k === 'once' ? 'flex' : 'none';
  document.getElementById('plRuleNote').textContent = k === 'once'
    ? 'Ticking this off will also mark your Mandala step done.'
    : 'Each day you tick it counts on its own. Your Mandala step stays open until you tick its leaf yourself.';
}

async function plSaveRoutine(nodeId){
  const msg = document.getElementById('plSheetMsg'), btn = document.getElementById('plSheetSave');
  const name = (document.getElementById('plTaskName').value || '').trim().slice(0, 80);
  if (!name){ msg.textContent = 'Give the task a few words.'; return; }
  const kind = plSelectedKind();
  const custom = [...document.querySelectorAll('#plCustomDays .pl-day[aria-pressed="true"]')].map(b => Number(b.dataset.d));
  const f = MandalaLogic.scheduleToFields(kind, custom, (document.getElementById('plOnceDate') || {}).value);
  if (!f.ok){ msg.textContent = f.error; return; }
  if (navigator.onLine === false){ msg.textContent = "You're offline \u2014 try again when you're back online."; return; }
  const existing = MandalaLogic.linkedHabit(habitsCache, nodeId);
  if (!existing){
    // Linking twice must not happen by accident (the database refuses it too).
    if (mLinks[nodeId]){ msg.textContent = 'This step is already in your routine.'; return; }
    const inList = habitsCache.filter(h => h.time_of_day === 'morning').length;
    if (inList >= habitSlotsFor('morning')){
      msg.textContent = 'Your Morning Routine has no free space right now. Keep practising to earn more, or remove a task you no longer need.'; return;
    }
  }
  btn.disabled = true; msg.textContent = 'Saving\u2026';
  let error;
  if (existing){
    ({ error } = await sb.from('habits').update({ name, days_of_week: f.days_of_week, once_on: f.once_on }).eq('id', existing.id));
  } else {
    ({ error } = await sb.from('habits').insert({ user_id: currentUser.id, name, time_of_day: 'morning',
      sort_order: habitsCache.filter(h => h.time_of_day === 'morning').length,
      days_of_week: f.days_of_week, once_on: f.once_on, mandala_node_id: nodeId }));
  }
  if (error){
    btn.disabled = false;
    msg.textContent = error.code === '23505' ? 'This step is already in your routine.'
      : /42501|Ritual|row-level/i.test((error.code || '') + (error.message || '')) ? 'Adding to your routine needs an active Ritual plan.'
      : "Couldn't save that \u2014 try again.";
    return;
  }
  plCloseSheet();
  await plRefreshAfterChange();
  mMsg('A little step toward the life you\u2019re creating.', 'ok');
}

/* keepTask=false: the task stays in the routine, just no longer tied to the step.
   removeTask=true: the task leaves the routine (archived, as every removal is).
   Either way the Mandala step itself is untouched. */
async function plUnlink(nodeId, removeTask){
  const h = MandalaLogic.linkedHabit(habitsCache, nodeId); if (!h) return;
  const verb = removeTask ? 'Remove this task from your routine? Your Mandala step stays.' : 'Unlink this task? It stays in your routine, and your Mandala step stays.';
  if (!confirm(verb)) return;
  const patch = removeTask ? { archived: true, mandala_node_id: null } : { mandala_node_id: null };
  const { error } = await sb.from('habits').update(patch).eq('id', h.id);
  if (error){ const m = document.getElementById('plSheetMsg'); if (m) m.textContent = "Couldn't do that \u2014 try again."; return; }
  plCloseSheet();
  await plRefreshAfterChange();
  mMsg(removeTask ? 'Removed from your routine. Your step is still in your Mandala.' : 'Unlinked. The task stays in your routine.', 'ok');
}
async function plRefreshAfterChange(){
  if (typeof forgetFetch === 'function') forgetFetch('habits');
  if (typeof loadHabits === 'function') await loadHabits({ force: true, silent: true });
  await plLoadOrigins();
  if (typeof mReload === 'function' && document.getElementById('mandalaBody') && mPlan) await mReload();
  if (typeof repaintHabitLists === 'function') repaintHabitLists();
}

/* ---------- completing a linked task ---------- */
function plWinSeen(habitId, dateStr){ try { return localStorage.getItem(`pl_win_${habitId}_${dateStr}`) === '1'; } catch(e){ return false; } }
function plMarkWin(habitId, dateStr){ try { localStorage.setItem(`pl_win_${habitId}_${dateStr}`, '1'); } catch(e){} }

/* Called by habits.js once a check-in has really been saved. Idempotent: the
   sparkle is a flag, and the prompt is shown at most once per task per day. */
async function onLinkedRoutineDone(habitId, dateStr){
  const h = (habitsCache || []).find(x => x.id === habitId);
  if (!h || !h.mandala_node_id) return;
  let node = null, cat = null;
  try {
    const { data: steps } = await sb.from('mandala_nodes').select('id,title,parent_id').eq('id', h.mandala_node_id).limit(1);
    node = steps && steps[0]; if (!node) return;
    const { data: cats } = await sb.from('mandala_nodes').select('id,title,position').eq('id', node.parent_id).limit(1);
    cat = cats && cats[0];
  } catch(e){ return; }
  try { sessionStorage.setItem('pl_sparkle', node.parent_id); } catch(e){}
  let off = false; try { off = localStorage.getItem('pl_no_win_prompt') === '1'; } catch(e){}
  if (off || plWinSeen(habitId, dateStr) || document.getElementById('plWin')) return;
  plMarkWin(habitId, dateStr);
  plShowWinPrompt(h, node, cat, dateStr);
}
function plShowWinPrompt(h, node, cat, dateStr){
  const box = document.createElement('div');
  box.className = 'pl-win'; box.id = 'plWin'; box.setAttribute('role', 'status');
  const cats = Array.from({ length: 8 }, (_, i) => (cat && i === cat.position) ? { id: cat.id, title: cat.title, done: 1, total: 1, pct: 100 } : { id: 'x' + i, title: '', done: 0, total: 0, pct: 0 });
  box.innerHTML = `<div class="pl-mini" aria-hidden="true">${PlayfulArt.flowerSvg(cats, { sparkleId: cat && cat.id })}</div>
    <div><p>Look at you keeping a promise to yourself. Would you like to bank this win?</p>
      <div class="row"><button class="pl-btn" id="plWinYes">Deposit Evidence</button><button class="pl-btn soft" id="plWinNo">Not Now</button></div>
      <button class="pl-link" id="plWinOff">Don\u2019t ask me this again</button></div>`;
  document.body.appendChild(box);
  const close = () => { box.remove(); document.removeEventListener('keydown', esc); };
  const esc = ev => { if (ev.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  document.getElementById('plWinNo').onclick = close;
  document.getElementById('plWinOff').onclick = () => { try { localStorage.setItem('pl_no_win_prompt', '1'); } catch(e){} close(); };
  document.getElementById('plWinYes').onclick = () => {
    close();
    // A draft only: nothing is saved until they edit it and tap Deposit.
    evPrefill = { title: node.title || h.name, description: '', proves: '', category: 'moment', occurred_on: dateStr, mandala_node_id: node.id };
    showEvidencePage('deposit');
  };
}
