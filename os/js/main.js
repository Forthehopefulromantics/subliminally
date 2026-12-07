/* main.js — boot, sign-in, seeding, routing and the app shell.
   Sign-in uses the same Supabase project and the same browser session as Subliminally,
   so being signed in to one is being signed in to the other. */
import { app } from './core.js';
import { createSupabaseStore, createLocalStore, TABLES } from './store.js';
import { h, $, icon, toast, openSheet, field } from './ui.js';
import { partsIn, todayIn } from './dates.js';
import * as Today from './views/today.js';
import * as Routine from './views/routine.js';
import * as Plan from './views/plan.js';
import * as Tasks from './views/tasks.js';
import * as Calendar from './views/calendar.js';
import * as Wellness from './views/wellness.js';
import * as Money from './views/money.js';
import * as Journal from './views/journal.js';
import * as Inbox from './views/inbox.js';
import * as Settings from './views/settings.js';
import { openCapture, openTaskSheet, openEventSheet } from './views/shared.js';

const SUPABASE_URL = 'https://eiqylxcgexndzopesvhd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_1g7zbin7PEQhi2e0Y-QM8Q_-0TAfubb';   // publishable by design; row-level security is the lock
const params = new URLSearchParams(location.search);
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname) && params.get('local') === '1';

const ROUTES = {
  today: { label: 'Today', icon: 'today', view: Today }, routine: { label: 'Routine', icon: 'routine', view: Routine }, plan: { label: 'Plan', icon: 'plan', view: Plan },
  tasks: { label: 'Tasks', icon: 'tasks', view: Tasks }, calendar: { label: 'Calendar', icon: 'calendar', view: Calendar }, wellness: { label: 'Wellness', icon: 'wellness', view: Wellness },
  money: { label: 'Money', icon: 'money', view: Money }, journal: { label: 'Journal', icon: 'journal', view: Journal }, inbox: { label: 'Inbox', icon: 'inbox', view: Inbox }, settings: { label: 'Settings', icon: 'settings', view: Settings },
};
const BOTTOM = ['today', 'routine', 'tasks', 'calendar'];
const ctx = { sb: null, applyTheme };

/* -------------------------------------------------------------- sky/theme */
const SKY_KEY = 'bhos.sky';
function skyByClock() { const tz = app.tz ? app.tz() : undefined; let hr; try { hr = partsIn(app.now(), tz || Intl.DateTimeFormat().resolvedOptions().timeZone).hh; } catch { hr = new Date().getHours(); } return hr >= 6 && hr < 19 ? 'day' : 'night'; }
function skyOverride() { try { const o = JSON.parse(localStorage.getItem(SKY_KEY) || 'null'); if (o && Date.now() < o.until) return o.mode; localStorage.removeItem(SKY_KEY); } catch { /* ignore */ } return null; }
function nextBoundary() { const d = new Date(); const hr = d.getHours(); if (hr < 6) d.setHours(6, 0, 0, 0); else if (hr < 19) d.setHours(19, 0, 0, 0); else { d.setDate(d.getDate() + 1); d.setHours(6, 0, 0, 0); } return d.getTime(); }
function applyTheme() {
  const pref = (app.settings && app.settings().theme) || 'auto';
  const sky = pref === 'day' || pref === 'night' ? pref : skyOverride() || skyByClock();
  document.body.dataset.sky = sky;
  const rm = (app.settings && app.settings().reduce_motion) === 'reduce'; document.body.dataset.motion = rm ? 'reduce' : '';
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = sky === 'day' ? '#87C8E6' : '#171233';
  const t = $('#skyToggle'); if (t) { t.replaceChildren(icon(sky === 'day' ? 'moon' : 'sun')); t.setAttribute('aria-label', sky === 'day' ? 'Switch to night' : 'Switch to day'); }
}
function buildSky() {
  const stars = Array.from({ length: 46 }, (_, i) => { const r = (n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1; return h('i', { style: `left:${(r(1) * 100).toFixed(1)}%;top:${(r(2) * 78).toFixed(1)}%;animation-delay:${(r(3) * 4).toFixed(1)}s;opacity:${(.4 + r(4) * .6).toFixed(2)}` }); });
  /* the cloud shape is Subliminally's own */
  const cloud = (n) => `<svg class="cloud ${n}" viewBox="0 0 200 92" xmlns="http://www.w3.org/2000/svg"><path d="M22 90C8 90 0 80 0 68 0 55 10 46 23 49 25 30 42 19 59 26 68 7 93 3 108 16 119 3 142 4 150 19 171 13 189 26 187 47 197 51 202 64 197 76 193 87 182 90 172 90Z"/></svg>`;
  const sky = h('div', { class: 'sky', 'aria-hidden': 'true' }, h('div', { class: 'stars' }, stars), h('div', { class: 'moon' }), h('div', { class: 'sun' }));
  sky.insertAdjacentHTML('afterbegin', ['c1', 'c2', 'c3', 'c4'].map(cloud).join(''));
  return sky;
}

/* ----------------------------------------------------------------- api */
app.localMode = LOCAL;
app.api = async (action, q = {}) => {
  const headers = {}; if (ctx.sb) { const { data } = await ctx.sb.auth.getSession(); if (data.session) headers.Authorization = 'Bearer ' + data.session.access_token; }
  const r = await fetch('/api/os?' + new URLSearchParams({ action, ...q }), { headers });
  if (!r.ok) throw new Error(`${action} failed (${r.status})`);
  return r.json();
};

/* ---------------------------------------------------------------- auth */
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.append(s); }); }

