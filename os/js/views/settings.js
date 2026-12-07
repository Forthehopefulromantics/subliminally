/* views/settings.js — preferences, costs, integration status, data control, roadmap. */
import { app, MODES } from '../core.js';
import { h, field, selectEl, openSheet, confirmSheet, toast, money } from '../ui.js';
import { fmtDateLong, fmtTime } from '../dates.js';
import { rerender } from './shared.js';
import { TABLES } from '../store.js';

let health = null, audit = null;
const ZONES = ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu', 'America/Toronto', 'America/Mexico_City', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Dubai', 'Australia/Sydney', 'UTC'];

export function render(ctx) {
  const s = app.settings();
  if (health === null && !app.localMode) { health = false; app.api('health').then((j) => { health = j; rerender(); }).catch(() => { health = { error: true }; rerender(); }); }
  const tzList = [...new Set([s.timezone, Intl.DateTimeFormat().resolvedOptions().timeZone, ...ZONES].filter(Boolean))];
  const f = { name: h('input', { type: 'text', value: s.name || '' }), tz: selectEl(tzList.map((z) => [z, z.replace(/_/g, ' ')]), s.timezone), theme: selectEl([['auto', 'Follow the clock (day 6 AM to 7 PM)'], ['day', 'Always day'], ['night', 'Always night']], s.theme || 'auto'),
    motion: selectEl([['auto', 'Follow my device'], ['reduce', 'Reduce motion']], s.reduce_motion || 'auto'), goal: h('input', { type: 'number', min: 1, max: 100, value: s.weekly_execution_goal || 85 }),
    mode: selectEl(Object.entries(MODES).map(([k, m]) => [k, m.label]), s.mode || 'standard'), water: h('input', { type: 'number', min: 1, value: s.water_goal || 8 }),
    solar: h('input', { type: 'number', min: 0, step: '0.5', value: (s.capacity || {}).solar ?? 20 }), brand: h('input', { type: 'number', min: 0, step: '0.5', value: (s.capacity || {}).brand ?? 10 }), fthr: h('input', { type: 'number', min: 0, step: '0.5', value: (s.capacity || {}).fthr ?? 5 }), budget: h('input', { type: 'number', min: 0, step: '1', value: (s.cost_limits || {}).monthly_software_budget ?? 0 }),
    tools: h('textarea', { value: (s.tools_in_use || []).join('\n'), placeholder: 'One per line: Canva, Notion, Google Workspace…' }) };
  const save = async () => { const cap = { solar: +f.solar.value || 0, brand: +f.brand.value || 0, fthr: +f.fthr.value || 0 };
    if (await app.patchSettings({ name: f.name.value.trim() || 'Kyla', timezone: f.tz.value, theme: f.theme.value, reduce_motion: f.motion.value, weekly_execution_goal: +f.goal.value || 85, mode: f.mode.value, water_goal: +f.water.value || 8, capacity: cap, weekly_work_hours: cap.solar + cap.brand + cap.fthr, cost_limits: { monthly_software_budget: +f.budget.value || 0 }, tools_in_use: f.tools.value.split('\n').map((x) => x.trim()).filter(Boolean) })) { ctx.applyTheme(); toast('Saved.', 'good'); rerender(); } };
  const cap = (+f.solar.value || 0) + (+f.brand.value || 0) + (+f.fthr.value || 0);

  const integ = [['Database (Supabase)', app.localMode ? 'Local test mode: stored only in this browser' : 'Connected. Your rows are private to you.', app.localMode ? 'bad' : 'good'],
    ['Bank connection', 'Not connected. Use manual entry and CSV import. A secure provider arrives in Phase 3, and only with your approval, because it can cost money.', ''],
    ['Google Calendar', 'Not connected. Phase 3.' + (health && health.google ? ' (server key present)' : ''), ''], ['Gmail and Priority Inbox', 'Not connected. Phase 3, read-only first. Nothing is ever sent, deleted or archived without your rules and approval.', ''],
    ['Email sending for brand outreach', 'Not connected. Phase 2, behind an approval queue.' + (health && health.email ? ' (server key present)' : ''), ''], ['AI drafting', 'Not connected. Today\'s briefing and reviews are rule-based from your own records.' + (health && health.ai ? ' (server key present)' : ''), ''],
    ['Scheduled automation', 'Not running. It needs a real server-side scheduler, built in Phase 3. There are no simulated timers.', '']];
  const cost = [['Hosting and database', 'Already part of Subliminally', 0], ['Becoming Her OS itself', 'Runs on that same project; no new service', 0], ['CSV import, local reports, calendar, plan', 'No outside service', 0], ['Bank data provider', 'Not activated (Phase 3). Typically paid per connected account', null], ['AI provider', 'Not activated. Usage-based', null], ['Email sending provider', 'Not activated (Phase 2). Has a free tier', null]];
  const phases = [['Phase 1: Core operating system', 'Built: sign-in, command center, 12 week plan, tasks, calendar, routines, wellness, manual money, journal, inbox, data export and erase.'], ['Phase 2: Revenue infrastructure', 'Not started: solar CRM and commission calculator, brand CRM, approved email sending, follow-ups, reply sorting.'], ['Phase 3: Personal automation', 'Not started: Google Calendar and Gmail, bank provider, AI briefings, scheduled workflows with history.'], ['Phase 4: Expansion', 'Not started: Content Radar, Second Brain, creative career, FTHR headquarters, advanced analytics.']];

  return h('div', { class: 'stack' }, h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Settings'), h('h1', {}, 'Make it yours'), h('p', {}, 'Every goal, target, schedule and interval in this app is editable.')),
    h('div', { class: 'card' }, h('h2', {}, 'You'), h('div', { class: 'form cols' }, field('Name', f.name), field('Timezone', f.tz), field('Day or night', f.theme), field('Motion', f.motion), field('Weekly execution goal (%)', f.goal), field('Default daily mode', f.mode), field('Water goal (glasses)', f.water)),
      h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn ghost small', onclick: () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; f.tz.value = tzList.includes(z) ? z : f.tz.value; toast(`This device is in ${z}. Press Save to switch.`); } }, 'Use this device\'s timezone'))),
    h('div', { class: 'card' }, h('h2', {}, 'Weekly work budget'), h('p', { class: 'small muted' }, 'The calendar asks before it schedules past these. Workouts, therapy, classes, meals and rest are protected and not counted here.'), h('div', { class: 'form cols' }, field('Solar (hours/week)', f.solar), field('Brand and content (hours/week)', f.brand), field('FTHR and Subliminally (hours/week)', f.fthr)), h('p', { class: 'small' }, `Total ${cap} hours a week.`)),
    h('div', { class: 'card' }, h('h2', {}, 'Costs'), h('p', { class: 'small muted' }, 'Nothing paid is switched on. Nothing in this app can start a charge without you adding a key yourself.'),
      h('table', { class: 't' }, h('tbody', {}, cost.map(([n, d, c]) => h('tr', {}, h('td', {}, n, h('div', { class: 'tiny muted' }, d)), h('td', { class: 'r' }, c === null ? 'off' : money(c) + '/mo'))))), h('p', { class: 'small' }, h('strong', {}, 'Added recurring cost today: $0.')),
      h('div', { class: 'form cols', style: 'margin-top:8px' }, field('Monthly software budget ($), a ceiling for any future service', f.budget), field('Tools I already pay for, so none get duplicated', f.tools, 'full'))),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: save }, 'Save settings')),
    h('div', { class: 'card' }, h('h2', {}, 'Integrations: what is real'), h('div', { class: 'stack' }, integ.map(([n, d, tone]) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, n), h('div', { class: 'm' }, d)), h('span', { class: `pill ${tone}` }, tone === 'good' ? 'live' : tone === 'bad' ? 'test' : 'not connected'))))),
    dataCard(ctx), auditCard(ctx),
    h('div', { class: 'card' }, h('h2', {}, 'Roadmap'), phases.map(([t, d]) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, t), h('div', { class: 'm' }, d))))),
    h('div', { class: 'card' }, h('h2', {}, 'Install'), h('p', { class: 'small' }, 'On a phone, use your browser\'s Share or menu button and choose Add to Home Screen. Becoming Her OS opens like an app.')));
}

