/* billing.js — checkout, RevenueCat, tiers, and saving a subliminal

   Part of Subliminally. These are plain scripts, not modules, loaded in
   order: they share one global scope, which is what lets the inline
   onclick handlers in index.html keep working, and what lets each file
   see the ones loaded before it. Order matters — see index.html. */

/* ---------------- THE PLAN CATALOG ----------------
   One table, one place. Everything that decides *what a tier sells* lives
   here: the Stripe Payment Link the web sends you to, the price that link has
   to charge, the App Store / Play product the native apps buy, and the
   RevenueCat entitlement that proves you own it. Nothing else in the app
   keeps a second copy of any of these — read them from here.

   Keeping them on one row per tier and billing period is the point. These are
   opaque pasted-in strings; a link pasted onto the wrong row is invisible at a
   glance and just as invisible in a diff, and what it looks like in the wild
   is a plan whose button opens somebody else's checkout. Side by side with the
   tier and the price they belong to, a wrong paste has something to disagree
   with — and assertPlanCatalog() below refuses to let two rows share a link.

   amountCents is what the linked Stripe price must charge. The Stripe webhook
   (api/stripe-webhook.js) works out which tier a payment bought from the
   amount charged, so these numbers and AMOUNT_TO_PLAN over there are the two
   ends of one contract: change a price in Stripe and both have to move.

   priceId is the Stripe price each link is supposed to sell. Nothing reads it
   at runtime — a Payment Link carries its own price, and the webhook goes by
   the amount charged. It's written down because it's the only thing that says,
   in the repo, which Stripe object a row is claiming: the link is an opaque
   URL, and two rows quietly holding one price is a thing you can otherwise
   only find out from a customer. Leave a row's priceId null rather than guess
   at it — the check below reads null as "not written down yet" and says
   nothing, which is the honest state to be in.

   To wire or re-create a Payment Link: Stripe -> Payment Links. Each link's
   own page names the product and price it sells. Paste the buy.stripe.com URL
   onto that product's row here, and nowhere else. */
const PLANS = {
  ritual: {
    label: 'Ritual',
    entitlementId: 'ritual',
    periods: {
      monthly: {
        amountCents: 1499,      // $14.99/mo
        priceId: 'price_1UHpj5BiVHYI4vcXbgLYFIiu',
        link: 'https://buy.stripe.com/00weVc3Tw48PdDFdX7gYU07',
        productId: 'com.fthr.subliminally.ritual.monthly',
      },
      annual: {
        amountCents: 9999,      // $99.99/yr
        priceId: 'price_1UHpjQBiVHYI4vcXoiYG0uc2',
        link: 'https://buy.stripe.com/9B6eVc2PsaxdgPRg5fgYU08',
        productId: 'com.fthr.subliminally.ritual.annual',
      },
    },
  },
};

/* ---------------- LEGACY PLANS (recognised, never sold) ----------------
   Whisper is no longer offered. Nobody can buy it, it has no card on the
   pricing page and no upgrade path points at it — but people are still paying
   for it, and a subscription that quietly stops working is the worst possible
   outcome of a price change.

   So the tier is not deleted, it is retired: its store products and its old
   Stripe amounts are still recognised, and everywhere access is decided a
   legacy tier is read as Ritual (see normalizeTier below, and the same
   mapping server-side in lib/supabase-auth.js). A legacy subscriber keeps the
   row that says what they actually pay for, and gets Ritual-level access.

   Reverie was retired the same way before Whisper was.

   Nothing in here may grow a `link` — these rows exist to be read, never to be
   sold. */
const LEGACY_PRODUCT_IDS = {
  'com.fthr.subliminally.whisper.monthly': 'whisper',
  'com.fthr.subliminally.whisper.annual': 'whisper',
};
/* Which live tier a retired one is honoured as. One table, read by
   normalizeTier() below and mirrored by PRODUCT_TO_TIER in
   api/revenuecat-webhook.js and tierForUser() in lib/supabase-auth.js. */
const LEGACY_TIER_TO_TIER = { whisper: 'ritual', reverie: 'ritual' };
/* The one way to read a stored tier. A row still saying 'whisper' or 'reverie'
   answers as 'ritual' everywhere access, length, labels or badges are decided,
   without the row itself being rewritten. */
function normalizeTier(tier){
  if (!tier) return 'none';
  return LEGACY_TIER_TO_TIER[tier] || tier;
}
/* The RevenueCat entitlements that count as Ritual. Legacy subscribers may
   still hold the old `whisper` entitlement if their products have not been
   re-attached to `ritual` in the RevenueCat dashboard, so restore and purchase
   both accept either. New purchases only ever grant `ritual`. */
const RITUAL_ENTITLEMENT_IDS = ['ritual', 'whisper'];
function hasRitualEntitlement(active){
  return RITUAL_ENTITLEMENT_IDS.some(id => active && active[id]);
}

/* The one way to ask what a tier sells. Everything that opens a checkout —
   web or native — goes through this, so there is no second lookup to get
   wrong. Returns null for a tier or period that isn't sold. */
function planFor(tier, period){
  const plan = PLANS[normalizeTier(tier)];
  if (!plan) return null;
  return plan.periods[period || 'monthly'] || null;
}

/* Catches the ways the table above goes wrong in practice: a row left on its
   placeholder, and one link, store product or Stripe price sitting on two
   rows, which is how a tier quietly starts selling another tier's plan. Runs at
   load, so it surfaces in the console on the deploy that introduced it rather
   than in somebody's checkout. It can only catch a link used *twice* — a link
   that points at the wrong product and is used once looks fine from here, so
   the Stripe dashboard is still the thing that has the last word on which URL
   belongs on which row. */
