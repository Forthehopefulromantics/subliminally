// Allowances for paid narration (supabase/migrations/20261231_ai_usage.sql).
//
// Until that migration has been run the database has no such function, and
// narration carries on unmetered as before. Any other failure refuses the
// request: a limit that cannot be checked is not spent past.

import { serviceHeaders } from './supabase-auth.js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const usdPer1k = () => Number(process.env.ELEVENLABS_USD_PER_1K) || 0.04;
export const costOf = (characters) => Math.round(characters * usdPer1k() / 10) / 100;

async function rpc(name, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST', headers: serviceHeaders(), body: JSON.stringify(args),
  }).catch(() => null);
  if (res && res.ok) return { data: await res.json() };
  if (res && res.status === 404) return { missing: true };
  console.error('ai usage rpc failed', name, res ? res.status : 'no response');
  return { failed: true };
}

export async function usageSummary(userId) {
  const r = await rpc('ai_usage_summary', { p_user: userId });
  return r.data || null;
}

/* Returns { id } to settle later, { id: null } when metering is not installed,
   or { error, usage } when the request may not go ahead. */
export async function reserveUsage({ userId, kind, key, lines, characters, modelId }) {
  const r = await rpc('reserve_ai_usage', {
    p_user: userId, p_kind: kind, p_key: key, p_lines: lines, p_characters: characters,
    p_model: modelId, p_cost: costOf(characters),
  });
  if (r.missing) return { id: null };
  if (r.failed) return { error: 'allowance_unavailable' };
  return r.data;
}

/* Keeps what was actually generated and releases the rest of the reservation. */
export async function settleUsage(id, characters, failed) {
  if (!id) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/ai_usage?id=eq.${id}`, {
    method: 'PATCH',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({ characters, status: failed ? 'failed' : 'done', actual_cost_usd: costOf(characters) }),
  }).catch(() => null);
  if (!res || !res.ok) console.error('could not settle ai usage', res ? res.status : 'no response');
}
