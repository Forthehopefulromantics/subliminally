// /api/os.js
// Vercel serverless function — Becoming Her OS server routes.
//
// One function with an `action` switch, so the OS adds one function to the deploy
// rather than one per feature. Signed in only: every route asks Supabase who the
// token belongs to and acts for that person alone.
//
//   GET /api/os?action=seed        the starting plan (goals, routines, templates).
//                                  Kept here, not in public JS, so it is only ever
//                                  handed to a signed-in caller.
//   GET /api/os?action=health      which optional integrations this server has keys
//                                  for. Booleans only — a key is never returned.
//
// Phase 2+ routes (email sending, calendar sync, scheduled automation) attach here.
//
// Local testing: scripts/os-dev-server.mjs sets OS_DEV_AUTH=1 so the page can be
// exercised without Supabase. It is ignored on Vercel (process.env.VERCEL is set).

import { applyCors } from '../lib/cors.js';
import { bearerToken, whoIsCalling } from '../lib/supabase-auth.js';
import { buildSeed } from '../lib/os-seed.js';

const DEV_AUTH = process.env.OS_DEV_AUTH === '1' && !process.env.VERCEL;

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') { res.status(405).json({ error: 'method_not_allowed' }); return; }

  const user = DEV_AUTH ? { id: 'dev' } : await whoIsCalling(bearerToken(req));
  if (!user) { res.status(401).json({ error: 'not_signed_in' }); return; }

  const action = String((req.query && req.query.action) || '');
  res.setHeader('Cache-Control', 'private, no-store');

  if (action === 'seed') {
    const tz = String((req.query && req.query.tz) || '');
    res.status(200).json(buildSeed({ timezone: isTimeZone(tz) ? tz : undefined }));
    return;
  }

  if (action === 'health') {
    res.status(200).json({
      supabase: !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      ai: !!process.env.OS_AI_API_KEY,
      email: !!process.env.OS_EMAIL_API_KEY,
      google: !!process.env.OS_GOOGLE_CLIENT_ID,
      bank: !!process.env.OS_BANK_API_KEY,
    });
    return;
  }

  res.status(400).json({ error: 'unknown_action' });
}

function isTimeZone(tz) {
  if (!tz) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}