function assertPlanCatalog(){
  const problems = [];
  const seenLink = new Map();
  const seenProduct = new Map();
  const seenPrice = new Map();
  for (const tier of Object.keys(PLANS)){
    for (const period of Object.keys(PLANS[tier].periods)){
      const row = PLANS[tier].periods[period];
      const where = tier + '/' + period;
      if (!row.link || row.link.startsWith('REPLACE_')){
        problems.push(where + ' has no Stripe Payment Link yet — create the price and link in the Stripe dashboard and paste the buy.stripe.com URL onto that row');
      } else if (seenLink.has(row.link)){
        problems.push(where + ' and ' + seenLink.get(row.link) + ' share one Stripe Payment Link (' + row.link + ') — one of them is selling the other one’s plan');
      } else {
        seenLink.set(row.link, where);
      }
      if (LEGACY_PRODUCT_IDS[row.productId]) problems.push(where + ' is selling a retired store product (' + row.productId + ') — retired products are recognised for existing subscribers only, never offered');
      if (seenProduct.has(row.productId)) problems.push(where + ' and ' + seenProduct.get(row.productId) + ' share one store product (' + row.productId + ')');
      else seenProduct.set(row.productId, where);
      if (!row.priceId) continue;   // not written down yet — nothing to check
      if (seenPrice.has(row.priceId)) problems.push(where + ' and ' + seenPrice.get(row.priceId) + ' claim one Stripe price (' + row.priceId + '), which can only charge one amount on one interval');
      else seenPrice.set(row.priceId, where);
    }
  }
  if (problems.length) console.error('Plan catalog is wrong:\n  ' + problems.join('\n  '));
  return problems;
}
assertPlanCatalog();

/* ---------------- CHECKOUT LINKING ----------------
   Web keeps the existing Stripe Payment Links. The native apps can't use
   those — Apple/Google require subscriptions sold inside the app to go
   through their own billing — so on native this hands off to RevenueCat
   instead. See the RevenueCat block below for the purchase flow itself. */
/* The pricing cards open on the yearly price and toggle down to monthly. The
   static figures in index.html are rendered at this same period. Promotional
   codes are not advertised on the site; people who received one in an ad can
   enter it on Stripe's monthly checkout page. */
let billingPeriod = 'annual'; // 'monthly' | 'annual'

function setBillingPeriod(period){
  billingPeriod = period;
  document.querySelectorAll('#billingToggle button').forEach(b => b.classList.toggle('active', b.dataset.period === period));
  document.querySelectorAll('.price-figure, .price-period').forEach(el => { el.textContent = el.dataset[period]; });
}

/* What we tell Stripe this checkout was *meant* to be. The user id is what the
   webhook needs to find the account; the plan tag after it is what lets the
   webhook compare the plan the button offered against the amount Stripe
   actually charged, and say so loudly when a Payment Link is pointed at the
   wrong product. Stripe allows letters, digits, dashes and underscores here,
   which is why the two halves are joined with a double underscore. */
function checkoutReference(userId, tier, period){
  return userId + '__' + tier + '_' + period;
}

function goToCheckout(evt, tier){
  evt.preventDefault();
  if (isNativeApp()){
    if (!currentUser){
      openAuthModal('signup');
      document.getElementById('authSub').textContent = 'Log in or create your free account first, then tap the plan again.';
      return false;
    }
    if (typeof trackPaywall === 'function') trackPaywall('checkout_started', { page: currentPageName(), feature: null, required_tier: tier, current_tier: lastKnownTier(), period: billingPeriod, via: 'revenuecat' });
    purchaseTier(tier, billingPeriod);
    return false;
  }
  const row = planFor(tier, billingPeriod);
  if (!row || !row.link || row.link.startsWith('REPLACE_')){
    const msg = document.getElementById('pricingPurchaseMsg');
    msg.textContent = "Checkout for this plan isn't connected yet — check back soon.";
    msg.className = 'save-msg err';
    return false;
  }
  if (typeof trackPaywall === 'function') trackPaywall('checkout_started', { page: currentPageName(), feature: null, required_tier: tier, current_tier: lastKnownTier(), period: billingPeriod, via: 'stripe' });
  if (typeof trackMeta === 'function') trackMeta('InitiateCheckout', {
    content_name: 'Ritual ' + billingPeriod,
    content_category: 'subscription',
    currency: 'USD',
    value: billingPeriod === 'annual' ? 99.99 : 14.99,
  });
  openStripeCheckout(tier, billingPeriod, row);
  return false;
}

/* ---------------- WEB CHECKOUT, AND THE WAY BACK ----------------
   A Payment Link has no way to say where to go afterwards — its confirmation
   page is set once, in the dashboard, for everybody — so paying used to leave
   people on a Stripe receipt with no route back into the app. So the web
   checkout asks the server for a Checkout Session built from that same link
   (api/create-checkout-session.js): same price, same free trial, and a
   success_url that lands back on Subliminally.

   Signed-out visitors go to Stripe first. After payment, the success return
   prompts them to log in or create their free account,
   then the checkout endpoint verifies the paid Stripe session and
   links the subscription to that account. Signed-in visitors keep the older
   direct link through client_reference_id and the webhook.

   It happens in this tab rather than a new one, because the whole point is
   coming back. The raw Payment Link is only a fallback for signed-in
   visitors; a signed-out fallback would create a subscription with no safe
   way back to an account. */
