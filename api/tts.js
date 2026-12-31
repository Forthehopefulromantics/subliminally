// /api/tts.js
// Vercel serverless function — turns the affirmations of one subliminal into
// spoken audio, once.
//
// The browser's built-in speechSynthesis gives you whatever robotic voice the
// device happens to ship, it sounds different on every phone, and on iOS it goes
// silent as soon as a Web Audio context is running — which is exactly when a
// session is playing. So real voices are generated here instead and handed back
// as audio files the player can mix like any other clip.
//
// This is also what makes a *cloned* voice possible: once someone's voice exists
// at the provider, generating a line in their voice is the same call with a
// different voice id.
//
// WHAT THIS ROUTE DELIBERATELY DOES NOT DO: generate eight hours of audio. The
// sequence is generated once, at its natural length, and the player loops it in
// the browser for however long the session was set to run — 20 minutes, an hour,
// four, eight, or any custom length. A twenty-line subliminal costs the same
// whether it plays for twenty minutes or all night, and replaying it tomorrow
// costs nothing at all, because every clip is kept (see lib/tts-store.js).
//
// Required environment variables (Vercel -> Project -> Settings -> Environment Variables):
//   ELEVENLABS_API_KEY        - elevenlabs.io -> Profile -> API key
//   SUPABASE_URL              - same Project URL used on the site
//   SUPABASE_SERVICE_ROLE_KEY - Supabase -> Settings -> API -> service_role key
//
// With ELEVENLABS_API_KEY unset the route replies 503 and the app quietly falls
// back to the device voice, exactly as it behaved before.

import { applyCors } from '../lib/cors.js';
import { bearerToken, whoIsCalling, tierForUser, hasPremiumAccess } from '../lib/supabase-auth.js';
import { MY_VOICE_KEY, resolvePresetVoice } from '../lib/voices.js';
import { getVoiceProfile } from '../lib/user-voices.js';
import {
  MODEL_ID, VoiceProviderError, clampSpeed, isConfigured, synthesizeSpeech,
} from '../lib/elevenlabs.js';
import {
  MAX_CHARS_PER_LINE, MAX_LINES_PER_REQUEST, findCachedClips, forgetClip, hashesFor, normalizeLine,
  rateLimitFor, recordGenerations, rememberClip, signClipUrl, storagePathFor, touchClips, uploadClip,
  readClip, sha256Hex, readWords, saveWords,
} from '../lib/tts-store.js';
import {
  MAX_STORY_CHARS, MAX_STORY_WORDS, joinMp3, joinWordTimes, mp3Seconds, splitNarration, wordCount, wordTimes,
} from '../lib/long-narration.js';
import { reserveUsage, settleUsage, usageSummary } from '../lib/ai-usage.js';
import { maybeAlertAdmin, recordFailure } from '../lib/tts-diagnostics.js';
import reportHandler from '../lib/tts-report.js';

/* Generating several lines takes longer than the default ceiling allows, and a
   function cut off half way through has spent the credits without keeping the
   audio. The browser also batches (see TTS_LINES_PER_REQUEST in js/builder.js), so
   this is headroom rather than something a normal request uses. */
export const config = { maxDuration: 60 };

function isReportRequest(req) {
  try { return new URL(req.url || '', 'http://local').searchParams.get('report') === '1'; }
  catch { return false; }
}

const SUPABASE_URL = process.env.SUPABASE_URL;

/* Two people cannot double-spend on the same clip, and neither can one person
   pressing Generate twice: the second request waits on the first rather than
   starting its own. Per instance, so it is a saving and not a guarantee — the
   guarantee is the cache, which makes the second generation unnecessary anyway. */
