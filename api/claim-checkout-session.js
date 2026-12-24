// /api/claim-checkout-session.js
// Links a paid guest Stripe Checkout Session to the Subliminally account the
// customer logs into or creates after payment.
//
// The browser only supplies the Checkout Session id it returned with. This
// function verifies everything that matters server-side: the caller is signed
// in, Stripe says the session is complete and paid (or no payment was due),
// the Stripe checkout email matches the signed-in account email, and the
// subscription is active/trialing on a recognised Ritual price. Only then is
// the subscribers row written.

export const config = { api: { bodyParser: true } };

import { applyCors } from '../lib/cors.js';
import { bearerToken, serviceHeaders, whoIsCalling } from '../lib/supabase-auth.js';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const SUPABASE_URL = process.env.SUPABASE_URL;

const AMOUNT_TO_PLAN = {
  1499: { tier: 'ritual', period: 'monthly' },
  9999: { tier: 'ritual', period: 'annual' },
};

async function stripe(path, options) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    ...(options || {}),
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      ...((options && options.body) ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Stripe ${path} failed (${res.status}): ${JSON.stringify(json.error || json)}`);
  return json;
}

async function supabase(path, options) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...(options || {}),
    headers: serviceHeaders((options && options.headers) || {}),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase ${options.method || 'request'} to ${path} failed (${res.status}): ${text}`);
  }
  return res;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).send('Method not allowed');
    return;
  }
  if (!STRIPE_SECRET_KEY || !SUPABASE_URL) {
    res.status(500).json({ error: 'Checkout linking is not configured yet.' });
    return;
  }

  const user = await whoIsCalling(bearerToken(req));
  if (!user) {
    res.status(401).json({ error: 'Log in or create your free account first.' });
    return;
  }

  const { sessionId } = req.body || {};
  if (typeof sessionId !== 'string' || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    res.status(400).json({ error: 'Missing checkout session.' });
    return;
  }

  try {
    const session = await stripe(
      `checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`
    );
    const subscription = session.subscription && typeof session.subscription === 'object'
      ? session.subscription
      : null;
    const checkoutEmail = String(
      (session.customer_details && session.customer_details.email) || session.customer_email || ''
    ).trim().toLowerCase();
    const accountEmail = String(user.email || '').trim().toLowerCase();

    if (session.mode !== 'subscription' || session.status !== 'complete' || !subscription) {
      res.status(409).json({ error: 'That checkout is not complete yet. Wait a moment and refresh.' });
      return;
    }
    if (!['paid', 'no_payment_required'].includes(session.payment_status)) {
      res.status(409).json({ error: 'Stripe has not confirmed that payment yet. Wait a moment and refresh.' });
      return;
    }
    if (!checkoutEmail || checkoutEmail !== accountEmail) {
      res.status(403).json({
        error: 'Use the same email for Subliminally that you used at Stripe checkout, then log in again to link Ritual.'
      });
      return;
    }
    if (!['active', 'trialing'].includes(subscription.status)) {
      res.status(409).json({ error: 'That subscription is not active. Email hello@subliminallybyfthr.com and we will sort it out.' });
      return;
    }

    const price = subscription.items && subscription.items.data && subscription.items.data[0]
      ? subscription.items.data[0].price
      : null;
    const plan = price ? AMOUNT_TO_PLAN[price.unit_amount] : null;
    if (!plan) {
      res.status(409).json({ error: 'We could not recognise that plan. Email hello@subliminallybyfthr.com and we will sort it out.' });
      return;
    }
    const metadata = session.metadata || {};
    if ((metadata.tier && metadata.tier !== plan.tier) ||
        (metadata.period && metadata.period !== plan.period)) {
      res.status(409).json({ error: 'That checkout does not match the plan paid for. Email hello@subliminallybyfthr.com and we will sort it out.' });
      return;
    }
    if (metadata.supabase_user_id && metadata.supabase_user_id !== user.id) {
      res.status(403).json({ error: 'That checkout belongs to a different Subliminally account.' });
      return;
    }

    const customerId = typeof session.customer === 'string' ? session.customer : subscription.customer;
    const existingRes = await supabase(
      `subscribers?stripe_customer_id=eq.${encodeURIComponent(customerId)}&select=user_id`,
      { method: 'GET' }
    );
    const existing = await existingRes.json();
    if (Array.isArray(existing) && existing[0] && existing[0].user_id !== user.id) {
      res.status(403).json({ error: 'That subscription is already linked to a different Subliminally account.' });
      return;
    }

    await supabase('subscribers', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        user_id: user.id,
        stripe_customer_id: customerId,
        tier: plan.tier,
        status: subscription.status,
        current_period_end: subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000).toISOString()
          : null,
        downloads_used: 0,
      }),
    });

    // Best effort traceability in Stripe. The subscribers row above is the
    // access grant; a metadata failure must not undo a successful claim.
    try {
      await stripe(`subscriptions/${encodeURIComponent(subscription.id)}`, {
        method: 'POST',
        body: new URLSearchParams({
          'metadata[supabase_user_id]': user.id,
          'metadata[guest_checkout]': '',
        }).toString(),
      });
    } catch (e) {
      console.warn('Could not update subscription metadata after claim:', e.message || e);
    }

    res.status(200).json({ ok: true, tier: plan.tier, period: plan.period, status: subscription.status });
  } catch (err) {
    console.error('claim-checkout-session error:', err);
    res.status(500).json({
      error: 'Your payment is safe, but we could not link it just now. Refresh in a minute or email hello@subliminallybyfthr.com.'
    });
  }
}