async function openStripeCheckout(tier, period, row){
  const msg = document.getElementById('pricingPurchaseMsg');
  const reference = currentUser ? checkoutReference(currentUser.id, tier, period) : null;
  const fallback = () => {
    if (!reference){
      if (msg){
        msg.textContent = 'Checkout could not open just now. Please try again in a moment.';
        msg.className = 'save-msg err';
      }
      return;
    }
    window.open(row.link + '?client_reference_id=' + encodeURIComponent(reference), '_blank');
    if (msg){ msg.textContent = 'Checkout opened in a new tab.'; msg.className = 'save-msg'; }
  };
  if (msg){ msg.textContent = 'Opening secure checkout…'; msg.className = 'save-msg'; }
  try {
    let token = null;
    if (currentUser && sb){
      const { data } = await sb.auth.getSession();
      token = data && data.session && data.session.access_token;
      if (!token){ fallback(); return; }
    }
    const params = new URLSearchParams(window.location.search);
    const utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(key => {
      const value = params.get(key);
      if (value) utm[key] = value.slice(0, 200);
    });
    const res = await fetch(API_BASE + '/api/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify({ link: row.link, tier, period, utm }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.url){
      console.warn('checkout session unavailable:', body.error || res.status);
      fallback();
      return;
    }
    window.location.assign(body.url);
  } catch (e){
    console.warn('checkout session failed:', e);
    fallback();
  }
}

const PENDING_CHECKOUT_CLAIM_KEY = 'subliminally_pending_checkout_claim';
function rememberPendingCheckoutClaim(sessionId, claimToken){
  try {
    localStorage.setItem(PENDING_CHECKOUT_CLAIM_KEY, JSON.stringify({
      sessionId, claimToken: claimToken || null, savedAt: Date.now()
    }));
  } catch(e){}
}
function pendingCheckoutClaim(){
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_CHECKOUT_CLAIM_KEY) || 'null');
    if (!pending || !/^cs_[A-Za-z0-9_]+$/.test(pending.sessionId || '')) return null;
    if (Date.now() - Number(pending.savedAt || 0) > 7 * 24 * 60 * 60 * 1000) return null;
    return pending;
  } catch(e){ return null; }
}
function clearPendingCheckoutClaim(){
  try { localStorage.removeItem(PENDING_CHECKOUT_CLAIM_KEY); } catch(e){}
}

async function claimPendingCheckout(){
  const pending = pendingCheckoutClaim();
  if (!pending || !sb || !currentUser) return false;
  const { data } = await sb.auth.getSession();
  const token = data && data.session && data.session.access_token;
  if (!token) return false;
  const res = await fetch(API_BASE + '/api/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ action: 'claim', sessionId: pending.sessionId, claimToken: pending.claimToken }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok){
    const message = body.error || 'Your payment is safe, but we could not link it to this account yet.';
    showAppToast(message, 'err', 14000);
    const msg = document.getElementById('pricingPurchaseMsg');
    if (msg){ msg.textContent = message; msg.className = 'save-msg err'; }
    return false;
  }
  if (typeof trackMeta === 'function' && body.amount_total != null){
    trackMeta('Purchase', {
      content_name: 'Ritual ' + (body.period || 'monthly'),
      content_category: 'subscription',
      currency: String(body.currency || 'usd').toUpperCase(),
      value: Number(body.amount_total) / 100,
    }, pending.sessionId);
  }
  clearPendingCheckoutClaim();
  forgetFetch('tier');
  await refreshPlanEverywhere();
  showAppToast(`You're in — welcome to ${TIER_LABEL[body.tier] || 'Ritual'}.`, 'ok');
  return true;
}

/* ---------------- BACK FROM STRIPE ----------------
   Checkout returns to /?checkout=success. Two things have to happen here, and
   the second is the one people notice: the webhook writes the `subscribers`
   row a moment *after* the browser gets back, so asking once and believing the
   answer is how somebody ends up being told they are still on the free plan
   seconds after paying — and signing out and back in became the folk remedy.

   So the plan is re-read, not once but until it changes, for as long as a
   webhook plausibly takes. Everything that draws a plan is repainted each
   time it is asked, so the moment the row lands the app is already showing it. */
const CHECKOUT_TIER_POLL_MS = [0, 1500, 3000, 5000, 8000, 12000, 18000];

/* One line at the bottom of the screen, replaced rather than stacked. It stays
   until it is replaced or its time is up, because the thing it reports on --
   a payment -- is worth reading twice. */
