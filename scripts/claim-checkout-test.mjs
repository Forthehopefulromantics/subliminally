#!/usr/bin/env node
/* claim-checkout-test.mjs — linking a paid guest checkout to an account.
   Stripe and Supabase are stubbed; nothing here talks to either. */
process.env.STRIPE_SECRET_KEY = 'sk_test_stub';
process.env.SUPABASE_URL = 'https://stub.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service_stub';

let fails = 0;
let subscriberWrites = [];
let existingRows = [];
let sessionEmail = 'kyla@example.com';
let claimTokenHash = null;
function check(label, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  → ${JSON.stringify(got)}${ok ? '' : `  (wanted ${JSON.stringify(want)})`}`);
}

globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.includes('/auth/v1/user')) {
    const token = (opts.headers.Authorization || '').replace('Bearer ', '');
    if (token !== 'good-token') return { ok: false, json: async () => ({}) };
    return { ok: true, json: async () => ({ id: 'user-abc', email: 'kyla@example.com' }) };
  }
  if (u.includes('/v1/checkout/sessions/')) {
    return { ok: true, json: async () => ({
      id: 'cs_test_123', mode: 'subscription', status: 'complete', payment_status: 'paid',
      customer: 'cus_123', customer_details: { email: sessionEmail },
      metadata: { guest_checkout: 'true', tier: 'ritual', period: 'monthly', ...(claimTokenHash ? { claim_token_hash: claimTokenHash } : {}) },
      subscription: {
        id: 'sub_123', customer: 'cus_123', status: 'active', current_period_end: 1800000000,
        items: { data: [{ price: { id: 'price_monthly', unit_amount: 1499 } }] }
      }
    }) };
  }
  if (u.includes('/v1/subscriptions/sub_123')) {
    return { ok: true, json: async () => ({ id: 'sub_123' }) };
  }
  if (u.includes('/rest/v1/subscribers?stripe_customer_id=')) {
    return { ok: true, json: async () => existingRows };
  }
  if (u.endsWith('/rest/v1/subscribers')) {
    subscriberWrites.push(JSON.parse(opts.body));
    return { ok: true, json: async () => [] };
  }
  throw new Error('unexpected call: ' + u);
};

const { default: handler } = await import(new URL('../api/create-checkout-session.js', import.meta.url).href);
function mockRes() {
  const r = { code: null, body: null, headers: {} };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.send = (b) => { r.body = b; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.end = () => r;
  return r;
}
const call = async (body, token = 'good-token') => {
  const res = mockRes();
  await handler({ method: 'POST', headers: { authorization: token ? 'Bearer ' + token : '' }, body: { action: 'claim', ...body } }, res);
  return res;
};

let res = await call({ sessionId: 'cs_test_123' });
check('paid guest checkout claims', { code: res.code, tier: res.body.tier }, { code: 200, tier: 'ritual' });
check('subscriber row is written for the signed-in account', subscriberWrites.at(-1).user_id, 'user-abc');
check('stripe customer is linked', subscriberWrites.at(-1).stripe_customer_id, 'cus_123');

sessionEmail = 'apple-pay@example.com';
res = await call({ sessionId: 'cs_test_123' });
check('legacy Apple Pay email mismatch still claims', res.code, 200);

claimTokenHash = 'e4f0871595416e610a82fb00ba2b93e4a527432fa54d3ed228477c88ee92490c';
res = await call({ sessionId: 'cs_test_123', claimToken: 'wrong-token' });
check('wrong claim token cannot claim', res.code, 403);
res = await call({ sessionId: 'cs_test_123', claimToken: 'test-claim-token' });
check('Apple Pay email mismatch claims with token', res.code, 200);
claimTokenHash = null;

sessionEmail = 'kyla@example.com';
existingRows = [{ user_id: 'another-user' }];
res = await call({ sessionId: 'cs_test_123' });
check('already linked subscription cannot be stolen', res.code, 403);

res = await call({ sessionId: 'cs_test_123' }, null);
check('signed-out claim is refused', res.code, 401);
res = await call({ sessionId: 'not-a-session' });
check('junk session id is refused', res.code, 400);

console.log(fails ? `\n${fails} FAILED\n` : '\nall passed\n');
process.exit(fails ? 1 : 0);
