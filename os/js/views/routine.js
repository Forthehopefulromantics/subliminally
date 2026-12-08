/* views/routine.js — the adaptive daily routine. Anchors are events (waking, eating
   lunch, finishing work, preparing for bed), not clock times. Switching mode changes
   what is shown; every check already made stays on its own date. */
import { app, MODES, AREAS, AREA_LABEL } from '../core.js';
import { h, bar, field, selectEl, openSheet, confirmSheet, toast } from '../ui.js';
import { addDays, fmtDate, dayName } from '../dates.js';
import { checkBtn, rerender } from './shared.js';

let viewDate = null;
const ANCHOR_ORDER = ['wake', 'before_work', 'lunch', 'work_done', 'bed', 'anytime'];
const PROTECT = [['rest', 'Rest day'], ['safety', 'Safety or housing first'], ['health', 'Health first']];

export function render() {
  const today = app.today(); const date = viewDate || today; const isToday = date === today;
  const mode = app.mode(date); const items = app.routineFor(mode);
  const dl = app.dayLog(date); const anchors = app.settings().anchors || {};
  const done = items.filter((i) => app.isChecked(i.id, date)).length;
  const ds = app.dayScore(date);

  const modes = h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Mode'), h('span', { class: 'small muted' }, 'Changing it never loses what you have done')),
    h('div', { class: 'tabs', role: 'group', 'aria-label': 'Daily mode' }, Object.entries(MODES).map(([k, m]) => h('button', { class: 'chip', 'aria-pressed': String(k === mode), onclick: async () => { await app.setMode(date, k); rerender(); } }, m.label))),
    h('p', { class: 'small muted' }, MODES[mode].blurb));

  const protect = h('div', { class: 'card' }, h('h3', {}, 'Protect this day'),
    h('p', { class: 'small muted' }, 'Rest and safety are part of the plan. A protected day has no score, and it reduces that week\'s targets so you are never behind for taking care of yourself.'),
    h('div', { class: 'tabs', style: 'margin-top:10px' }, PROTECT.map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(dl && dl.protected === k), onclick: async () => { await app.setDayLog(date, { protected: dl && dl.protected === k ? null : k }); rerender(); } }, l))));

  const byAnchor = {}; items.forEach((i) => { (byAnchor[i.anchor] ||= []).push(i); });
  const list = h('div', { class: 'card' },
    h('div', { class: 'card-head' }, h('h2', {}, `${MODES[mode].label} routine`), h('span', { class: 'small muted' }, ds.protected ? 'protected day' : `${done} of ${items.length} done`)),
    bar(items.length ? done / items.length : 0, done === items.length && items.length ? 'good' : ''),
    ANCHOR_ORDER.filter((a) => byAnchor[a]).map((a) => [
      h('div', { class: 'anchor' }, anchors[a] || a),
      byAnchor[a].map((i) => { const on = app.isChecked(i.id, date);
        return h('div', { class: `item ${on ? 'done' : ''}` }, checkBtn(on, `${on ? 'Undo' : 'Complete'}: ${i.title}`, async () => { await app.toggleRoutine(i, date); rerender(); }),
          h('div', { class: 'body' }, h('div', { class: 't' }, i.title), h('div', { class: 'm' }, AREA_LABEL[i.area] || i.area, i.is_core ? ' · core' : ''))); }),
    ]), items.length ? null : h('div', { class: 'empty' }, 'No routine items for this mode. Add some below.'));

  /* the week strip: tap a day to look back at it, history intact */
  const days = Array.from({ length: 7 }, (_, i) => addDays(app.weekStart(), i));
  const strip = h('div', { class: 'card' }, h('h3', {}, 'This week'),
    h('div', { class: 'row', style: 'gap:6px' }, days.map((d) => { const s = app.dayScore(d);
      return h('button', { class: 'chip', 'aria-pressed': String(d === date), 'aria-label': `${fmtDate(d)}: ${s.protected ? 'protected day' : s.score == null ? 'no score' : Math.round(s.score) + ' percent'}`, onclick: () => { viewDate = d; rerender(); } },
        dayName(d, true), ' ', s.protected ? '◐' : s.score == null ? '·' : `${Math.round(s.score)}%`); })));

  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Adaptive routine'), h('h1', {}, isToday ? 'Today' : fmtDate(date)),
      h('p', {}, 'The routine bends to the day you are actually having. Anchor each part to something that happens, not to a time.'),
      isToday ? null : h('button', { class: 'link', onclick: () => { viewDate = null; rerender(); } }, 'Back to today')),
    h('div', { class: 'grid g2' }, modes, protect), strip, list, editor(mode));
}

function editor(mode) {
  const items = app.get('routineItems').filter((i) => i.mode === mode).sort((a, b) => a.sort - b.sort);
  const edit = (item) => {
    const t = item || { mode, anchor: 'wake', title: '', area: 'life', key: null, is_core: false, enabled: true, sort: items.length + 1, data: {} };
    const f = { title: h('input', { type: 'text', value: t.title }), anchor: selectEl(ANCHOR_ORDER.map((a) => [a, (app.settings().anchors || {})[a] || a]), t.anchor), area: selectEl(AREAS.map((a) => [a, AREA_LABEL[a]]), t.area),
      core: h('input', { type: 'checkbox', checked: t.is_core }), on: h('input', { type: 'checkbox', checked: t.enabled !== false }) };
    const body = h('div', { class: 'stack' }, h('div', { class: 'form cols' }, field('Item', f.title, 'full'), field('Anchored to', f.anchor), field('Area', f.area),
      h('label', { class: 'row small' }, f.core, 'Core (a day of only these still counts as keeping the ritual)'), h('label', { class: 'row small' }, f.on, 'Show in this mode')),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { if (!f.title.value.trim()) { toast('Name the item.', 'bad'); return; } if (await app.save('routineItems', { ...t, title: f.title.value.trim(), anchor: f.anchor.value, area: f.area.value, is_core: f.core.checked, enabled: f.on.checked })) { s.close(); rerender(); } } }, 'Save'),
        item ? h('button', { class: 'btn danger', onclick: async () => { if (await confirmSheet('Remove routine item?', 'Past check-ins stay in your history. It just stops appearing.', 'Remove', true)) { await app.remove('routineItems', item.id); s.close(); rerender(); } } }, 'Remove') : null));
    const s = openSheet(item ? 'Edit routine item' : 'Add routine item', body);
  };
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, `Edit the ${MODES[mode].label} routine`), h('button', { class: 'btn small', onclick: () => edit(null) }, '+ Add item')),
    items.map((i) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, i.title, i.enabled ? '' : ' (hidden)'), h('div', { class: 'm' }, (app.settings().anchors || {})[i.anchor] || i.anchor)), h('button', { class: 'link', onclick: () => edit(i) }, 'Edit'))));
}