function authScreen(root, message) {
  const email = h('input', { type: 'email', autocomplete: 'email', 'aria-label': 'Email', placeholder: 'you@example.com' });
  const pass = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'Password', placeholder: 'Password' });
  const msg = h('p', { class: 'small', role: 'status', 'aria-live': 'polite' }, message || '');
  const say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? 'var(--bad)' : 'var(--haze)'; };
  const need = (withPass) => { if (!email.value.trim()) { say('Enter your email.', true); return false; } if (withPass && !pass.value) { say('Enter your password.', true); return false; } return true; };
  const signIn = async (e) => { e && e.preventDefault(); if (!need(true)) return; say('Signing in…'); const { error } = await ctx.sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value }); if (error) say(error.message, true); };
  const signUp = async () => { if (!need(true)) return; if (pass.value.length < 8) { say('Use at least 8 characters.', true); return; } say('Creating your account…'); const { data, error } = await ctx.sb.auth.signUp({ email: email.value.trim(), password: pass.value, options: { emailRedirectTo: location.origin + '/os/' } }); if (error) say(error.message, true); else if (!data.session) say('Check your email to confirm your address, then come back and sign in.'); };
  const link = async () => { if (!need(false)) return; say('Sending…'); const { error } = await ctx.sb.auth.signInWithOtp({ email: email.value.trim(), options: { emailRedirectTo: location.origin + '/os/' } }); say(error ? error.message : 'Check your email for a sign-in link. Open it in this browser.', !!error); };
  const reset = async () => { if (!need(false)) return; const { error } = await ctx.sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.origin + '/reset-password.html' }); say(error ? error.message : 'If that email has an account, a reset link is on its way.', !!error); };
  root.replaceChildren(buildSky(), h('div', { class: 'auth' }, h('form', { class: 'card stack', onsubmit: signIn },
    h('div', {}, h('div', { class: 'eyebrow' }, 'by FTHR'), h('h1', { style: 'font-size:34px' }, 'Becoming Her OS')), h('p', { class: 'muted' }, 'Your life operating system. Sign in with the same account you use for Subliminally.'),
    field('Email', email), field('Password', pass), h('button', { class: 'btn', type: 'submit' }, 'Sign in'),
    h('div', { class: 'row' }, h('button', { class: 'link', type: 'button', onclick: signUp }, 'Create an account'), h('button', { class: 'link', type: 'button', onclick: link }, 'Email me a sign-in link'), h('button', { class: 'link', type: 'button', onclick: reset }, 'Forgot password')), msg)));
  applyTheme();
}