let appToastTimer = null;
function showAppToast(text, cls, ms){
  let el = document.getElementById('appToast');
  if (!el){
    el = document.createElement('div');
    el.id = 'appToast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.className = 'app-toast' + (cls ? ' ' + cls : '');
  el.textContent = text;
  clearTimeout(appToastTimer);
  appToastTimer = setTimeout(() => { el.remove(); }, ms || 9000);
}

async function refreshPlanEverywhere(){
  forgetFetch('tier');
  if (typeof applyPricingVisibility === 'function') await applyPricingVisibility();
  if (typeof renderProfileState === 'function') renderProfileState();
  if (document.body.getAttribute('data-view') === 'today' && typeof renderTodayPage === 'function'){
    /* Today may already be refreshing from the page load, and that pass read
       the plan before the payment landed. Let it finish, drop what it cached,
       and run one that starts after -- otherwise the screen keeps the answer
       from a second before the subscription existed, which is the "log out and
       back in" this whole path exists to avoid. */
    if (todayRefreshing) await todayRefreshing;
    forgetFetch('tier');
    renderTodayPage();
    if (todayRefreshing) await todayRefreshing;
  }
}

async function handleCheckoutReturn(){
  const params = new URLSearchParams(location.search);
  const outcome = params.get('checkout');
  const sessionId = params.get('session_id');
  const claimToken = params.get('claim_token');
  if (outcome === 'success' && sessionId && /^cs_[A-Za-z0-9_]+$/.test(sessionId)){
    rememberPendingCheckoutClaim(sessionId, claimToken);
  }
  if (!outcome){
    if (currentUser && pendingCheckoutClaim()) await claimPendingCheckout();
    return;
  }
  // Take it out of the address bar straight away, so a refresh — or a shared
  // link — doesn't replay any of this. The pending claim above is what carries
  // a guest purchase through account creation.
  params.delete('checkout'); params.delete('session_id'); params.delete('claim_token');
  const rest = params.toString();
  history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
  if (outcome !== 'success') return;

  if (!currentUser){
    openAuthModal('signup');
    document.getElementById('authSub').textContent =
      'Payment received. Log in or create your free account and we will link Ritual to it. Your account email does not need to match Apple Pay.';
    showAppToast('Payment received — log in or create your free account to finish setting up Ritual.', 'ok', 14000);
    return;
  }
  if (!sb) return;
  if (pendingCheckoutClaim() && await claimPendingCheckout()) return;

  const msg = document.getElementById('pricingPurchaseMsg');
  const say = (text, cls) => {
    if (msg){ msg.textContent = text; msg.className = 'save-msg' + (cls ? ' ' + cls : ''); }
    showAppToast(text, cls);
  };
  say('Thank you — setting up your membership…');

  for (const wait of CHECKOUT_TIER_POLL_MS){
    if (wait) await new Promise(r => setTimeout(r, wait));
    forgetFetch('tier');
    const tier = await getMyTier();
    if (tier !== 'none'){
      if (typeof trackPaywall === 'function') trackPaywall('subscription_completed', { page: currentPageName(), feature: null, required_tier: tier, current_tier: tier, period: billingPeriod, via: 'stripe' });
      await refreshPlanEverywhere();
      say(`You're in — welcome to ${TIER_LABEL[tier]}.`, 'ok');
      return;
    }
  }
  await refreshPlanEverywhere();
  say("Payment received — your membership is taking a moment to activate. Refresh in a minute, and email hello@subliminallybyfthr.com if it's still not here.", 'err');
}

/* ---------------- REVENUECAT (native subscription purchases) ----------------
   Currently set to a RevenueCat Test Store key — that's RevenueCat's sandbox
   for exercising the whole purchase flow with fake products before real
   App Store/Play Store subscriptions exist or have been approved. It's the
   same key for both platforms because Test Store isn't platform-specific.
   Once your real subscriptions are live in App Store Connect / Google Play
   Console, replace these with the real per-platform public keys from
   RevenueCat dashboard -> Project -> API keys -> "Public app-specific keys".
   All of these are public keys (safe to ship in the app), not secrets. */
const REVENUECAT_API_KEY_IOS = 'test_BFAnoyuXlkSVafvsTxJTgiStDoB';
const REVENUECAT_API_KEY_ANDROID = 'test_BFAnoyuXlkSVafvsTxJTgiStDoB';

// The store products and entitlements themselves live on each tier's row in
// PLANS at the top of this file — they have to be created to match in App
// Store Connect / Google Play Console / RevenueCat, and the entitlement ids
// are attached to both of a tier's products in the RevenueCat dashboard
// (Entitlements tab).

function initRevenueCat(){
  if (!isNativeApp() || !window.Capacitor.Plugins.Purchases) return;
  const { Purchases } = window.Capacitor.Plugins;
  const apiKey = window.Capacitor.getPlatform() === 'ios' ? REVENUECAT_API_KEY_IOS : REVENUECAT_API_KEY_ANDROID;
  if (!apiKey || apiKey.startsWith('YOUR_')) { console.warn('RevenueCat API key not set yet — native purchases are disabled.'); return; }
  Purchases.configure({ apiKey });
  // Apple requires a visible way to restore purchases in any app with subscriptions.
  ['restorePurchasesRow', 'profileRestoreRow'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = id === 'restorePurchasesRow' ? 'inline' : 'block'; });
}
async function restorePurchases(){
  const targets = ['pricingPurchaseMsg', 'restoreMsg'].map(id => document.getElementById(id)).filter(Boolean);
  const say = (text, cls) => targets.forEach(el => { el.textContent = text; el.className = 'save-msg' + (cls ? ' ' + cls : ''); });
  if (!isNativeApp() || !window.Capacitor.Plugins.Purchases){ say('Restore is only needed in the app.', 'err'); return; }
  say('Checking with the store…');
  try {
    const { customerInfo } = await window.Capacitor.Plugins.Purchases.restorePurchases();
    const active = customerInfo.entitlements.active || {};
    /* A legacy Whisper subscriber may still hold the old entitlement; it is
       honoured as Ritual rather than left unrecognised. */
    if (hasRitualEntitlement(active)){
      say(`Restored — ${TIER_LABEL.ritual} is back on this device.`, 'ok');
      setTimeout(refreshPlanEverywhere, 1500);
    } else {
      say('No active subscription found for this Apple ID / Google account.');
    }
  } catch (e){
    console.error('restorePurchases error:', e);
    say((e && e.message) || 'Could not restore right now — try again.', 'err');
  }
}
// Ties each purchase to the Supabase account rather than an anonymous
// RevenueCat-generated ID, so the webhook below can upsert `subscribers`
// straight off auth.uid().
async function syncRevenueCatIdentity(){
  if (!isNativeApp() || !window.Capacitor.Plugins.Purchases) return;
  const { Purchases } = window.Capacitor.Plugins;
  try {
    if (currentUser) await Purchases.logIn({ appUserID: currentUser.id });
    else await Purchases.logOut();
  } catch (e){ console.warn('RevenueCat identity sync failed:', e); }
}

