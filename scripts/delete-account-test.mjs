/* api/delete-account.js still deletes everything when the new Evidence Bank /
   Mandala objects do not exist yet (migration not applied), and when they do,
   it clears them first.  Run:  npm run test:delete-account */
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'https://x.supabase.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service';
const { default: handler } = await import('../api/delete-account.js');

async function run({ missing }) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), method = init.method || 'GET';
    calls.push(method + ' ' + u);
    if (u.endsWith('/auth/v1/user')) return new Response(JSON.stringify({ id: 'user-1' }), { status: 200 });
    if (u.includes('/storage/v1/object/list/')) return new Response(missing && u.includes('evidence-photos') ? '{"error":"Bucket not found"}' : '[{"name":"a.png"}]', { status: missing && u.includes('evidence-photos') ? 404 : 200 });
    if (u.includes('/storage/v1/object/') && method === 'DELETE') return new Response('{}', { status: 200 });
    if (u.includes('/rest/v1/profiles?id=eq.user-1&select=cloned_voice_id')) return new Response('[]', { status: 200 });
    if (u.includes('/rest/v1/') && method === 'DELETE') {
      const gone = missing && /evidence_entries|mandala_/.test(u);
      return gone ? new Response('{"code":"PGRST205"}', { status: 404 }) : new Response(null, { status: 204 });
    }
    if (u.includes('/auth/v1/admin/users/user-1') && method === 'DELETE') return new Response('{}', { status: 200 });
    return new Response('{}', { status: 200 });
  };
  let status, body;
  await handler({ method: 'POST', headers: { authorization: 'Bearer tok', origin: 'https://subliminallybyfthr.com' }, body: {} },
    { setHeader() {}, getHeader() {}, status(c) { status = c; return this; }, json(b) { body = b; return this; }, end() { return this; }, send(b) { body = b; return this; } });
  return { status, body, calls };
}

{ const r = await run({ missing: false });
  assert.equal(r.status, 200); assert.deepEqual(r.body, { deleted: true });
  for (const t of ['evidence_entries', 'mandala_nodes', 'mandala_plans']) assert.ok(r.calls.some(c => c === `DELETE https://x.supabase.test/rest/v1/${t}?user_id=eq.user-1`), t + ' cleared');
  assert.ok(r.calls.some(c => c.includes('/storage/v1/object/list/evidence-photos')), 'photos bucket emptied');
  assert.ok(r.calls.findIndex(c => c.includes('evidence_entries')) < r.calls.findIndex(c => c.includes('/auth/v1/admin/users/')), 'data is cleared before the account');
  assert.ok(r.calls.some(c => c.includes('/rest/v1/profiles?id=eq.user-1')), 'existing tables still cleared'); }
{ const r = await run({ missing: true });
  assert.equal(r.status, 200, 'with the migration not applied, deletion still completes'); assert.deepEqual(r.body, { deleted: true });
  assert.ok(r.calls.some(c => c.includes('/auth/v1/admin/users/user-1')), 'the account itself is still deleted'); }
console.log('delete-account: all checks passed');
