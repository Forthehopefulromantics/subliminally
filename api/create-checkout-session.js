// /api/create-checkout-session.js
// Vercel serverless function — no npm packages needed, uses built-in fetch.
//
// Why this exists: a Stripe Payment Link cannot be told where to send somebody
// afterwards from the URL. Whatever its confirmation page is set to in the
// dashboard is what every customer gets, so paying left people sitting on a
// Stripe receipt page with no way back into the app. A Checkout Session can
// carry a success_url, so the web checkout goes through one of these instead
// and lands back on Subliminally the moment the payment completes.
//
// Nothing about the plan price is duplicated here. The browser sends the
// Payment Link from the PLANS catalog in js/billing.js — still the one table —
// and this function looks that link up in Stripe and copies what it sells:
// the price, the quantity, the free trial and tax. Promotion codes are the
// one deliberate exception: monthly checkout always allows them, so codes
// shared in specific ads or privately can be entered, and annual checkout
// never does, so a monthly offer cannot discount the yearly plan. A link
// that is not one of ours simply isn't found.
//
// Signed-in visitors keep the direct downstream flow: client_reference_id
// carries their Supabase user id and the webhook writes their subscribers
// row. Signed-out visitors go to Stripe first; after payment they return
// with the Checkout Session id, log in or create a free account with the
// a free account with any email, and this endpoint's claim action verifies
// the paid session and one-time claim token before linking the subscription.
//
// Required environment variables (Vercel -> Project -> Settings -> Environment Variables):
//   STRIPE_SECRET_KEY         - Stripe Dashboard -> Developers -> API keys -> Secret key
//   SUPABASE_URL              - same Project URL used on the site
//   SUPABASE_SERVICE_ROLE_KEY - Supabase -> Settings -> API -> service_role key
//   SITE_URL                  - optional; where checkout returns to.
//                               Defaults to the live site.

export const config = { api: { bodyParser: true } };

import { applyCors } from '../lib/cors.js';
import { bearerToken, serviceHeaders, whoIsCalling } from '../lib/supabase-auth.js';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SITE_URL = (process.env.SITE_URL || 'https://www.subliminallybyfthr.com').replace(/\/+$/, '');

async function claimTokenPair() {
  const crypto = await import('crypto');
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
}
async function claimTokenMatches(token, expectedHash) {
  if (!token || !expectedHash) return false;
  const crypto = await import('crypto');
  const actual = Buffer.from(crypto.createHash('sha256').update(String(token)).digest('hex'));
  const expected = Buffer.from(String(expectedHash));
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

/* Where a finished checkout lands. `?checkout=success` is what the browser
   watches for — see handleCheckoutReturn() in js/billing.js, which refreshes
   the plan rather than making anyone sign out and back in to see it — and
   `#today` is the signed-in home, not the sales page they just bought from. */
const SUCCESS_URL = `${SITE_URL}/?checkout=success&session_id={CHECKOUT_SESSION_ID}#today`;
const CANCEL_URL = `${SITE_URL}/?checkout=cancelled#pricing`;

/* A Payment Link's configuration, once we have looked it up. Warm lambdas keep
   this between requests; it is only ever a copy of what Stripe already said,
   so the worst a stale entry can do is send somebody to the price that link
   sold a few minutes ago. */
const linkCache = new Map();

function stripeForm(obj, prefix, out) {
  const params = out || new URLSearchParams();
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (typeof value === 'object' && !Array.isArray(value)) stripeForm(value, name, params);
    else if (Array.isArray(value)) value.forEach((v, i) => stripeForm({ [i]: v }, name, params));
    else params.append(name, String(value));
  }
  return params;
}

