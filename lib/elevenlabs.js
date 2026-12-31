// Every call that needs ELEVENLABS_API_KEY goes through here.
//
// The key is read from the environment inside this module and never returned,
// logged or sent anywhere except api.elevenlabs.io — so no route has to handle it
// and there is one place to look to be sure it cannot reach the browser.
//
// The other job here is turning whatever the provider says into a *code*. The
// pages upstairs show their own words for 'quota' or 'invalid_voice'; they never
// print a provider error, which is either meaningless to the person reading it
// ("voice_not_found: 0xA...") or, worse, quotes part of our account back at them.

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const API_ROOT = 'https://api.elevenlabs.io/v1';
const API_V2 = 'https://api.elevenlabs.io/v2';

// Fast and cheap, and plenty for a line of affirmation read plainly.
export const MODEL_ID = 'eleven_turbo_v2_5';

// A minute of speech is generated in a few seconds. Past this something is wrong
// and waiting longer only holds the session open on a screen that says nothing.
const TTS_TIMEOUT_MS = 30000;
// Cloning has to give up before the function does (maxDuration 60s in
// api/voice-clone.js): a function killed mid-wait answers with a bare 504 and
// no log line saying what ElevenLabs was doing.
const CLONE_TIMEOUT_MS = 50000;
// Looking a clone up is a list read; it must never eat the clone's time.
const LOOKUP_TIMEOUT_MS = 8000;

/* A generated clip that is shorter than this cannot be a line of speech: it is an
   error body, a header with nothing behind it, or a silent stub. Half a second of
   64 kbps mp3 is already ~4 KB, so this leaves a wide margin below real audio. */
export const MIN_CLIP_BYTES = 1500;

export function isConfigured() {
  return !!ELEVENLABS_API_KEY;
}

/* An error the routes can branch on. `code` is ours and stable; `detail` is for
   the server log only and is never handed to the browser. */
export class VoiceProviderError extends Error {
  constructor(code, detail, status) {
    super(code);
    this.code = code;
    this.detail = detail || '';
    this.status = status || 0;
  }
}

/* What the provider's HTTP status and body actually mean for us.
   402/429 are the two that cost money to ignore: the account is out of credits
   or being asked too fast, and retrying makes both worse. */
function classify(status, body) {
  const text = (body || '').toLowerCase();
  if (status >= 400 && status < 500) {
    // Things only voice cloning runs into. Each needs a different fix — ours, the
    // plan's, or a new recording — so each gets its own code.
    if (/voice_limit_reached|maximum amount of custom voices|voice limit/.test(text)) return 'voice_limit_reached';
    if (/captcha|verification|verify/.test(text)) return 'verification_required';
    if (status === 401 || status === 403) {
      return /instant_voice_cloning|voice_cloning|can_not_use|subscription|upgrade/.test(text) ? 'plan_not_allowed' : 'provider_auth';
    }
    if (status === 400 || status === 422) {
      if (/too short|too_short|audio_too_short|minimum duration/.test(text)) return 'sample_too_short';
      if (/invalid_file|invalid audio|audio file|corrupt|could not decode|unsupported|file format|codec/.test(text)) return 'unsupported_format';
    }
  }
  if (status === 401 || status === 403) return 'provider_auth';
  if (status === 402) return 'quota_exceeded';
  if (status === 429) return 'rate_limited';
  if (status === 404) return 'invalid_voice';
  if (status === 422) {
    if (text.includes('voice')) return 'invalid_voice';
    if (text.includes('quota') || text.includes('credit')) return 'quota_exceeded';
    return 'rejected';
  }
  if (text.includes('quota') || text.includes('credits')) return 'quota_exceeded';
  return 'provider_failed';
}

/* Is this really an audio file? ElevenLabs answers 200 with mp3 bytes, but a proxy
   or an outage can answer 200 with HTML or JSON, and a truncated body is still a
   200. Nothing is uploaded, remembered or marked ready until the bytes look like
   audio: an ID3 tag or an MPEG frame sync at the start, and a plausible size. */
export function verifySpeechAudio(bytes) {
  if (!bytes || bytes.length < MIN_CLIP_BYTES) {
    throw new VoiceProviderError('bad_audio', `audio too small (${bytes ? bytes.length : 0} bytes)`);
  }
  const id3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  const frameSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  if (!id3 && !frameSync) {
    throw new VoiceProviderError('bad_audio', 'not an mp3 (bad header)');
  }
  return bytes;
}

