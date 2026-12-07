/* views/tasks.js — deadline-based task lists. */
import { app, AREAS, AREA_LABEL } from '../core.js';
import { h, selectEl } from '../ui.js';
import { addDays, fmtDate } from '../dates.js';
import { taskRow, openTaskSheet, rerender } from './shared.js';

let filter = { area: '', show: 'open' };

export function render() {
  const today = app.today();
  let all = app.get('tasks');
  if (filter.area) all = all.filter((t) => t.area === filter.area);
  const open = all.filter((t) => t.status === 'todo' || t.status === 'doing');
  const byDate = (a, b) => (a.due_date || a.scheduled_date || '9999').localeCompare(b.due_date || b.scheduled_date || '9999') || (a.sort || 0) - (b.sort || 0);
  const day = (t) => t.due_date || t.scheduled_date;
  const groups = [
    ['Overdue', open.filter((t) => day(t) && day(t) < today)],
    ['Today', open.filter((t) => day(t) === today)],
    ['Next 7 days', open.filter((t) => day(t) > today && day(t) <= addDays(today, 7))],
    ['Later', open.filter((t) => day(t) > addDays(today, 7))],
    ['No date', open.filter((t) => !day(t))],
  ];
  const done = all.filter((t) => t.status === 'done').sort((a, b) => (b.completed_at || '').localeCompare(a.completed_at || '')).slice(0, 25);
  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Tasks'), h('h1', {}, 'What needs doing'), h('p', {}, 'Star up to three for today. Anything repeating comes back on its own when you finish it.')),
    h('div', { class: 'row between' },
      h('div', { class: 'row' }, h('label', { class: 'sr', for: 'tf' }, 'Filter by area'), selectEl([['', 'All areas'], ...AREAS.map((a) => [a, AREA_LABEL[a]])], filter.area, { id: 'tf', style: 'width:auto', onchange: (e) => { filter.area = e.target.value; rerender(); } })),
      h('button', { class: 'btn', onclick: () => openTaskSheet(null) }, '+ New task')),
    open.length === 0 ? h('div', { class: 'card empty' }, 'No open tasks. Add one with the button above or the + at the bottom of the screen.') : null,
    groups.filter(([, l]) => l.length).map(([title, list]) => h('div', { class: `card` }, h('div', { class: 'card-head' }, h('h3', {}, title), h('span', { class: 'pill' + (title === 'Overdue' ? ' bad' : '') }, list.length)), list.sort(byDate).map((t) => taskRow(t)))),
    done.length ? h('details', { class: 'card' }, h('summary', {}, `Recently done (${done.length})`), done.map((t) => taskRow(t))) : null);
}