async function stripe(path, options) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    ...(options || {}),
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      ...((options && options.body) ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      ...((options && options.headers) || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Stripe ${path} failed (${res.status}): ${JSON.stringify(json.error || json)}`);
  return json;
}

/* Find the Payment Link the pricing page opened, by its buy.stripe.com URL.
   Only links on this Stripe account can match, which is what makes it safe to
   take the URL from the browser: there is no price here that we did not
   already publish ourselves. */
async function findPaymentLink(url) {
  let starting_after = null;
  for (let page = 0; page < 5; page++) {
    const qs = new URLSearchParams({ limit: '100' });
    if (starting_after) qs.set('starting_after', starting_after);
    const list = await stripe(`payment_links?${qs}`);
    const hit = (list.data || []).find((l) => l.url === url);
    if (hit) return hit;
    if (!list.has_more || !list.data.length) return null;
    starting_after = list.data[list.data.length - 1].id;
  }
  return null;
}

async function planForLink(url) {
  if (linkCache.has(url)) return linkCache.get(url);
  const link = await findPaymentLink(url);
  if (!link) return null;
  const items = await stripe(`payment_links/${link.id}/line_items?limit=10`);
  const first = (items.data || [])[0];
  const priceId = first && first.price && first.price.id;
  if (!priceId) return null;
  const plan = {
    priceId,
    quantity: first.quantity || 1,
    // Everything below is copied rather than decided here, so the dashboard
    // stays the only place a plan's terms are set.
    trialPeriodDays: link.subscription_data && link.subscription_data.trial_period_days,
    trialSettings: link.subscription_data && link.subscription_data.trial_settings,
    automaticTax: !!(link.automatic_tax && link.automatic_tax.enabled),
  };
  linkCache.set(url, plan);
  return plan;
}

/* Same shape the Payment Links were given: the user id, then the plan the
   button claimed to be selling. api/stripe-webhook.js parses it and compares
   the claim against what Stripe actually charged. Stripe allows letters,
   digits, dashes and underscores here. */
function checkoutReference(userId, tier, period) {
  return `${userId}__${tier}_${period}`;
}

const AMOUNT_TO_PLAN = {
  1499: { tier: 'ritual', period: 'monthly' },
  9999: { tier: 'ritual', period: 'annual' },
};

async function stripeClaim(path, options) {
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

async function handleClaimCheckoutSession(req, res) {
  if (!STRIPE_SECRET_KEY || !SUPABASE_URL) {
    res.status(500).json({ error: 'Checkout linking is not configured yet.' });
    return;
  }

  const user = await whoIsCalling(bearerToken(req));
  if (!user) {
    res.status(401).json({ error: 'Log in or create your free account first.' });
    return;
  }

  const { sessionId, claimToken } = req.body || {};
  if (typeof sessionId !== 'string' || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    res.status(400).json({ error: 'Missing checkout session.' });
    return;
  }

  try {
    const session = await stripeClaim(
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
    const metadata = session.metadata || {};
    const hasClaimToken = !!metadata.claim_token_hash;
    const tokenOk = hasClaimToken
      ? await claimTokenMatches(claimToken, metadata.claim_token_hash)
      : false;
    if (hasClaimToken && !tokenOk) {
      res.status(403).json({
        error: 'This payment link has expired in this browser. Log in on the device you paid on, or email hello@subliminallybyfthr.com and we will link Ritual for you.'
      });
      return;
    }
    // Legacy guest sessions created before claim tokens existed can still be
    // claimed from the browser that returned from Stripe. New sessions use
    // the token above, so Apple Pay and account emails may differ safely.
    if (!hasClaimToken && checkoutEmail && checkoutEmail !== accountEmail && !claimToken) {
      // No action: possession of the completed Checkout Session return in
      // this browser is the legacy proof. This branch documents the Apple
      // Pay mismatch case rather than blocking it.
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
      await stripeClaim(`subscriptions/${encodeURIComponent(subscription.id)}`, {
        method: 'POST',
        body: new URLSearchParams({
          'metadata[supabase_user_id]': user.id,
          'metadata[guest_checkout]': '',
        }).toString(),
      });
    } catch (e) {
      console.warn('Could not update subscription metadata after claim:', e.message || e);
    }

    res.status(200).json({ ok: true, tier: plan.tier, period: plan.period, status: subscription.status, amount_total: session.amount_total, currency: session.currency });
  } catch (err) {
    console.error('claim-checkout-session error:', err);
    res.status(500).json({
      error: 'Your payment is safe, but we could not link it just now. Refresh in a minute or email hello@subliminallybyfthr.com.'
    });
  }
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).send('Method not allowed');
    return;
  }
  if (!STRIPE_SECRET_KEY) {
    res.status(500).json({ error: 'Stripe is not configured on the server yet.' });
    return;
  }
  if (req.body && req.body.action === 'claim') {
    await handleClaimCheckoutSession(req, res);
    return;
  }

  // A Supabase token is optional now: signed-out visitors check out on Stripe
  // first and claim the subscription after creating/logging into an account.
  // If a token is present but invalid, refuse rather than silently treating
  // a signed-in person as a guest and splitting their subscription away.
  const token = bearerToken(req);
  const user = token ? await whoIsCalling(token) : null;
  if (token && !user) {
    res.status(401).json({ error: 'Your sign-in expired. Log in again and retry checkout.' });
    return;
  }

  const { link, tier, period, utm } = req.body || {};
  if (typeof link !== 'string' || !/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(link)) {
    res.status(400).json({ error: 'Unknown checkout link.' });
    return;
  }
  const safeTier = /^[a-z]{1,20}$/.test(String(tier || '')) ? tier : 'ritual';
  const safePeriod = ['monthly', 'annual'].includes(String(period || '')) ? period : 'monthly';
  const safeUtm = {};
  if (utm && typeof utm === 'object' && !Array.isArray(utm)) {
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      const value = utm[key];
      if (typeof value === 'string' && /^[A-Za-z0-9._~%+\- ]{1,200}$/.test(value)) safeUtm[key] = value;
    }
  }

  try {
    const plan = await planForLink(link);
    if (!plan) {
      // Not one of our links, or one with nothing to sell. The browser falls
      // back to opening the Payment Link itself, so checkout still works.
      res.status(404).json({ error: 'That checkout link is not set up in Stripe.' });
      return;
    }

    const claim = user ? null : await claimTokenPair();
    const successUrl = claim
      ? `${SITE_URL}/?checkout=success&session_id={CHECKOUT_SESSION_ID}&claim_token=${encodeURIComponent(claim.token)}#today`
      : SUCCESS_URL;
    const session = await stripe('checkout/sessions', {
      method: 'POST',
      body: stripeForm({
        mode: 'subscription',
        line_items: [{ price: plan.priceId, quantity: plan.quantity }],
        success_url: successUrl,
        cancel_url: CANCEL_URL,
        client_reference_id: user ? checkoutReference(user.id, safeTier, safePeriod) : undefined,
        customer_email: user ? user.email || undefined : undefined,
        allow_promotion_codes: safePeriod === 'monthly',
        automatic_tax: plan.automaticTax ? { enabled: true } : undefined,
        subscription_data: {
          ...(plan.trialPeriodDays ? { trial_period_days: plan.trialPeriodDays } : {}),
          ...(plan.trialSettings ? { trial_settings: plan.trialSettings } : {}),
          metadata: {
            ...(user ? { supabase_user_id: user.id } : { guest_checkout: 'true', claim_token_hash: claim.hash }),
            tier: safeTier, period: safePeriod, ...safeUtm
          },
        },
        // So a subscription can be traced back to an account from the Stripe
        // dashboard alone, the way the webhook traces it the other way.
        metadata: {
          ...(user ? { supabase_user_id: user.id } : { guest_checkout: 'true', claim_token_hash: claim.hash }),
          tier: safeTier, period: safePeriod, ...safeUtm
        },
      }).toString(),
    });

    if (!session || !session.url) {
      res.status(502).json({ error: 'Stripe did not return a checkout URL.' });
      return;
    }
    res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('create-checkout-session error:', err);
    res.status(500).json({ error: 'Could not open checkout.', detail: err.message || String(err) });
  }
}