const inFlight = new Map();
function once(key, work) {
  if (inFlight.has(key)) return inFlight.get(key);
  const promise = work().finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

/* Nothing past one of these is worth trying: the account is out of credits, the
   key is wrong, or the provider is asking us to slow down. Carrying on through
   the rest of the sequence would just repeat the same failure twenty times. */
const FATAL_CODES = new Set(['quota_exceeded', 'rate_limited', 'provider_auth', 'not_configured']);

const HTTP_FOR_CODE = {
  quota_exceeded: 429,
  rate_limited: 429,
  too_fast: 429,
  hourly_limit: 429,
  daily_limit: 429,
  timeout: 504,
  network: 502,
  invalid_voice: 400,
  provider_auth: 502,
  rejected: 502,
  provider_failed: 502,
  bad_audio: 502,
  upload_failed: 502,
  index_failed: 502,
};

/* Worth asking again in a moment, as opposed to a quota, a key, a bad voice or a
   limit, which fail the same way every time. The browser reads this per clip. */
const RETRYABLE_CODES = new Set(['timeout', 'network', 'provider_failed', 'bad_audio', 'upload_failed', 'index_failed', 'generation_failed']);

/* The function limit is 60s. Stop starting work well before it, so every response
   is an answer rather than a platform 504 with nothing in the log. */
const BUDGET_MS = 50000;

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

/* Which voice, as an id the provider understands — and never one the caller made
   up. A preset is looked up in the catalogue; 'mine' is looked up against the
   caller's own voice profile and nobody else's. */
async function resolveVoice(userId, requested) {
  if (requested === MY_VOICE_KEY) {
    const profile = await getVoiceProfile(userId);
    if (!profile) return { error: 'no_cloned_voice' };
    return { providerVoiceId: profile.provider_voice_id, isClone: true };
  }
  const preset = resolvePresetVoice(requested);
  if (preset) return { providerVoiceId: preset.providerVoiceId, isClone: false };

  /* A subliminal saved before this release stored the raw provider id, and for a
     cloned voice that id is not in the catalogue. It is still only ever accepted
     when it is this person's own. */
  const profile = await getVoiceProfile(userId);
  if (profile && profile.provider_voice_id === requested) {
    return { providerVoiceId: profile.provider_voice_id, isClone: true };
  }
  return { error: 'invalid_voice' };
}

export default async function handler(req, res) {
  /* /api/tts-report is rewritten to /api/tts?report=1 (vercel.json), so the browser's
     fault reports share this function instead of costing a function of their own. */
  if (isReportRequest(req)) return reportHandler(req, res);
  const startedAt = Date.now();
  if (applyCors(req, res)) return;
  const wantsUsage = req.method === 'GET' && /[?&]usage=1\b/.test(req.url || '');
  if (req.method !== 'POST' && !wantsUsage) { res.status(405).json({ error: 'method_not_allowed' }); return; }

  if (!isConfigured()) {
    res.status(503).json({ error: 'not_configured', detail: 'No voice provider is set up yet.' });
    return;
  }
  if (!SUPABASE_URL) { res.status(500).json({ error: 'server_misconfigured' }); return; }

  const user = await whoIsCalling(bearerToken(req));
  if (!user) { res.status(401).json({ error: 'not_signed_in' }); return; }

  /* THE PAYWALL, and it is the first thing that happens after we know who is
     asking — before the body is read, before a voice is resolved, and a long
     way before anything is sent to ElevenLabs.

     Every voice this route can generate costs money: Serenity, the retired
     voices a saved subliminal may still name, and somebody's cloned voice. So
     the check is on the route rather than per voice — there is no path through
     here that a free account may take. Hiding the chip in the builder is the
     courtesy; this is the enforcement, and it is what holds when somebody calls
     the endpoint directly with a token of their own.

     Reading your own recording never arrives here at all: 'device' and a
     recorded line are played by the browser. */
  const tier = await tierForUser(user.id);
  if (!hasPremiumAccess(tier)) {
    res.status(403).json({ error: 'upgrade_required', detail: 'Studio voices come with Ritual.' });
    return;
  }

  if (wantsUsage) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ usage: await usageSummary(user.id) });
    return;
  }

  const body = await readJsonBody(req);
  // `voiceId` is what the previous build sent; a tab open across the deploy still works.
  const requested = typeof body.voiceKey === 'string' ? body.voiceKey : body.voiceId;
  if (typeof requested !== 'string' || !requested) { res.status(400).json({ error: 'no_voice_chosen' }); return; }

  // One line (`text`) is the voice preview; a whole sequence (`lines`) is a subliminal.
  const singleLine = !Array.isArray(body.lines);
  const asked = singleLine ? [body.text] : body.lines;
  const lines = (asked || []).map(normalizeLine);
  if (!lines.length || lines.every((l) => !l)) { res.status(400).json({ error: 'nothing_to_say' }); return; }
  if (lines.length > MAX_LINES_PER_REQUEST) { res.status(400).json({ error: 'too_many_lines' }); return; }

  const speed = clampSpeed(body.speed);

  // Checked before anything is sent to the provider, and refused rather than cut.
  const totalChars = lines.reduce((n, l) => n + l.length, 0);
  if (totalChars > MAX_STORY_CHARS || lines.some((l) => wordCount(l) > MAX_STORY_WORDS)) {
    res.status(400).json({ error: 'story_too_long' });
    return;
  }

  // A cloned voice is also only ever your own — resolveVoice looks 'mine' up
  // against this caller's profile and nobody else's.
  const voice = await resolveVoice(user.id, requested);
  if (voice.error) { res.status(voice.error === 'invalid_voice' ? 400 : 409).json({ error: voice.error }); return; }

  /* One entry per line asked for, in the order they were asked for, so the player
     can line the audio up against the affirmations on screen. */
  const clips = lines.map((line, index) => {
    if (!line) return { index, text: line, error: 'empty' };
    const { textHash, clipKey } = hashesFor({ text: line, providerVoiceId: voice.providerVoiceId, speed, modelId: MODEL_ID });
    return { index, text: line, textHash, clipKey };
  });

  const wanted = clips.filter((c) => c.clipKey);
  let cached = await findCachedClips(user.id, wanted.map((c) => c.clipKey));
  /* `repair`: the browser downloaded what we handed back and it was not playable
     (empty, cut short, undecodable). The stored copy is bad, so it is forgotten
     and made again rather than served again. Only the lines the browser names. */
  if (body.repair === true && cached.size) {
    await Promise.all(Array.from(cached.keys()).map((k) => forgetClip(user.id, k)));
    cached = new Map();
  }
  const misses = wanted.filter((c) => !cached.has(c.clipKey));

  /* Nothing is generated until the whole request is known to be within the
     allowance — a twenty-line sequence with room for five is refused up front
     rather than paid for halfway. Cache hits never count against it. */
  if (misses.length) {
    // A story counts as the segments it will be read in.
    const units = misses.reduce((n, c) => n + (c.text.length > MAX_CHARS_PER_LINE ? splitNarration(c.text).length : 1), 0);
    const limited = await rateLimitFor(user.id, units);
    if (limited) {
      res.status(429).json({
        error: limited.code,
        headroom: limited.headroom,
        retryAfterSeconds: limited.retryAfterSeconds,
      });
      return;
    }
  }

  /* The subscriber allowance is taken before anything is generated, and only
     for what is not already stored. */
  let reservation = null;
  if (misses.length) {
    const story = body.kind === 'story' || misses.some((c) => c.text.length > MAX_CHARS_PER_LINE);
    let characters = 0;
    for (const c of misses) {
      if (c.text.length <= MAX_CHARS_PER_LINE) { characters += c.text.length; continue; }
      const segments = splitNarration(c.text).map((text) => ({
        length: text.length, ...hashesFor({ text, providerVoiceId: voice.providerVoiceId, speed, modelId: MODEL_ID }),
      }));
      const kept = await findCachedClips(user.id, segments.map((s) => s.clipKey));
      characters += segments.filter((s) => !kept.has(s.clipKey)).reduce((n, s) => n + s.length, 0);
    }
    if (characters) {
      // A story is identified by its own words; a list arrives in batches that
      // share the browser's key for the whole list.
      const listKey = !story && typeof body.generationKey === 'string' && body.generationKey.slice(0, 64);
      reservation = await reserveUsage({
        userId: user.id,
        kind: story ? 'story' : (singleLine ? 'preview' : (voice.isClone ? 'clone' : 'serenity')),
        key: listKey || sha256Hex([voice.providerVoiceId, speed, ...wanted.map((c) => c.clipKey)].join('|')),
        lines: misses.length,
        characters,
        modelId: MODEL_ID,
      });
      if (reservation.error) {
        // What is already stored still plays; only the new audio is refused.
        if (!cached.size) {
          res.status(reservation.error === 'allowance_unavailable' ? 503 : 429)
            .json({ error: reservation.error, usage: reservation.usage || null });
          return;
        }
      }
    }
  }
  const refused = (reservation && reservation.error) || null;

  // A story is read with word times, so the text on screen can follow it.
  const isStory = (clip) => body.kind === 'story' || clip.text.length > MAX_CHARS_PER_LINE;
  const ledger = [];
  const failures = [];
  let fatal = refused;
  const deadlineAt = startedAt + BUDGET_MS;

  /* Make one clip: generate, check it is audio, store it, index it. The clip only
     counts as made when all four happened; anything less throws with a code. */
  async function produce(clip) {
    if (isStory(clip)) return produceStory(clip);
    const storagePath = storagePathFor(user.id, clip.clipKey);
    await once(`${user.id}|${clip.clipKey}`, async () => {
      const audio = await synthesizeSpeech({ providerVoiceId: voice.providerVoiceId, text: clip.text, speed, deadlineAt });
      try { await uploadClip(storagePath, audio); }
      catch (e) { throw new VoiceProviderError('upload_failed', e && e.message); }
      const indexed = await rememberClip({
        userId: user.id,
        providerVoiceId: voice.providerVoiceId,
        clipKey: clip.clipKey,
        textHash: clip.textHash,
        speed,
        modelId: MODEL_ID,
        characterCount: clip.text.length,
        storagePath,
      });
      if (!indexed) throw new VoiceProviderError('index_failed', 'tts_clips write failed');
    });
    clip.storagePath = storagePath;
    clip.cached = false;
    ledger.push({ userId: user.id, providerVoiceId: voice.providerVoiceId, textHash: clip.textHash, characterCount: clip.text.length, cacheHit: false });
  }
  /* A story: each segment is generated and kept on its own, so a failure or a
     timeout part way costs nothing twice -- the next request reads back the
     segments that landed and makes only the rest. The joined narration is then
     stored as one clip, which is all the player ever sees. */
  async function produceStory(clip) {
    const storagePath = storagePathFor(user.id, clip.clipKey);
    await once(`${user.id}|${clip.clipKey}`, async () => {
      const segments = splitNarration(clip.text).map((text) => ({
        text, ...hashesFor({ text, providerVoiceId: voice.providerVoiceId, speed, modelId: MODEL_ID }),
      }));
      const kept = body.repair === true ? new Map() : await findCachedClips(user.id, segments.map((s) => s.clipKey));
      const parts = new Array(segments.length);
      const times = new Array(segments.length);
      let next = 0;
      let failed = null;
      async function worker() {
        while (next < segments.length && !failed) {
          const i = next++;
          const seg = segments[i];
          try {
            const path = storagePathFor(user.id, seg.clipKey);
            if (kept.has(seg.clipKey)) parts[i] = await readClip(path);
            if (parts[i]) { times[i] = await readWords(path); continue; }
            parts[i] = await synthesizeSpeech({
              providerVoiceId: voice.providerVoiceId, text: seg.text, speed, deadlineAt, timestamps: true,
              previousText: segments[i - 1] && segments[i - 1].text,
              nextText: segments[i + 1] && segments[i + 1].text,
            });
            // Charged from here on, so it is written down before it is stored.
            ledger.push({ userId: user.id, providerVoiceId: voice.providerVoiceId, textHash: seg.textHash, characterCount: seg.text.length, cacheHit: false });
            try { await uploadClip(path, parts[i]); }
            catch (e) { throw new VoiceProviderError('upload_failed', e && e.message); }
            times[i] = wordTimes(parts[i].alignment);
            await saveWords(path, times[i]);
            const indexed = await rememberClip({
              userId: user.id, providerVoiceId: voice.providerVoiceId, clipKey: seg.clipKey,
              textHash: seg.textHash, speed, modelId: MODEL_ID,
              characterCount: seg.text.length, storagePath: path,
            });
            if (!indexed) throw new VoiceProviderError('index_failed', 'tts_clips write failed');
          } catch (e) { failed = failed || e; }
        }
      }
      await Promise.all([worker(), worker(), worker()]);
      if (failed) throw failed;
      try { await uploadClip(storagePath, joinMp3(parts)); }
      catch (e) { throw new VoiceProviderError('upload_failed', e && e.message); }
      await saveWords(storagePath, joinWordTimes(segments.map((s, i) => ({
        text: s.text, words: times[i], seconds: mp3Seconds(parts[i]),
      }))));
      const indexed = await rememberClip({
        userId: user.id, providerVoiceId: voice.providerVoiceId, clipKey: clip.clipKey,
        textHash: clip.textHash, speed, modelId: MODEL_ID,
        characterCount: clip.text.length, storagePath,
      });
      if (!indexed) throw new VoiceProviderError('index_failed', 'tts_clips write failed');
    });
    clip.storagePath = storagePath;
    clip.cached = false;
  }
  function failClip(clip, err, stage) {
    const code = err instanceof VoiceProviderError ? err.code : 'generation_failed';
    // Codes and counts only: the line itself is never logged.
    console.error('tts line failed:', code, 'stage', stage, 'attempts', (err && err.attempts) || 1, (err && err.detail) || (err && err.message) || '');
    clip.error = code;
    failures.push({ userId: user.id, voiceKey: requested, code, stage, httpStatus: err && err.status, attempts: err && err.attempts, source: 'server' });
    if (FATAL_CODES.has(code)) fatal = code;
  }

  for (const clip of wanted) {
    const hit = cached.get(clip.clipKey);
    if (hit) {
      clip.storagePath = hit.storage_path;
      clip.cached = true;
      clip.rowId = hit.id;
      ledger.push({ userId: user.id, providerVoiceId: voice.providerVoiceId, textHash: clip.textHash, characterCount: clip.text.length, cacheHit: true });
      continue;
    }
    if (fatal) { clip.error = fatal; continue; }
    try { await produce(clip); }
    catch (err) { failClip(clip, err, err && err.code === 'upload_failed' ? 'upload' : 'generate'); }
  }

  const spent = () => ledger.reduce((n, r) => n + (r.cacheHit ? 0 : r.characterCount), 0);
  await settleUsage(reservation && reservation.id, spent(), failures.length > 0);
  const ledgerWritten = ledger.length;
  await Promise.all([
    recordGenerations(ledger),
    ...clips.filter((c) => c.storagePath).map(async (c) => { c.url = await signClipUrl(c.storagePath); }),
  ]);

  /* SELF-HEAL. A row that says the audio exists while the bucket says it does not
     (the object was removed, or an earlier upload was lost after its row was
     written) used to be handed back for ever: a clip with no link, so a line
     with no voice. Forget the dead row and make the line again. It replaces
     audio the person already had, so it is not held to the hourly allowance. */
  for (const clip of clips.filter((c) => c.cached && c.storagePath && !c.url)) {
    if (fatal || Date.now() > deadlineAt - 5000) { clip.error = fatal || 'timeout'; continue; }
    console.error('tts clip row without audio, regenerating');
    failures.push({ userId: user.id, voiceKey: requested, code: 'stale_clip', stage: 'sign', source: 'server' });
    try {
      await forgetClip(user.id, clip.clipKey);
      clip.storagePath = null; clip.cached = false;
      await produce(clip);
      clip.url = await signClipUrl(clip.storagePath);
    } catch (err) { failClip(clip, err, 'generate'); }
  }
  // What the self-heal pass added to the ledger after the first write.
  await recordGenerations(ledger.slice(ledgerWritten));

  // A signed link that could not be minted is no use to the player either.
  clips.forEach((c) => {
    if (c.storagePath && !c.url) {
      c.error = c.error || 'generation_failed';
      if (!failures.some((f) => f.code === c.error)) failures.push({ userId: user.id, voiceKey: requested, code: c.error, stage: 'sign', source: 'server' });
    }
  });
  touchClips(clips.filter((c) => c.cached && c.rowId).map((c) => c.rowId));

  /* Diagnostics are written before answering — the function is frozen the moment
     the response is sent — and an alert goes out if this is the Nth failure in a
     short while. Neither can fail the request. */
  if (failures.length) {
    await Promise.all(failures.map(recordFailure));
    await maybeAlertAdmin();
  }

  const playable = clips.filter((c) => c.url);
  if (!playable.length) {
    const code = fatal || (clips.find((c) => c.error && c.error !== 'empty') || {}).error || 'generation_failed';
    res.status(HTTP_FOR_CODE[code] || 502).json({ error: code, retryable: RETRYABLE_CODES.has(code) });
    return;
  }

  /* The previous build asked for one line and expected the mp3 itself back, so
     that is still what a one-line request gets. */
  if (singleLine) {
    const audio = await fetch(playable[0].url);
    if (audio.ok) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      res.status(200).send(Buffer.from(await audio.arrayBuffer()));
      return;
    }
  }

  await Promise.all(clips.filter((c) => c.url && isStory(c)).map(async (c) => { c.words = await readWords(c.storagePath); }));

  res.status(200).json({
    voiceKey: requested,
    speed,
    characterCount: ledger.reduce((n, r) => n + (r.cacheHit ? 0 : r.characterCount), 0),
    generated: ledger.filter((r) => !r.cacheHit).length,
    reused: ledger.filter((r) => r.cacheHit).length,
    warning: fatal || null,
    clips: clips.map((c) => ({
      index: c.index, text: c.text, url: c.url || null, cached: !!c.cached, words: c.words || undefined,
      error: c.error || null, retryable: c.error ? RETRYABLE_CODES.has(c.error) : false,
    })),
  });
}
