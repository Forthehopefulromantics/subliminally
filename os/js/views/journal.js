/* views/journal.js — Personal Growth. Private: these entries are never sent to an AI
   or other outside service, never included in a report, and not indexed by search. */
import { app } from '../core.js';
import { h, field, openSheet, confirmSheet, toast, selectEl } from '../ui.js';
import { fmtDate } from '../dates.js';
import { rerender } from './shared.js';

let kind = 'evening', filter = '';
const KINDS = {
  morning: { label: 'Morning journal', prompts: ['What matters most today?', 'What would make today a win, even a small one?', 'What might get in the way, and what will I do about it?'] },
  evening: { label: 'Evening reflection', prompts: null },
  gratitude: { label: 'Gratitude', prompts: ['Three things I am grateful for', 'One person I am grateful for, and why'] },
  friendship: { label: 'Friendship check-in', prompts: ['Who did I connect with this week?', 'Who do I want to check in on?', 'Did I show up the way I want to for my friends?'] },
  relationship: { label: 'Relationship accountability', prompts: ['Where did I practice discernment, trust or independence?', 'Where did I override my own judgment?', 'What do I want to do differently?'] },
  boundaries: { label: 'Personal boundaries', prompts: ['A boundary I held', 'A boundary I need to set, and with whom', 'What makes it hard?'] },
  emotional: { label: 'Emotional reflection', prompts: ['What am I feeling, and where do I feel it?', 'What does this feeling need?', 'What is within my control right now?'] },
  therapy_prep: { label: 'Therapy preparation', prompts: ['What do I want to talk about?', 'What has changed since last time?', 'What do I want to ask or work on?'] },
};
const prompts = (k) => KINDS[k].prompts || app.settings().reflection_questions || [];

export function render() {
  const entries = app.get('journal').slice().sort((a, b) => b.log_date.localeCompare(a.log_date) || (b.created_at || '').localeCompare(a.created_at || '')).filter((e) => !filter || e.kind === filter).slice(0, 60);
  const cycle = app.cycle(); const d = (cycle && cycle.data) || {};
  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Personal growth'), h('h1', {}, 'Her private room'), h('p', {}, 'Nothing here leaves this app. It is never sent to an AI or an outside service, never used in a report, and not included in search.')),
    h('div', { class: 'card' }, h('h3', {}, 'Write'), h('div', { class: 'tabs' }, Object.entries(KINDS).map(([k, v]) => h('button', { class: 'chip', 'aria-pressed': String(kind === k), onclick: () => { kind = k; rerender(); } }, v.label))),
      h('button', { class: 'btn', onclick: () => entrySheet(null, kind) }, `Start: ${KINDS[kind].label}`)),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Identity statements'), h('a', { href: '#/plan' }, 'Edit in plan')), (d.identity || []).length ? h('ul', { class: 'brief' }, d.identity.map((x) => h('li', {}, x))) : h('p', { class: 'small muted' }, 'Add identity statements in your plan.'),
        d.vision ? [h('div', { class: 'anchor' }, 'Vision'), h('p', { class: 'small' }, d.vision)] : null, d.anti_vision ? [h('div', { class: 'anchor' }, 'Anti-vision'), h('p', { class: 'small' }, d.anti_vision)] : null),
      affirmations()),
    h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Entries'), selectEl([['', 'All'], ...Object.entries(KINDS).map(([k, v]) => [k, v.label])], filter, { 'aria-label': 'Filter entries', style: 'width:auto', onchange: (e) => { filter = e.target.value; rerender(); } })),
      entries.length ? entries.map((e) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, (KINDS[e.kind] || { label: e.kind }).label), h('div', { class: 'm' }, fmtDate(e.log_date))), h('button', { class: 'link', onclick: () => entrySheet(e, e.kind) }, 'Open'))) : h('div', { class: 'empty' }, 'No entries yet.')));
}

function affirmations() {
  const list = app.settings().affirmations || []; const ta = h('textarea', { 'aria-label': 'Affirmations, one per line', value: list.join('\n'), style: 'min-height:130px' });
  return h('div', { class: 'card' }, h('h3', {}, 'Affirmations'), h('p', { class: 'small muted' }, 'One shows on Today each day. One per line.'), ta,
    h('button', { class: 'btn small', style: 'margin-top:8px', onclick: async () => { if (await app.patchSettings({ affirmations: ta.value.split('\n').map((x) => x.trim()).filter(Boolean) })) toast('Saved.', 'good'); } }, 'Save'));
}

function entrySheet(entry, k) {
  const date = h('input', { type: 'date', value: entry ? entry.log_date : app.today() });
  const qs = entry ? Object.keys(entry.answers || {}) : prompts(k); const answers = entry ? { ...entry.answers } : {};
  const areas = qs.map((q) => ({ q, el: h('textarea', { value: answers[q] || '', 'aria-label': q, style: 'min-height:70px' }) }));
  const free = h('textarea', { value: entry ? entry.body || '' : '', 'aria-label': 'Anything else', placeholder: 'Anything else…' });
  const save = async () => {
    const a = {}; areas.forEach(({ q, el }) => { if (el.value.trim()) a[q] = el.value.trim(); });
    if (!Object.keys(a).length && !free.value.trim()) { toast('Write something first, or close this.', 'bad'); return; }
    const row = await app.save('journal', { ...(entry || {}), log_date: date.value, kind: k, answers: a, body: free.value.trim() || null });
    if (row) {
      const key = { morning: 'journal_am', evening: 'journal_pm' }[k];                      // writing it counts as doing the routine item
      if (key) for (const i of app.routineFor(app.mode(date.value)).filter((x) => x.key === key)) if (!app.isChecked(i.id, date.value)) await app.toggleRoutine(i, date.value);
      s.close(); toast('Saved privately.', 'good'); rerender();
    }
  };
  const body = h('div', { class: 'stack' }, field('Date', date), areas.map(({ q, el }) => field(q, el)), free,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: save }, 'Save'), entry ? h('button', { class: 'btn danger', onclick: async () => { if (await confirmSheet('Delete this entry?', 'It is removed for good.', 'Delete', true)) { await app.remove('journal', entry.id); s.close(); rerender(); } } }, 'Delete') : null));
  const s = openSheet((KINDS[k] || { label: k }).label, body);
}