/* --------------------------------------------------------------- shell */
let mainEl, navEls = [], bottomEl, searchBox;
const routeOf = () => { const [name, sub] = location.hash.replace(/^#\/?/, '').split('/'); return { name: ROUTES[name] ? name : 'today', sub }; };

function buildShell(root) {
  const link = (k, cls) => { const r = ROUTES[k]; const a = h('a', { href: '#/' + k, class: cls, 'data-route': k }, icon(r.icon), h('span', {}, r.label), k === 'inbox' ? h('span', { class: 'pill', id: 'inboxN', style: 'display:none;margin-left:auto' }) : null); return a; };
  const side = h('nav', { class: 'side', 'aria-label': 'Main' }, h('div', { class: 'brand' }, 'Becoming Her OS', h('small', {}, 'by FTHR')), Object.keys(ROUTES).map((k) => link(k, 'nav-a')), h('div', { class: 'spacer' }),
    h('button', { class: 'nav-a', onclick: () => { const min = document.body.dataset.nav !== 'min'; document.body.dataset.nav = min ? 'min' : ''; localStorage.setItem('bhos.nav', min ? 'min' : ''); }, 'aria-label': 'Collapse sidebar' }, icon('menu'), h('span', {}, 'Collapse')));
  const more = h('button', { 'aria-label': 'More', onclick: () => { const body = h('div', { class: 'stack' }, Object.keys(ROUTES).filter((k) => !BOTTOM.includes(k)).map((k) => h('a', { class: 'nav-a', href: '#/' + k, onclick: () => s.close() }, icon(ROUTES[k].icon), h('span', {}, ROUTES[k].label)))); const s = openSheet('More', body); } }, icon('more'), h('span', {}, 'More'));
  bottomEl = h('nav', { class: 'bottom', 'aria-label': 'Primary' }, BOTTOM.map((k) => h('a', { href: '#/' + k, 'data-route': k }, icon(ROUTES[k].icon), h('span', {}, ROUTES[k].label))), more);
  const results = h('div', { class: 'results', hidden: true, role: 'listbox' });
  const input = h('input', { type: 'search', 'aria-label': 'Search everything', placeholder: 'Search tasks, events, goals, money…  ( / )', autocomplete: 'off' });
  const runSearch = () => { const q = input.value.trim().toLowerCase(); results.replaceChildren(); if (q.length < 2) { results.hidden = true; return; } const hits = searchAll(q).slice(0, 14); results.hidden = false;
    results.append(...(hits.length ? hits.map((x) => h('a', { href: x.href || '#', role: 'option', onclick: (e) => { if (x.go) { e.preventDefault(); x.go(); } results.hidden = true; input.value = ''; } }, x.title, h('small', {}, x.kind))) : [h('div', { class: 'empty' }, 'No matches. Journal entries are private and never searched.')])); };
  input.addEventListener('input', runSearch); input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = results.querySelector('a'); if (a) a.click(); } if (e.key === 'Escape') { input.value = ''; runSearch(); input.blur(); } });
  document.addEventListener('click', (e) => { if (!results.contains(e.target) && e.target !== input) results.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.querySelector('.scrim')) { e.preventDefault(); input.focus(); } });
  const top = h('div', { class: 'top' }, h('div', { class: 'search' }, icon('search'), input, results), h('button', { class: 'iconbtn', id: 'skyToggle', onclick: () => { const now = document.body.dataset.sky === 'day' ? 'night' : 'day'; localStorage.setItem(SKY_KEY, JSON.stringify({ mode: now, until: nextBoundary() })); applyTheme(); } }, icon('moon')));
  mainEl = h('main', { id: 'main', tabindex: '-1' });
  const fab = h('button', { class: 'fab', 'aria-label': 'Quick add', onclick: () => openCapture('task') }, icon('plus'));
  const banner = LOCAL ? h('div', { class: 'banner', role: 'alert' }, 'LOCAL TEST MODE. Data is stored only in this browser and nothing is synced. This is not your real account.') : null;
  root.replaceChildren(buildSky(), h('a', { href: '#main', class: 'sr' }, 'Skip to content'), h('div', { id: 'app' }, side, h('div', {}, h('div', { style: 'padding:22px 28px 0;max-width:1180px;margin:0 auto' }, banner, top), mainEl)), bottomEl, fab);
  navEls = [...root.querySelectorAll('[data-route]')];
}