async function purchaseTier(tier, period){
  const msg = document.getElementById('pricingPurchaseMsg');
  if (!window.Capacitor.Plugins.Purchases){ msg.textContent = 'Purchases are not available on this build yet.'; msg.className = 'save-msg err'; return; }
  const { Purchases } = window.Capacitor.Plugins;
  msg.textContent = 'Loading plan…'; msg.className = 'save-msg';
  try {
    const { current } = await Purchases.getOfferings();
    const row = planFor(tier, period);
    const pkg = row && current?.availablePackages.find(p => p.product.identifier === row.productId);
    if (!pkg){
      msg.textContent = "That plan isn't set up yet — check back soon.";
      msg.className = 'save-msg err';
      return;
    }
    msg.textContent = 'Opening purchase…'; msg.className = 'save-msg';
    const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
    if (hasRitualEntitlement(customerInfo.entitlements.active || {})){
      msg.textContent = "You're in — welcome to " + TIER_LABEL[tier] + '.';
      msg.className = 'save-msg ok';
      if (typeof trackPaywall === 'function') trackPaywall('subscription_completed', { page: currentPageName(), feature: null, required_tier: tier, current_tier: tier, period: period, via: 'revenuecat' });
      /* The RevenueCat webhook updates the subscribers table server-side; give
         it a moment to land, then repaint everything that draws a plan -- the
         same refresh the web checkout comes back to, so a purchase never needs
         a sign-out to show up. */
      setTimeout(refreshPlanEverywhere, 1500);
    } else {
      msg.textContent = 'Purchase completed, but the plan is taking a moment to activate — check back shortly.';
      msg.className = 'save-msg';
    }
  } catch (e){
    if (e && e.userCancelled) { msg.textContent = ''; return; }
    console.error('Purchase failed:', e);
    msg.textContent = (e && e.message) || 'Something went wrong with the purchase — try again.';
    msg.className = 'save-msg err';
  }
}

/* ---------------- WHERE A SUBSCRIPTION IS CANCELLED ----------------
   Never here. A subscription is cancelled with whoever is charging for it, and
   nothing in this app may delete a `subscribers` row to fake it — a row that
   says nothing while a card is still being charged is the worst version of
   this screen. So both of these are links out to the billing provider's own
   cancel flow, and which one somebody gets is decided by who took their money.

   Stripe's billing portal only knows about web subscriptions. An App Store or
   Play subscription can only be cancelled in the platform's own screen —
   Apple does not let anyone else do it, and pointing an Apple subscriber at
   Stripe would show them an empty portal. */
const STRIPE_BILLING_PORTAL_URL = 'https://billing.stripe.com/p/login/28EdR8eyacFlczB6uFgYU00';
const STORE_SUBSCRIPTION_URL = {
  ios: 'https://apps.apple.com/account/subscriptions',
  android: 'https://play.google.com/store/account/subscriptions',
};
function storeSubscriptionTarget(){
  const platform = (isNativeApp() && window.Capacitor.getPlatform() === 'android') ? 'android' : 'ios';
  return {
    url: STORE_SUBSCRIPTION_URL[platform],
    label: platform === 'android' ? 'Manage in Google Play →' : 'Manage in the App Store →',
    store: platform === 'android' ? 'Google Play' : 'the App Store',
  };
}

function updateManageSubscriptionLinks(){
  let url = STRIPE_BILLING_PORTAL_URL;
  let label = 'Manage your subscription →';
  if (isNativeApp()){
    const target = storeSubscriptionTarget();
    url = target.url; label = target.label;
  }
  ['pricingManageSubLink', 'profileManageSubLink'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.href = url;
    el.textContent = label;
  });
}

/* The Danger Zone's first half. Which provider is charging you is read off
   your own `subscribers` row rather than guessed from the device: a Stripe
   customer id is only ever written by the Stripe webhook, so a row that has
   one was bought on the web and a row that does not was bought in a store.
   Somebody who subscribed on their iPhone and opened Settings in a browser is
   still an App Store subscriber, and is told so instead of being sent to a
   Stripe portal that has never heard of them. */
async function renderSubscriptionManagement(){
  const text = document.getElementById('dangerSubText');
  const link = document.getElementById('dangerManageSubLink');
  const provider = document.getElementById('dangerBillingProvider');
  if (!text || !link) return;
  const row = await getMySubscriberRow();
  const active = !!(row && ['active', 'trialing', 'past_due'].includes(row.status));
  const viaStripe = !!(row && row.stripe_customer_id);
  const store = storeSubscriptionTarget();

  if (!active && !viaStripe){
    /* Also where a subscriber lands if their row could not be read at all --
       the two look identical from here. So this never dead-ends: the way to
       the provider stays on screen, and it is the provider that has the last
       word on whether there is anything to cancel. */
    text.textContent = isNativeApp()
      ? `You're on the free plan — there's no subscription to cancel here. If you subscribed on this device and it hasn't appeared yet, ${store.store} has the record.`
      : "You're on the free plan — there's no subscription to cancel here. If you subscribed and it hasn't appeared yet, the Stripe billing portal has the record.";
    link.style.display = '';
    link.href = isNativeApp() ? store.url : STRIPE_BILLING_PORTAL_URL;
    link.textContent = isNativeApp() ? store.label : 'Open the billing portal →';
    if (provider) provider.textContent = isNativeApp() ? store.store : 'Stripe';
    return;
  }
  link.style.display = '';
  if (viaStripe){
    link.href = STRIPE_BILLING_PORTAL_URL;
    link.textContent = active ? 'Manage or cancel in the billing portal →' : 'Open the billing portal →';
    text.textContent = active
      ? 'Your membership is billed through Stripe. The billing portal is where you update your card, see your invoices, or cancel — cancelling there stops the next charge and keeps your access until the period you have paid for runs out.'
      : 'Your membership is no longer active. Past invoices and your card are still in the Stripe billing portal.';
    if (provider) provider.textContent = 'Stripe';
    return;
  }
  // Active, with no Stripe customer: bought through a store.
  link.href = store.url;
  link.textContent = store.label;
  text.textContent = `Your membership was bought through ${store.store}, so it is managed and cancelled there — ${store.store === 'the App Store' ? 'Apple' : 'Google'} does not let this app cancel it for you.`;
  if (provider) provider.textContent = store.store;
}

