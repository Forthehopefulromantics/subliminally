/* calendar.js — scheduling rules. Pure functions.
   Conflicts, free time and weekly capacity, all evaluated in the viewer's current
   timezone so the answer follows her when she travels. */
import { addDays, hmToMinutes, localDateOf, localMinutesOf, weekDays, zonedToUtc } from './dates.js';

const live = (e) => e.status !== 'skipped';
export const durationMin = (e) => Math.max(0, Math.round((new Date(e.end_at) - new Date(e.start_at)) / 60000));

export function overlaps(a, b) {
  return new Date(a.start_at) < new Date(b.end_at) && new Date(b.start_at) < new Date(a.end_at);
}

/* All-day items (deadlines) do not occupy time, so they never conflict. */
export function findConflicts(events) {
  const list = events.filter((e) => live(e) && !e.all_day).sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
  const out = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (new Date(list[j].start_at) >= new Date(list[i].end_at)) break;
      if (overlaps(list[i], list[j])) out.push([list[i], list[j]]);
    }
  }
  return out;
}

export function conflictsWith(candidate, events) {
  return events.filter((e) => e.id !== candidate.id && live(e) && !e.all_day && overlaps(candidate, e));
}

/* Gaps of at least `minMinutes` between dayStart and dayEnd on one local date. */
export function freeBlocks(events, ymd, tz, { dayStart = '08:00', dayEnd = '21:00', minMinutes = 30 } = {}) {
  const lo = hmToMinutes(dayStart), hi = hmToMinutes(dayEnd);
  const busy = events.filter((e) => live(e) && !e.all_day && (localDateOf(e.start_at, tz) === ymd || localDateOf(e.end_at, tz) === ymd))
    .map((e) => {
      const s = localDateOf(e.start_at, tz) === ymd ? localMinutesOf(e.start_at, tz) : 0;
      const en = localDateOf(e.end_at, tz) === ymd ? localMinutesOf(e.end_at, tz) : 1440;
      return [Math.max(lo, s), Math.min(hi, en)];
    }).filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0]);
  const out = []; let cur = lo;
  for (const [s, e] of busy) { if (s - cur >= minMinutes) out.push({ start: cur, end: s }); cur = Math.max(cur, e); }
  if (hi - cur >= minMinutes) out.push({ start: cur, end: hi });
  return out;
}

/* Hours planned per area in a week, against her capacity. Only work blocks count
   toward capacity; appointments, therapy and routines do not. */
export const CAPACITY_AREAS = ['solar', 'brand', 'fthr'];
export function weeklyLoad(events, anyDateInWeek, tz, capacity) {
  const days = new Set(weekDays(anyDateInWeek));
  const hours = { solar: 0, brand: 0, fthr: 0 };
  for (const e of events) {
    if (!live(e) || e.all_day || e.kind !== 'block') continue;
    if (!days.has(localDateOf(e.start_at, tz))) continue;
    const area = e.area === 'product' ? 'fthr' : e.area;
    if (area in hours) hours[area] += durationMin(e) / 60;
  }
  const rows = CAPACITY_AREAS.map((a) => ({ area: a, planned: Math.round(hours[a] * 100) / 100, capacity: Number((capacity || {})[a] || 0) }));
  rows.forEach((r) => { r.over = r.planned > r.capacity; });
  const planned = rows.reduce((s, r) => s + r.planned, 0), cap = rows.reduce((s, r) => s + r.capacity, 0);
  return { rows, planned, capacity: cap, over: rows.some((r) => r.over) };
}

/* Where a block of `minutes` fits on a day: first free gap that is long enough. */
export function suggestSlot(events, ymd, tz, minutes, opts) {
  const gap = freeBlocks(events, ymd, tz, { ...opts, minMinutes: minutes })[0];
  return gap ? { start_at: zonedToUtc(ymd, `${String(Math.floor(gap.start / 60)).padStart(2, '0')}:${String(gap.start % 60).padStart(2, '0')}`, tz), minutes } : null;
}

export { addDays };
