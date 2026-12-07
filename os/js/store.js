/* store.js — persistence.
   One interface, two backends:
     supabase  the real thing. Rows live in Postgres, secured to their owner by RLS.
     local     browser-only, for development and tests (?local=1 on localhost). It is
               never offered on the live site, and the app shows a banner while it is on.
   Rows are keyed by short names (tasks, events, ...) that map to os_* tables. */

export const TABLES = {
  settings: 'os_settings', cycles: 'os_cycles', goals: 'os_goals', tactics: 'os_tactics', tacticLogs: 'os_tactic_logs',
  milestones: 'os_milestones', tasks: 'os_tasks', events: 'os_events', dayLogs: 'os_day_logs',
  routineItems: 'os_routine_items', routineChecks: 'os_routine_checks', workoutTemplates: 'os_workout_templates',
  workouts: 'os_workouts', wellness: 'os_wellness_logs', careItems: 'os_care_items', accounts: 'os_fin_accounts',
  transactions: 'os_transactions', recurring: 'os_recurring', deals: 'os_deals', wishlist: 'os_wishlist',
  captures: 'os_captures', journal: 'os_journal',
};
const KEYS = Object.keys(TABLES);
const SERVER_COLS = ['created_at', 'updated_at', 'user_id'];
export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));

const strip = (row) => { const o = { ...row }; SERVER_COLS.forEach((c) => delete o[c]); return o; };

export function createSupabaseStore(sb) {
  return {
    kind: 'supabase',
    async loadAll() {
      const out = {};
      await Promise.all(KEYS.map(async (k) => {
        const rows = []; const size = 1000;
        for (let from = 0; ; from += size) {
          const { data, error } = await sb.from(TABLES[k]).select('*').order('created_at', { ascending: true }).range(from, from + size - 1);
          if (error) throw new Error(`${TABLES[k]}: ${error.message}`);
          rows.push(...data);
          if (data.length < size) break;
        }
        out[k] = rows;
      }));
      return out;
    },
    async save(key, row) {
      const payload = strip(row); if (!payload.id) payload.id = uuid();
      const { data, error } = await sb.from(TABLES[key]).upsert(payload, { onConflict: 'id' }).select().single();
      if (error) throw new Error(error.message);
      return data;
    },
    async saveMany(key, rows) {
      if (!rows.length) return [];
      const out = [];
      for (let i = 0; i < rows.length; i += 500) {
        const chunk = rows.slice(i, i + 500).map((r) => { const p = strip(r); if (!p.id) p.id = uuid(); return p; });
        const { data, error } = await sb.from(TABLES[key]).upsert(chunk, { onConflict: 'id' }).select();
        if (error) throw new Error(error.message);
        out.push(...data);
      }
      return out;
    },
    async remove(key, id) {
      const { error } = await sb.from(TABLES[key]).delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    async seed(payload) {
      const { error } = await sb.rpc('os_seed', { payload });
      if (error) throw new Error(error.message);
    },
    async eraseAll() {
      const { error } = await sb.rpc('os_erase_my_data');
      if (error) throw new Error(error.message);
    },
  };
}

export function createLocalStore(prefix = 'bhos.local.') {
  const read = (k) => { try { return JSON.parse(localStorage.getItem(prefix + k) || '[]'); } catch { return []; } };
  const write = (k, rows) => localStorage.setItem(prefix + k, JSON.stringify(rows));
  return {
    kind: 'local',
    async loadAll() { const o = {}; KEYS.forEach((k) => { o[k] = read(k); }); return o; },
    async save(key, row) {
      const rows = read(key); const now = new Date().toISOString();
      const r = { ...row, id: row.id || uuid(), updated_at: now }; if (!r.created_at) r.created_at = now;
      const i = rows.findIndex((x) => x.id === r.id);
      if (i >= 0) rows[i] = r; else rows.push(r);
      write(key, rows); return r;
    },
    async saveMany(key, list) { const out = []; for (const r of list) out.push(await this.save(key, r)); return out; },
    async remove(key, id) { write(key, read(key).filter((r) => r.id !== id)); },
    async seed(payload) {
      for (const k of KEYS) { const rows = payload[TABLES[k]]; if (rows) await this.saveMany(k, rows); }
    },
    async eraseAll() { KEYS.forEach((k) => localStorage.removeItem(prefix + k)); },
  };
}
