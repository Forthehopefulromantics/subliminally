/* views/inbox.js — everything captured from the + button that has not found a home yet.
   Ideas stay in the vault; they never become active projects on their own. */
import { app } from '../core.js';
import { h, toast } from '../ui.js';
import { fmtDate } from '../dates.js';
import { rerender, openCapture } from './shared.js';

const LABEL = { idea: 'Idea', note: 'Note', contact: 'Contact', opportunity: 'Opportunity', task: 'Task', expense: 'Expense' };

export function render() {
  const all = app.get('captures').slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const inbox = all.filter((c) => c.status === 'inbox'), vault = all.filter((c) => c.kind === 'idea' && c.status === 'processed'), done = all.filter((c) => c.status !== 'inbox' && !(c.kind === 'idea' && c.status === 'processed')).slice(0, 15);
  const toTask = async (c) => { const t = await app.save('tasks', { title: c.kind === 'contact' || c.kind === 'opportunity' ? `Follow up: ${c.body}` : c.body, status: 'todo', priority: 0, area: c.kind === 'opportunity' ? 'brand' : 'life', notes: null, due_date: null, scheduled_date: null, est_minutes: null, goal_id: null, repeat: null, sort: 0, data: { from_capture: c.id } });
    if (t) { await app.save('captures', { ...c, status: 'processed', data: { ...c.data, task_id: t.id } }); toast('Made a task.', 'good'); rerender(); } };
  const row = (c, actions) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, c.body), h('div', { class: 'm' }, `${LABEL[c.kind] || c.kind} · ${fmtDate((c.created_at || '').slice(0, 10) || app.today())}`)), actions);
  const act = (label, fn) => h('button', { class: 'link', onclick: async () => { await fn(); rerender(); } }, label);
  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Inbox'), h('h1', {}, 'Captured, not yet sorted'), h('p', {}, 'Get it out of your head first. Sort it when you have a calm minute. New ideas wait in the vault until you decide to act on one.')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => openCapture('idea') }, '+ Capture')),
    h('div', { class: 'card' }, h('h3', {}, `To sort (${inbox.length})`), inbox.length ? inbox.map((c) => row(c, [
      act('Make a task', () => toTask(c)), c.kind === 'idea' ? act('Keep in vault', () => app.save('captures', { ...c, status: 'processed' })) : act('Done', () => app.save('captures', { ...c, status: 'processed' })),
      act('Dismiss', () => app.save('captures', { ...c, status: 'dismissed' }))])) : h('div', { class: 'empty' }, 'Inbox zero.')),
    h('div', { class: 'card' }, h('h3', {}, `Idea vault (${vault.length})`), vault.length ? vault.map((c) => row(c, [act('Make a task', () => toTask(c)), act('Remove', () => app.remove('captures', c.id))])) : h('div', { class: 'empty' }, 'Ideas you keep land here, safely out of your active plan.')),
    done.length ? h('details', { class: 'card' }, h('summary', {}, `Sorted (${done.length})`), done.map((c) => row(c, act('Undo', () => app.save('captures', { ...c, status: 'inbox' }))))) : null,
    h('p', { class: 'tiny muted' }, 'Contacts and opportunities are saved here for now. The Solar and Brand CRMs (Phase 2) will take them from here.'));
}