async function callProvider(path, init, timeoutMs) {
  if (!ELEVENLABS_API_KEY) throw new VoiceProviderError('not_configured');
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(path.startsWith('https://') ? path : `${API_ROOT}${path}`, {
      ...init,
      signal: abort.signal,
      headers: { ...(init.headers || {}), 'xi-api-key': ELEVENLABS_API_KEY },
    });
  } catch (err) {
    clearTimeout(timer);
    if (err && err.name === 'AbortError') throw new VoiceProviderError('timeout', `timed out after ${timeoutMs}ms`);
    throw new VoiceProviderError('network', (err && err.message) || 'fetch failed');
  }
  clearTimeout(timer);
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new VoiceProviderError(classify(res.status, detail), detail.slice(0, 400), res.status);
  }
  return res;
}

/* One line of speech, as mp3 bytes. Steady and unhurried: an affirmation read
   with performance in it is harder to absorb than one read plainly. The
   provider's usable speed range is roughly 0.7–1.2, so the pace from the builder
   is clamped rather than refused. */
/* Failures worth trying again: the network dropped, the provider timed out or
   answered 5xx, or it answered 200 with something that is not audio. Everything
   else (quota, auth, a bad voice, a rate limit) fails the same way again, and
   retrying a rate limit makes it worse. */
function isTransient(err) {
  if (!(err instanceof VoiceProviderError)) return false;
  if (err.code === 'timeout' || err.code === 'network' || err.code === 'bad_audio') return true;
  return err.code === 'provider_failed' && (err.status >= 500 || err.status === 0);
}