/* ---------------- ACCOUNT-GATED SAVE ---------------- */
// Matches the durations promised on the pricing cards.
// Free and Ritual, and nothing between them. Retired tiers are not rungs on
// this ladder — normalizeTier() turns them into 'ritual' before they get here,
// so a legacy Whisper subscriber ranks as Ritual rather than as nothing.
const TIER_ORDER = ['none','ritual'];
const TIER_LENGTH_SECONDS = { none: 1200, ritual: 28800 };
// Names come off the plan catalog, so a tier is called one thing everywhere.
// Retired tiers answer to the name of the tier they are honoured as, so a
// stray label lookup for 'whisper' says "Ritual" rather than "undefined".
const TIER_LABEL = Object.keys(PLANS).reduce((acc, tier) => { acc[tier] = PLANS[tier].label; return acc; }, { none: 'a free account' });
Object.keys(LEGACY_TIER_TO_TIER).forEach(t => { TIER_LABEL[t] = TIER_LABEL[LEGACY_TIER_TO_TIER[t]]; });
function tierAtLeast(myTier, requiredTier){
  return TIER_ORDER.indexOf(normalizeTier(myTier)) >= TIER_ORDER.indexOf(normalizeTier(requiredTier));
}
/* Maps a chosen session length (in minutes, from the 5min–8hr slider) to the minimum
   tier that's allowed to actually generate/save a session that long. */
function requiredTierForMinutes(minutes){
  for (const tier of TIER_ORDER){ if (minutes*60 <= TIER_LENGTH_SECONDS[tier]) return tier; }
  return 'ritual';
}

async function getMyTier(){
  const subRow = await getMySubscriberRow();
  /* Whisper and Reverie were retired; anyone still paying for either keeps
     everything they paid for, at Ritual level. The stored row is left alone --
     it still says what they actually subscribe to -- and only what it *means*
     is translated, here and in tierForUser() server-side. */
  return normalizedTierFromRow(subRow);
}

/* Show pricing as an upsell only to people who have something to upgrade to.
   There is one paid plan now, so this is a two-card page: Free, and Ritual.
   Ritual members — including legacy subscribers honoured as Ritual — see no
   marketing here at all, just account management. */
async function applyPricingVisibility(){
  const myTier = await getMyTier();
  const cards = { free: document.getElementById('priceCardFree'), ritual: document.getElementById('priceCardRitual') };
  const head = document.getElementById('pricingHead');
  const grid = document.getElementById('pricingGrid');
  const toggle = document.getElementById('billingToggle');
  const thanks = document.getElementById('pricingRitualThanks');
  const footnote = document.getElementById('pricingFootnote');
  const compare = document.getElementById('planCompare');
  const manageSub = document.getElementById('pricingManageSub');
  if (!cards.ritual) return; // pricing markup not present yet

  Object.values(cards).forEach(c => { if (c) c.style.display = ''; });
  const freeBtn = document.getElementById('priceCardFreeBtn');
  if (currentUser){ freeBtn.textContent = 'Your current plan'; freeBtn.disabled = true; }
  else { freeBtn.textContent = 'Start free'; freeBtn.disabled = false; }

  if (myTier === 'ritual'){
    head.style.display = 'none';
    grid.style.display = 'none';
    toggle.style.display = 'none';
    footnote.style.display = 'none';
    if (compare) compare.style.display = 'none';
    thanks.style.display = 'block';
    manageSub.style.display = 'block';
    return;
  }

  thanks.style.display = 'none';
  head.style.display = 'block';
  grid.style.display = 'grid';
  toggle.style.display = 'flex';
  footnote.style.display = 'block';
  if (compare) compare.style.display = '';
  grid.classList.remove('centered');
  document.getElementById('pricingHeading').textContent = 'Start free. Go deeper with Ritual.';
  document.getElementById('pricingSub').textContent = 'Free gives you personalized affirmations in your own voice. Ritual adds the daily practice around them — habits, journal, visualization and all-night sessions — when you are ready for it.';
  manageSub.style.display = 'none';
}


// Rough estimate: ~4 seconds per spoken affirmation line, looped or not.
// If the person picked a target length, that takes priority.
function estimateSessionSeconds(){
  if (state.targetLengthMinutes) return state.targetLengthMinutes * 60;
  return (state.affirmations.length || 1) * 4;
}

/* The subscriber row, or null when there isn't one. THROWS when the lookup itself
   failed: "we could not ask" is not "they are on the free plan", and answering
   the second to the first used to cache a paying member as free for five minutes
   -- long enough for Serenity to be swapped for the device voice, which is silent
   on an iPhone. Callers that are about to withhold something paid use this one. */
async function getMySubscriberRowChecked(){
  if (!sb || !currentUser) return null;
  /* Which plan you are on is asked for constantly -- by the builder on every
     step, by each page as it opens, by the pricing block. It changes when you
     buy something and at almost no other time, so it is worth remembering for
     longer than anything else here. `forgetFetch('tier')` after a purchase.
     A thrown failure is not remembered (see fetchOnce). */
  return fetchOnce('tier', async () => {
    const { data, error } = await sb.from('subscribers').select('*').eq('user_id', currentUser.id).maybeSingle();
    if (error) throw error;
    return data; // null if they've never subscribed
  }, 300000);
}
/* Everything that only draws a badge or a price keeps the forgiving form. */
async function getMySubscriberRow(){
  try { return await getMySubscriberRowChecked(); }
  catch (e){ console.warn('could not read the subscriber row:', e && e.message); return null; }
}
function normalizedTierFromRow(subRow){
  const validStatuses = ['active', 'trialing'];
  return normalizeTier((subRow && validStatuses.includes(subRow.status) && subRow.tier) ? subRow.tier : 'none');
}
/* The plan, or a thrown error when it could not be read. */
async function getMyTierChecked(){
  return normalizedTierFromRow(await getMySubscriberRowChecked());
}

const TIER_SUBLIMINAL_CAPS = { none: 2, ritual: Infinity };