function dataCard(ctx) {
  return h('div', { class: 'card' }, h('h2', {}, 'Your data'),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: async () => { const all = await app.store.loadAll(); const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), app: 'becoming-her-os', tables: Object.fromEntries(Object.entries(all).map(([k, v]) => [TABLES[k], v])) }, null, 2)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: `becoming-her-os-${app.today()}.json` }); document.body.append(a); a.click(); a.remove(); toast('Exported everything, including your journal. Keep the file private.', 'good'); } }, 'Export everything (JSON)'),
      h('button', { class: 'btn danger', onclick: async () => { const sh = h('input', { type: 'text', 'aria-label': 'Type ERASE', placeholder: 'ERASE' }); const body = h('div', { class: 'stack' }, h('p', {}, 'This deletes every plan, task, event, log, transaction, journal entry and setting in Becoming Her OS. Your Subliminally account and its subliminals are not touched. It cannot be undone. Export first if you want a copy.'), field('Type ERASE to confirm', sh), h('button', { class: 'btn danger', onclick: async () => { if (sh.value !== 'ERASE') { toast('Type ERASE exactly.', 'bad'); return; } try { await app.store.eraseAll(); toast('Everything erased.', 'good'); location.reload(); } catch (e) { toast(`Could not erase: ${e.message}`, 'bad'); } } }, 'Erase all Becoming Her OS data')); openSheet('Erase all data?', body); } }, 'Erase all OS data'),
      !app.localMode ? h('button', { class: 'btn danger', onclick: async () => { if (!(await confirmSheet('Delete your whole account?', 'This permanently deletes your login and everything attached to it, in Subliminally as well as here. Cancel any subscription first. It cannot be undone.', 'Delete account', true))) return;
        try { const { data } = await ctx.sb.auth.getSession(); const r = await fetch('/api/delete-account', { method: 'POST', headers: { Authorization: 'Bearer ' + data.session.access_token } }); if (!r.ok) throw new Error('The server refused'); await ctx.sb.auth.signOut(); location.href = '/'; } catch (e) { toast(`Could not delete: ${e.message}`, 'bad'); } } }, 'Delete account') : null),
    h('p', { class: 'tiny muted', style: 'margin-top:8px' }, 'Journal and wellness entries are private: they are not used in reports and are never sent to an outside service.'),
    !app.localMode ? h('button', { class: 'link', onclick: async () => { await ctx.sb.auth.signOut(); location.reload(); } }, 'Sign out') : null);
}

function auditCard(ctx) {
  if (app.localMode) return h('div', { class: 'card' }, h('h2', {}, 'Activity log'), h('p', { class: 'small muted' }, 'The audit log is written by the database. It is available when connected to Supabase.'));
  const body = h('div', {}); const show = async () => { const { data, error } = await ctx.sb.from('os_audit_log').select('*').order('at', { ascending: false }).limit(40); body.replaceChildren(error ? h('p', { class: 'note bad' }, error.message) : data.length ? h('table', { class: 't' }, h('tbody', {}, data.map((r) => h('tr', {}, h('td', {}, new Date(r.at).toLocaleString()), h('td', {}, r.op.toLowerCase()), h('td', {}, r.table_name.replace('os_', '')))))) : h('p', { class: 'small muted' }, 'Nothing yet.')); };
  return h('div', { class: 'card' }, h('h2', {}, 'Activity log'), h('p', { class: 'small muted' }, 'The database records that a row changed (which table, when) but never what was in it.'), h('button', { class: 'btn ghost small', onclick: show }, 'Show recent activity'), body);
}