const RETRY_ATTEMPTS = 3;
const retryBaseMs = () => Number(process.env.TTS_RETRY_BASE_MS) || 700;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* One line of speech, as verified mp3 bytes. Steady and unhurried: an affirmation
   read with performance in it is harder to absorb than one read plainly. The
   provider's usable speed range is roughly 0.7–1.2, so the pace from the builder
   is clamped rather than refused.

   Transient failures are retried with exponential backoff and jitter, but never
   past `deadlineAt` (the function's own limit): a function killed half way
   through has spent the credits without keeping the audio. The error that comes
   out carries `attempts`, for the diagnostics. */
export async function synthesizeSpeech({ providerVoiceId, text, speed, deadlineAt, previousText, nextText, timestamps }) {
  let lastErr = null;
  for (let attempt = 1; attempt <= RETRY_ATTEMPTS; attempt++) {
    const remaining = deadlineAt ? deadlineAt - Date.now() : Infinity;
    if (remaining < 2500) break;                       // not enough left to finish a request
    try {
      const res = await callProvider(`/text-to-speech/${encodeURIComponent(providerVoiceId)}${timestamps ? '/with-timestamps' : ''}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: timestamps ? 'application/json' : 'audio/mpeg' },
        body: JSON.stringify({
          text,
          model_id: MODEL_ID,
          // What comes either side, so a long reading keeps one tone across segments.
          ...(previousText ? { previous_text: previousText } : {}),
          ...(nextText ? { next_text: nextText } : {}),
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.75,
            style: 0.1,
            use_speaker_boost: true,
            speed: clampSpeed(speed),
          },
        }),
      }, Math.min(TTS_TIMEOUT_MS, remaining - 500));
      return readSpeech(Buffer.from(await res.arrayBuffer()), timestamps);
    } catch (err) {
      lastErr = err;
      if (err instanceof VoiceProviderError) err.attempts = attempt;
      if (!isTransient(err) || attempt === RETRY_ATTEMPTS) throw err;
      await sleep(retryBaseMs() * 2 ** (attempt - 1) * (0.75 + Math.random() * 0.5));
    }
  }
  if (lastErr) throw lastErr;
  const err = new VoiceProviderError('timeout', 'no time left before the function limit');
  err.attempts = 0;
  throw err;
}

/* With timestamps the answer is JSON: the mp3 plus when each character is
   said. The times ride along on the returned buffer as `alignment`. */
function readSpeech(body, timestamps) {
  if (!timestamps || body[0] !== 0x7b) return verifySpeechAudio(body);
  let out = null;
  try { out = JSON.parse(body.toString('utf8')); } catch (e) { /* reported below */ }
  if (!out || !out.audio_base64) throw new VoiceProviderError('bad_audio', 'no audio in timestamp response');
  const audio = verifySpeechAudio(Buffer.from(out.audio_base64, 'base64'));
  audio.alignment = out.alignment || null;
  return audio;
}

export function clampSpeed(speed) {
  return Math.min(1.2, Math.max(0.7, Number(speed) || 1));
}

/* Instant Voice Cloning (POST /v1/voices/add, multipart/form-data): one sample
   in, one voice id out, usable straight away — no training step to wait for.
   Professional Voice Cloning is a different endpoint and is never used here. */
export async function createInstantVoiceClone({ name, description, sample, contentType, fileName, timeoutMs, log = console.log }) {
  const form = new FormData();
  form.append('name', name);
  form.append('files', new Blob([sample], { type: contentType }), fileName);
  if (description) form.append('description', description);
  const limit = Math.min(CLONE_TIMEOUT_MS, timeoutMs || CLONE_TIMEOUT_MS);
  const started = Date.now();
  log('ElevenLabs request started: POST /v1/voices/add (Instant Voice Cloning)', { bytes: sample.length, contentType, timeoutMs: limit });
  let res;
  try {
    res = await callProvider('/voices/add', { method: 'POST', body: form }, limit);
  } catch (err) {
    log('ElevenLabs HTTP response received:', err.status ? `HTTP ${err.status}` : `no response (${err.code})`,
      `after ${Date.now() - started}ms`);
    console.error('ElevenLabs /voices/add failed:', err.code, 'HTTP', err.status || '(no response)',
      'body:', err.detail || '', `after ${Date.now() - started}ms`, { bytes: sample.length, contentType });
    throw err;
  }
  log('ElevenLabs HTTP response received:', `HTTP ${res.status}`, `after ${Date.now() - started}ms`);
  const text = await res.text().catch(() => '');
  let created = null;
  try { created = JSON.parse(text); } catch (e) { /* reported below */ }
  if (!created || !created.voice_id) {
    console.error('ElevenLabs /voices/add answered', res.status, 'without a voice_id:', text.slice(0, 400));
    throw new VoiceProviderError('rejected', 'no voice_id in response', res.status);
  }
  log('ElevenLabs response:', { status: res.status, voice_id: maskVoiceId(created.voice_id),
    requires_verification: !!created.requires_verification });
  return created.voice_id;
}

/* Enough of a voice id to match log lines up, not the whole thing. */
export function maskVoiceId(id) {
  return id ? `${String(id).slice(0, 6)}…` : '(none)';
}

/* Clones already at the provider under `name` (each person's clone is named for
   their user id), newest first: [{ voice_id, created }]. This is how a clone that
   ElevenLabs made, but that never got recorded against its owner — the save
   failed, or the function was stopped before it could save — is found again
   instead of a second one being made. Returns null when the provider could not
   be asked, so the caller can tell "none" from "don't know". */
export async function findClonesNamed(name) {
  if (!ELEVENLABS_API_KEY || !name) return null;
  const pick = (voices) => (voices || [])
    .filter(v => v && v.voice_id && v.name === name && (!v.category || v.category === 'cloned'))
    .map(v => ({ voice_id: v.voice_id, created: Number(v.created_at_unix) || 0 }))
    .sort((a, b) => b.created - a.created);
  try {
    const res = await callProvider(`${API_V2}/voices?search=${encodeURIComponent(name)}&page_size=100`, { method: 'GET' }, LOOKUP_TIMEOUT_MS);
    return pick((await res.json()).voices);
  } catch (err) {
    console.error('ElevenLabs voice lookup (v2) failed:', err.code, 'HTTP', err.status || '(no response)', err.detail || '');
  }
  try {
    const res = await callProvider('/voices', { method: 'GET' }, LOOKUP_TIMEOUT_MS);
    return pick((await res.json()).voices);
  } catch (err) {
    console.error('ElevenLabs voice lookup (v1) failed:', err.code, 'HTTP', err.status || '(no response)', err.detail || '');
    return null;
  }
}

/* Best effort: a voice left behind at the provider should never fail a request
   the person asked for. */
export async function deleteVoice(providerVoiceId) {
  if (!providerVoiceId || !ELEVENLABS_API_KEY) return;
  try {
    await callProvider(`/voices/${encodeURIComponent(providerVoiceId)}`, { method: 'DELETE' }, TTS_TIMEOUT_MS);
  } catch (err) {
    console.error('could not delete provider voice', providerVoiceId, err.code || err);
  }
}