/* Makes sure every take is in storage, and returns the storage path of each.

   Takes recorded in this session are normally in storage already: they were sent
   one by one as they were made (js/take-sync.js), so this mostly finds a path on
   every take and has nothing to upload. Anything that is not there yet -- a
   second voice layer, a take whose upload was still running or had failed, a
   draft recorded while signed out -- is sent now, a few at a time, and an
   upload that is already in flight is joined rather than started again. Takes
   that were already saved keep their path, so saving a reopened subliminal never
   re-uploads, let alone re-records, a voice that has not changed.

   `failed` counts takes that could not be put in storage. Saving with any of
   them missing would write a list with holes in it, so the caller stops and
   says so instead; the recordings stay on the device and in memory. */
async function uploadVoiceTakes(takes, folder, label){
  takeSync.setFolder(`${currentUser.id}/takes`);
  const pending = takes.map(t => (t && t.blob && !t.path) ? takeSync.enqueue(t) : null);
  await Promise.all(pending.filter(Boolean));
  const paths = [];
  let anySaved = false, failed = 0, firstError = '';
  takes.forEach((take, i) => {
    if (!take || !take.blob){ paths.push(take && take.path ? take.path : null); if (take && take.path) anySaved = true; return; }
    if (take.path){ paths.push(take.path); anySaved = true; return; }
    failed++; paths.push(null);
    if (!firstError) firstError = take.syncError || 'upload failed';
    console.error(label + ' upload failed for line', i, take.syncError);
  });
  return { paths, ok: anySaved && !failed, failed, firstError };
}
/* After the row is written, every take it points at belongs to a saved
   subliminal and is never removed as a leftover. */
function markTakesCommitted(takes){
  (takes || []).forEach(t => { if (t && t.path) t.committed = true; });
}

/* Saving. A fresh build is inserted. A subliminal that is already saved — just
   saved, or reopened from the library — is UPDATED in place: same row, same
   title unless it was changed here, same voice files. Only `{ asNew: true }`
   (the "Save as new" button) makes a second row. */
