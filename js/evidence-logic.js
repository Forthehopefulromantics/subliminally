/* evidence-logic.js — the rules of the Evidence Bank, with no page in them

   Part of Subliminally. Plain script, loaded before evidence.js. It touches
   neither the DOM nor the database, so Node can test every rule directly
   (scripts/evidence-bank-test.cjs).

   The rules that matter most are written down here once:
     - Withdrawing never removes anything. It only counts a view.
     - "Retrieval" is a search over the person's own entries. Nothing here
       writes, rewrites or invents an entry, and nothing leaves the device:
       there is no AI in this path. */
(function(root){
  'use strict';

  const EVIDENCE_CATEGORIES = [
    { key:'capability',     label:'Something I can do' },
    { key:'accomplishment', label:'Something I finished' },
    { key:'experience',     label:'Something I lived through' },
    { key:'growth',         label:'How I have grown' },
    { key:'moment',         label:'A moment that mattered' },
  ];
  const CATEGORY_KEYS = EVIDENCE_CATEGORIES.map(c => c.key);
  const MAX_TAGS = 12, MAX_TAG_LEN = 24, MAX_TITLE = 120, MAX_DESC = 4000, MAX_PROVES = 500;

  function normalizeTags(input){
    const raw = Array.isArray(input) ? input : String(input == null ? '' : input).split(/[,\n#]+/);
    const seen = new Set(), out = [];
    for (const t of raw){
      const tag = String(t).trim().toLowerCase().replace(/\s+/g, ' ').slice(0, MAX_TAG_LEN);
      if (!tag || seen.has(tag)) continue;
      seen.add(tag); out.push(tag);
      if (out.length >= MAX_TAGS) break;
    }
    return out;
  }

  /* A deposit, checked and cleaned. Returns { ok, errors, value } — value is the
     row to write, never the raw form. */
  function validateDeposit(d){
    const errors = [];
    const title = String((d && d.title) || '').trim();
    const description = String((d && d.description) || '').trim();
    const occurred_on = (d && d.occurred_on) || '';
    const category = (d && d.category) || 'moment';
    if (!title) errors.push('Give it a short title.');
    if (title.length > MAX_TITLE) errors.push(`Keep the title under ${MAX_TITLE} characters.`);
    const proves = String((d && d.proves) || '').trim();
    if (proves.length > MAX_PROVES) errors.push(`Keep "what this proves" under ${MAX_PROVES} characters.`);
    if (description.length > MAX_DESC) errors.push(`Keep the description under ${MAX_DESC} characters.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(occurred_on) || Number.isNaN(Date.parse(occurred_on))) errors.push('Choose a valid date.');
    if (!CATEGORY_KEYS.includes(category)) errors.push('Choose a category.');
    return {
      ok: errors.length === 0, errors,
      value: {
        title, description: description || null, proves: proves || null, occurred_on, category,
        tags: normalizeTags(d && d.tags),
        mandala_node_id: (d && d.mandala_node_id) || null,
        link_kind: (d && d.link_kind) || null,
        link_label: ((d && d.link_label) || '').trim().slice(0, 120) || null,
      },
    };
  }

  /* ---- what somebody types into Withdraw ----
     Words that carry no meaning for matching. */
  const STOP = new Set(('a an and are as at be been but by can could did do does for from had has have how i i\'ve ive i\'m im '
    + 'in is it its me my of on or remind show that the there this time to was were what when with you your evidence '
    + 'times thing things way come came far some something any anything').split(' '));
  /* A few plain-language bridges, so "hard things" also finds an entry written
     as "a difficult conversation". Deliberately small and readable: this is a
     convenience for matching, not an attempt to understand anyone. */
  const SYNONYMS = {
    hard: ['difficult','challenge','challenging','tough','struggle','overcame'],
    difficult: ['hard','challenge','tough'],
    consistent: ['consistency','daily','routine','habit','streak','kept','showed'],
    doubt: ['doubt','afraid','scared','fear','unsure','anxious','nervous','overcame'],
    'self-doubt': ['doubt','afraid','scared','fear','unsure','overcame'],
    progress: ['growth','grew','better','improved','learned'],
    grown: ['growth','grew','improved','learned'],
    goals: ['goal','achieved','finished','completed','milestone'],
    capable: ['capability','can','able','did','managed'],
  };
  const FAR_COME = /\bhow far\b/i;

  function queryTerms(query){
    const q = String(query || '').toLowerCase();
    const words = q.replace(/[^a-z0-9'\- ]+/g, ' ').split(/\s+/).filter(Boolean);
    const base = [];
    for (const w of words){
      const bare = w.replace(/^'+|'+$/g, '');
      if (!bare || STOP.has(bare)) continue;
      base.push(bare);
    }
    const all = new Set(base);
    base.forEach(w => (SYNONYMS[w] || []).forEach(s => all.add(s)));
    return { base, all: [...all], wantsGrowth: FAR_COME.test(q) };
  }

  function haystack(e){
    return [e.title, e.description, e.proves, (e.tags || []).join(' '), e.link_label].filter(Boolean).join(' ').toLowerCase();
  }

  /* Search the person's own entries.
     filters: { query, category, tag, mandala_node_id }.
     Returns a new array, best match first; with no query it is newest first.
     Never mutates, never drops anything from the bank itself. */
  function searchEvidence(entries, filters){
    const f = filters || {};
    let list = (entries || []).slice();
    if (f.category && f.category !== 'all') list = list.filter(e => e.category === f.category);
    if (f.tag) list = list.filter(e => (e.tags || []).includes(String(f.tag).toLowerCase()));
    if (f.mandala_node_id) list = list.filter(e => e.mandala_node_id === f.mandala_node_id);
    const byNewest = (a, b) => String(b.occurred_on).localeCompare(String(a.occurred_on)) || String(b.created_at || '').localeCompare(String(a.created_at || ''));
    const terms = queryTerms(f.query);
    if (!terms.all.length && !terms.wantsGrowth) return list.sort(byNewest);
    const scored = [];
    for (const e of list){
      const h = haystack(e); let score = 0;
      for (const t of terms.base) if (h.includes(t)) score += 3;
      for (const t of terms.all) if (!terms.base.includes(t) && h.includes(t)) score += 1;
      for (const t of terms.base) if ((e.tags || []).includes(t)) score += 2;
      if (terms.wantsGrowth && (e.category === 'growth' || e.category === 'accomplishment')) score += 2;
      if (score > 0) scored.push({ e, score });
    }
    return scored.sort((a, b) => b.score - a.score || byNewest(a.e, b.e)).map(x => x.e);
  }

  /* One entry at random, avoiding the one just shown when there is a choice. */
  function pickRandom(entries, opts){
    const o = opts || {}, rng = o.rng || Math.random;
    const pool = (entries || []).filter(e => e.id !== o.avoidId);
    const from = pool.length ? pool : (entries || []);
    return from.length ? from[Math.floor(rng() * from.length) % from.length] : null;
  }

  /* What a withdrawal changes: a count and a time. There is deliberately no
     path from here to a delete. */
  function withdrawalPatch(entry, nowIso){
    return { withdraw_count: ((entry && entry.withdraw_count) || 0) + 1, last_withdrawn_at: nowIso || new Date().toISOString() };
  }

  /* Ritual only. A lapsed plan keeps reading and deleting (the data is theirs);
     adding and editing need an active plan. `tier` is the normalized tier. */
  function evidenceAccess(tier){
    const paid = tier === 'ritual';
    return { canRead: true, canDelete: true, canCreate: paid, canEdit: paid, canUsePhotos: paid };
  }

  const PHOTO_MAX_BYTES = 8 * 1024 * 1024;
  const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
  function checkPhoto(file){
    if (!file) return { ok: true };
    if (!PHOTO_TYPES.includes(file.type)) return { ok: false, error: 'Use a JPG, PNG, WebP or HEIC image.' };
    if (file.size > PHOTO_MAX_BYTES) return { ok: false, error: 'That image is over 8 MB — choose a smaller one.' };
    return { ok: true };
  }
  /* Photos live under the person's own folder; the extension never comes from the
     file name, only from the checked type. */
  function photoPath(userId, id, type){
    const ext = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp', 'image/heic':'heic', 'image/heif':'heif' }[type] || 'jpg';
    return `${userId}/${id}.${ext}`;
  }

  const api = { EVIDENCE_CATEGORIES, CATEGORY_KEYS, normalizeTags, validateDeposit, queryTerms, searchEvidence,
    pickRandom, withdrawalPatch, evidenceAccess, checkPhoto, photoPath };
  root.EvidenceLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