function searchAll(q) {
  const has = (...s) => s.some((x) => x && String(x).toLowerCase().includes(q)); const out = [];
  app.get('tasks').forEach((t) => has(t.title, t.notes) && out.push({ kind: 'task', title: t.title, go: () => openTaskSheet(t) }));
  app.get('events').forEach((e) => has(e.title, e.notes, e.location) && out.push({ kind: 'event', title: e.title, go: () => openEventSheet(e) }));
  app.get('goals').forEach((g) => has(g.title) && out.push({ kind: 'goal', title: g.title, href: '#/plan' }));
  app.get('tactics').forEach((g) => has(g.title) && !g.archived_at && out.push({ kind: 'weekly action', title: g.title, href: '#/plan' }));
  app.get('milestones').forEach((m) => has(m.title) && out.push({ kind: 'milestone', title: m.title, href: '#/plan' }));
  app.get('captures').forEach((c) => has(c.body) && out.push({ kind: c.kind, title: c.body, href: '#/inbox' }));
  app.get('transactions').forEach((t) => has(t.description, t.category) && out.push({ kind: 'transaction', title: t.description, href: '#/money/accounts' }));
  app.get('recurring').forEach((r) => has(r.name) && out.push({ kind: r.kind, title: r.name, href: '#/money/bills' }));
  app.get('deals').forEach((d) => has(d.title, d.counterparty) && out.push({ kind: 'deal', title: d.title, href: '#/money/revenue' }));
  app.get('wishlist').forEach((w) => has(w.item) && out.push({ kind: 'wishlist', title: w.item, href: '#/money/wishlist' }));
  app.get('workouts').forEach((w) => has(w.title) && out.push({ kind: 'workout', title: w.title, href: '#/wellness' }));
  app.get('routineItems').forEach((r) => has(r.title) && out.push({ kind: 'routine', title: r.title, href: '#/routine' }));
  return out;                                           // the journal is deliberately not searched
}

function render() {
  const { name, sub } = routeOf(); const y = window.scrollY;
  if (name === 'money') Money.setTab(sub || 'overview');
  let el; try { el = ROUTES[name].view.render(ctx); } catch (e) { console.error(e); el = h('div', { class: 'card' }, h('h2', {}, 'Something went wrong drawing this page'), h('p', { class: 'muted' }, e.message), h('p', { class: 'small' }, 'Your data is safe. Try another page or reload.')); }
  mainEl.replaceChildren(el);
  navEls.forEach((a) => { if (a.dataset.route === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const n = app.get('captures').filter((c) => c.status === 'inbox').length; const b = $('#inboxN'); if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
  document.title = `${ROUTES[name].label} · Becoming Her OS`; window.scrollTo(0, y); applyTheme();
}
app.render = render;
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); mainEl.focus({ preventScroll: true }); });

/* ---------------------------------------------------------------- boot */
async function start(root) {
  root.replaceChildren(buildSky(), h('div', { class: 'auth' }, h('p', { class: 'muted', role: 'status' }, 'Opening…'))); applyTheme();
  try {
    await app.init(app.store);
    if (!app.get('settings').length) {                                   // first time: lay down the starting plan, once
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; const payload = await app.api('seed', { tz }); await app.store.seed(payload); await app.init(app.store);
    }
  } catch (e) { console.error(e); root.replaceChildren(buildSky(), h('div', { class: 'auth' }, h('div', { class: 'card stack' }, h('h2', {}, 'Could not open your data'), h('p', {}, e.message),
    h('p', { class: 'small muted' }, 'If this is your first time, the database migration for Becoming Her OS may not have been run yet (supabase/migrations/20261101_becoming_her_os.sql).'), h('button', { class: 'btn', onclick: () => location.reload() }, 'Try again')))); return; }
  document.body.dataset.nav = localStorage.getItem('bhos.nav') || '';
  buildShell(root); render();
  let last = Date.now();
  document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && Date.now() - last > 60000 && !document.querySelector('.scrim')) { last = Date.now(); try { app.state = await app.store.loadAll(); render(); } catch { /* offline: keep what we have */ } } });
  setInterval(applyTheme, 60000);
  window.__ready = true;
}

async function main() {
  const root = $('#root'); applyTheme();
  if (params.get('now') && LOCAL) app.nowOverride = params.get('now');
  if (LOCAL) { app.store = createLocalStore(); window.__bhos = app; await start(root); return; }   // exposed for tests, local mode only
  try { await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'); ctx.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } }); }
  catch (e) { root.replaceChildren(buildSky(), h('div', { class: 'auth' }, h('div', { class: 'card stack' }, h('h2', {}, 'Could not connect'), h('p', {}, e.message), h('button', { class: 'btn', onclick: () => location.reload() }, 'Try again')))); return; }
  let started = false;
  const go = async (session) => { if (session && !started) { started = true; app.user = session.user; app.store = createSupabaseStore(ctx.sb); await start(root); } else if (!session && started) location.reload(); else if (!session) authScreen(root); };
  ctx.sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'INITIAL_SESSION') setTimeout(() => go(session), 0); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/os/sw.js', { scope: '/os/' }).catch(() => { /* the app works without it */ });
}
main();
