/* dates.js — calendar dates and timezones, with no libraries.
   A "date" in this app is always a 'YYYY-MM-DD' string in the person's own timezone.
   An instant (a calendar event) is an ISO string; it is only turned into a local date
   or time of day through tz-aware helpers here, so changing timezone while travelling
   moves what is *displayed* without rewriting what happened. */

export const pad = (n) => String(n).padStart(2, '0');

const toUTC = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fromUTC = (dt) => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;

export const addDays = (ymd, n) => fromUTC(new Date(toUTC(ymd).getTime() + n * 864e5));
export const diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 864e5); // b minus a
export const dow = (ymd) => toUTC(ymd).getUTCDay();                           // 0 = Sunday
export const weekStart = (ymd) => addDays(ymd, -((dow(ymd) + 6) % 7));        // Monday
export const monthStart = (ymd) => `${ymd.slice(0, 7)}-01`;
export const daysInMonth = (ymd) => { const [y, m] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

/* Add months, keeping the day of month where the month is long enough and
   clamping otherwise (Jan 31 + 1 month = Feb 28). `anchorDay` lets a monthly bill
   that falls on the 31st come back to the 31st after a short month. */
export function addMonths(ymd, n, anchorDay) {
  const [y, m, d] = ymd.split('-').map(Number);
  const day = anchorDay || d;
  const idx = (y * 12 + (m - 1)) + n;
  const ny = Math.floor(idx / 12), nm = (idx % 12) + 1;
  const dim = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${pad(nm)}-${pad(Math.min(day, dim))}`;
}

const dtfCache = new Map();
function dtf(tz) {
  if (!dtfCache.has(tz)) {
    dtfCache.set(tz, new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }));
  }
  return dtfCache.get(tz);
}

/* Wall-clock parts of an instant in a zone. */
export function partsIn(date, tz) {
  const o = {};
  for (const p of dtf(tz).formatToParts(date instanceof Date ? date : new Date(date))) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, hh: +o.hour, mm: +o.minute, ss: +o.second };
}

export function todayIn(tz, now = new Date()) {
  const p = partsIn(now, tz);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

/* 'YYYY-MM-DD' and minutes since local midnight, for an instant in a zone. */
export function localDateOf(iso, tz) { const p = partsIn(iso, tz); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; }
export function localMinutesOf(iso, tz) { const p = partsIn(iso, tz); return p.hh * 60 + p.mm; }

/* Minutes the zone is ahead of UTC at that instant (negative for the Americas). */
export function tzOffsetMinutes(tz, date) {
  const p = partsIn(date, tz);
  const asUTC = Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm, p.ss);
  return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

/* A local wall-clock time in a zone -> the real instant (ISO). Handles DST by
   re-checking the offset at the answer. */
export function zonedToUtc(ymd, hm, tz) {
  const [y, mo, d] = ymd.split('-').map(Number);
  const [h, mi] = hm.split(':').map(Number);
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  let t = naive - tzOffsetMinutes(tz, new Date(naive)) * 60000;
  t = naive - tzOffsetMinutes(tz, new Date(t)) * 60000;
  return new Date(t).toISOString();
}

export const hmToMinutes = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
export const minutesToHm = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const monthName = (ymd, short) => { const n = MONTHS[+ymd.slice(5, 7) - 1]; return short ? n.slice(0, 3) : n; };
export const dayName = (ymd, short) => { const n = DAYS[dow(ymd)]; return short ? n.slice(0, 3) : n; };
export const fmtDate = (ymd) => `${dayName(ymd, true)}, ${monthName(ymd, true)} ${+ymd.slice(8, 10)}`;
export const fmtDateLong = (ymd) => `${dayName(ymd)}, ${monthName(ymd)} ${+ymd.slice(8, 10)}, ${ymd.slice(0, 4)}`;
export function fmtTime(iso, tz) {
  const p = partsIn(iso, tz);
  const h = p.hh % 12 || 12;
  return `${h}:${pad(p.mm)} ${p.hh < 12 ? 'AM' : 'PM'}`;
}
export function fmtMinutes(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
}

export function greeting(tz, now = new Date()) {
  const h = partsIn(now, tz).hh;
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night';
}

/* The days of a week (Mon..Sun) as ymd strings. */
export const weekDays = (ymd) => { const s = weekStart(ymd); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };
export const isValidYmd = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && fromUTC(toUTC(s)) === s;