let saveSubliminalBusy = false;
async function saveSubliminal(opts){
  /* Pressing Save twice while the first is still working must not write two rows. */
  if (saveSubliminalBusy) return;
  saveSubliminalBusy = true;
  try { return await saveSubliminalNow(opts); }
  finally { saveSubliminalBusy = false; }
}
async function saveSubliminalNow(opts){
  const asNew = !!(opts && opts.asNew);
  const updatingId = asNew ? null : editingExistingId;
  const msg = document.getElementById('saveMsg');
  if (!currentUser){ openAuthModal(); return; }
  if (!sb){ msg.textContent = 'Accounts aren\'t connected yet.'; msg.className='save-msg err'; return; }

  const titleInput = document.getElementById('finalTitleInput');
  const titleMsg = document.getElementById('finalTitleMsg');
  let title = titleInput.value.trim();
  if (asNew && title && title === (state.playerTitle || '')) title = '';
  if (!title){
    titleInput.classList.add('needs-title');
    titleMsg.textContent = asNew
      ? 'Give the new copy its own title — the original keeps its name.'
      : 'Give it a title first.';
    titleMsg.className = 'length-msg err';
    if (asNew) titleInput.value = '';
    titleInput.focus();
    return;
  }
  titleInput.classList.remove('needs-title');
  titleMsg.textContent = '';

  const seconds = estimateSessionSeconds();
  const myTier = await getMyTier();
  const cap = TIER_LENGTH_SECONDS[myTier];

  if (seconds > cap){
    msg.textContent = `${TIER_LABEL[myTier][0].toUpperCase()+TIER_LABEL[myTier].slice(1)} can save sessions up to ${formatSessionLength(cap/60)}. This one runs longer.`;
    msg.className = 'save-msg err';
    /* The sheet says what a longer session is *for*, which is the thing somebody
       about to save an eight-hour one already believes. It is the same sheet the
       locked length chip opens, from the same row of the feature table. */
    openUpgradeModal(featureCoveringMinutes(Math.ceil(seconds/60)), { tier: myTier, trigger: 'save_too_long' });
    return;
  }

  if (!updatingId){
    const { count } = await sb.from('subliminals').select('*', { count: 'exact', head: true }).eq('user_id', currentUser.id);
    const subCap = TIER_SUBLIMINAL_CAPS[myTier];
    /* Being full only ever stops a *new* save. Everything already in the library
       stays openable and playable — see renderLibraryPlanLimit, which says so on
       the library page itself rather than leaving it to be discovered here.
       Saving changes to one that is already saved is never blocked by this. */
    if ((count || 0) >= subCap){
      msg.textContent = `You've saved ${count} subliminals — that's the room a ${myTier === 'none' ? 'free account has' : TIER_LABEL[myTier] + ' has'}. Everything here keeps playing; it's saving another that needs more space.`;
      msg.className = 'save-msg err';
      openUpgradeModal('library_space', { tier: myTier, trigger: 'save_library_full' });
      return;
    }
  }

  /* Some of this subliminal's saved recordings did not download when it was
     opened (see recordingLoadErrors). Writing the list back now would replace
     the saved paths with gaps. The saved version is left exactly as it is: open
     it again, or keep these changes as a new copy. */
  if (updatingId && state.voiceMode === 'own' && recordingLoadErrors.length){
    msg.textContent = `${recordingLoadErrors.length} of this subliminal's saved recordings didn't download, so saving over it could lose them. Nothing has been changed. Open it again once you're back online, or use “Save as new” to keep these changes as a copy.`;
    msg.className = 'save-msg err';
    return;
  }
  msg.textContent = 'Saving…'; msg.className = 'save-msg';

  let recordingUrls = null;
  if (state.voiceMode === 'own' && recordings.some(r => r)){
    msg.textContent = 'Uploading your voice…'; msg.className = 'save-msg';
    const takes = await uploadVoiceTakes(recordings, `${currentUser.id}/${Date.now()}`, 'recording');
    if (takes.failed){
      /* Nothing is written. A list with a hole in it, saved over an existing
         subliminal, would be a recording lost -- so the save waits, the takes
         stay exactly where they are, and pressing Save again sends only what is
         missing. */
      msg.textContent = `${takes.failed} of your recordings couldn't be sent to your account just now (${takes.firstError}). Nothing was lost and nothing was saved over — check your connection and press Save again.`;
      msg.className = 'save-msg err';
      if (typeof scheduleRecordRepaint === 'function') scheduleRecordRepaint();
      return;
    }
    recordingUrls = takes.paths;
    msg.textContent = 'Saving…'; msg.className = 'save-msg';
  }

  let customTrackStoragePath = null;
  if (customTrackBlob && customTrackBlob.savedPath){
    customTrackStoragePath = customTrackBlob.savedPath;   // already in storage
  } else if (customTrackBlob){
    msg.textContent = 'Uploading your track…'; msg.className = 'save-msg';
    const ext = (customTrackBlob.name || 'track.mp3').split('.').pop();
    const path = `${currentUser.id}/${Date.now()}.${ext}`;
    const { error: ctErr } = await sb.storage.from('custom-tracks').upload(path, customTrackBlob, { contentType: customTrackBlob.type || 'audio/mpeg' });
    if (!ctErr){ customTrackStoragePath = path; try { customTrackBlob.savedPath = path; } catch(e){} }
    else console.error('custom track upload failed:', ctErr);
    msg.textContent = 'Saving…'; msg.className = 'save-msg';
  }

  // Ritual-only second voice layer — same upload pattern as the primary voice.
  let layerRecordingUrls = null;
  if (layerVoiceEnabled && state.layerVoiceMode === 'own' && layerRecordings.some(r => r)){
    msg.textContent = 'Uploading your second voice layer…'; msg.className = 'save-msg';
    const layerTakes = await uploadVoiceTakes(layerRecordings, `${currentUser.id}/${Date.now()}-layer`, 'layer recording');
    if (layerTakes.failed){
      msg.textContent = `${layerTakes.failed} of your second-voice recordings couldn't be sent just now (${layerTakes.firstError}). Nothing was lost and nothing was saved over — check your connection and press Save again.`;
      msg.className = 'save-msg err';
      return;
    }
    layerRecordingUrls = layerTakes.paths;
    msg.textContent = 'Saving…'; msg.className = 'save-msg';
  }

  const row = {
    mix_settings: readMixSettings(),
    title: title,
    frequency_hz: state.freq ? state.freq.hz : null,
    affirmations: state.affirmations,
    background: state.bg,
    duration_seconds: seconds,
    recording_urls: recordingUrls,
    custom_track_url: customTrackStoragePath,
    layer_affirmations: layerVoiceEnabled ? state.layerAffirmations : null,
    layer_voice_mode: layerVoiceEnabled ? state.layerVoiceMode : null,
    layer_recording_urls: layerRecordingUrls,
    eft_mode: state.eftMode || false,
    eft_repeat_count: state.eftMode ? state.eftRepeatCount : null,
    visualization_mode: state.visualizationMode || false,
    binaural_band: state.binauralBand || null,
    // Remember which voice built this one, so reopening it sounds the same.
    ai_voice_id: state.voiceMode === 'ai' ? (state.aiVoiceId || null) : null,
    layer_ai_voice_id: layerVoiceEnabled && state.layerVoiceMode === 'ai' ? (state.layerAiVoiceId || null) : null
  };
  forgetFetch('todaySubs'); forgetFetch('todaySubCovers'); forgetFetch('myLibrary');
  await flushMixSave();
  const { data: savedSubliminal, error } = updatingId
    ? await sb.from('subliminals').update(row).eq('id', updatingId).eq('user_id', currentUser.id).select('id').single()
    : await sb.from('subliminals').insert({ ...row, user_id: currentUser.id, cover_path: activeCoverPath || null }).select('id').single();
  if (error || !savedSubliminal){
    console.error('saveSubliminal error:', error);
    msg.textContent = `Couldn't save: ${error ? error.message : 'nothing was updated.'}`;
    msg.className = 'save-msg err';
    return;
  }
  msg.textContent = updatingId ? 'Changes saved to this subliminal.'
    : asNew ? `Saved as a new subliminal, “${title}”. The original is unchanged.`
    : 'Saved to your library.';
  msg.className = 'save-msg ok';
  /* What was saved is the words and the settings. If the voice audio is not ready
     (still being made, or failed), say so rather than leave "Saved" to read as
     "finished". */
  if (typeof isStudioVoiceSession === 'function' && isStudioVoiceSession() && studioReadyKey !== studioSequenceKey()){
    msg.textContent += ' The voice audio is not ready yet — use Retry Audio on the player if it does not finish.';
  }
  // These files belong to a saved subliminal now and are never cleaned up as leftovers.
  markTakesCommitted(recordings); markTakesCommitted(layerRecordings);
  /* From now on this screen is editing the row just written, so the next save
     updates it instead of making another. */
  const isFirstSave = !updatingId && !asNew;
  editingExistingId = savedSubliminal.id;
  activeMixId = savedSubliminal.id;
  // The recording is in the library now; the unfinished copy kept on this device is no longer needed.
  if (typeof discardRecordingDraft === 'function') discardRecordingDraft();
  contentAlreadySaved = true;
  state.playerTitle = title;
  if (typeof paintFinalSaveButtons === 'function') paintFinalSaveButtons();
  if (isFirstSave){
    /* A cover chosen before saving went in with the row; only ask if there is none. */
    if (activeCoverPath){ coverPathById[savedSubliminal.id] = activeCoverPath; }
    else pickCoverFor(savedSubliminal.id);
  }
}

