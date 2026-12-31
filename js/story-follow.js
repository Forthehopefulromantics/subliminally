/* Follow-along text for a story. It keeps no clock: every tick it asks the voice
   where it is (seconds into the take at normal speed) and paints that. */
(function (root) {
  'use strict';

  const clean = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const timings = new Map();   // story text -> [[charOffset, startMs, endMs]]

  function remember(text, words) { if (words && words.length) timings.set(clean(text), words); }
  function wordsFor(text) { return timings.get(clean(text)) || null; }

  /* The story as paragraphs of sentences of words, each word with its offset in
     the normalised text, which is what the voice was given. */
  function layout(text) {
    let offset = 0;
    return String(text || '').split(/\n\s*\n/).map(clean).filter(Boolean).map((para) => {
      const sentences = para.match(/[^.!?…]+(?:[.!?…]+["'”’)]*(?=\s|$)|$)|[.!?…]+/g) || [para];
      let at = 0;
      const out = sentences.map((raw) => {
        const s = raw.trim();
        const from = para.indexOf(s, at);
        at = from + s.length;
        let w = from;
        return { start: offset + from, end: offset + at, words: s.split(' ').map((word) => {
          const item = { text: word, offset: para.indexOf(word, w) + offset };
          w = item.offset - offset + word.length;
          return item;
        }) };
      }).filter((s) => s.end > s.start);
      offset += para.length + 1;
      return out;
    });
  }

  /* When each sentence and word is spoken. With the voice's own timestamps this
     is exact; without them (older audio) it is shared out by length. */
  function schedule(paragraphs, words, seconds) {
    const sentences = [].concat(...paragraphs);
    const total = sentences.length ? sentences[sentences.length - 1].end : 0;
    const all = [].concat(...sentences.map((s) => s.words));
    if (words) {
      let i = 0;
      all.forEach((w) => {
        while (i < words.length - 1 && words[i + 1][0] <= w.offset) i++;
        w.time = words[i][1] / 1000;
      });
    } else {
      all.forEach((w) => { w.time = total ? (w.offset / total) * (seconds || 0) : 0; });
    }
    sentences.forEach((s) => { s.time = s.words.length ? s.words[0].time : 0; });
    return { sentences, words: all, approximate: !words };
  }

  function indexAt(items, t) {
    let lo = 0, hi = items.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (items[mid].time <= t + 0.02) { found = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return found;
  }

  let view = null;   // { box, note, plan, sentence, word, seconds, clock, touched }

  function mount(box, note, text, clock) {
    const paragraphs = layout(text);
    const seconds = clock.duration();
    const plan = schedule(paragraphs, wordsFor(text), seconds);
    box.textContent = '';
    paragraphs.forEach((sentences) => {
      const p = document.createElement('p');
      sentences.forEach((s) => {
        const span = document.createElement('span');
        span.className = 'story-sentence';
        span.setAttribute('role', 'button');
        span.tabIndex = 0;
        s.words.forEach((w) => {
          const el = document.createElement('span');
          el.textContent = w.text;
          w.el = el;
          span.appendChild(el);
          span.appendChild(document.createTextNode(' '));
        });
        const go = () => { clock.seek(s.time); view && (view.touched = 0); tick(clock); };
        span.addEventListener('click', go);
        span.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
        s.el = span;
        p.appendChild(span);
      });
      box.appendChild(p);
    });
    if (note) note.hidden = !plan.approximate;
    view = { box, plan, text, sentence: -1, word: -1, touched: 0 };
    if (!box.dataset.bound) {
      box.dataset.bound = '1';
      ['wheel', 'touchstart', 'touchmove'].forEach((ev) =>
        box.addEventListener(ev, () => { if (view) view.touched = Date.now(); }, { passive: true }));
    }
  }

  function tick(clock) {
    if (!view) return;
    const { sentences, words } = view.plan;
    const t = clock.position();
    const s = indexAt(sentences, t), w = indexAt(words, t);
    if (w !== view.word) {
      if (words[view.word]) words[view.word].el.classList.remove('now');
      // Without real timestamps a lit word would be a guess.
      if (words[w] && !view.plan.approximate) words[w].el.classList.add('now');
      view.word = w;
    }
    if (s !== view.sentence) {
      if (sentences[view.sentence]) sentences[view.sentence].el.classList.remove('active');
      view.sentence = s;
      const el = sentences[s] && sentences[s].el;
      if (!el) return;
      el.classList.add('active');
      if (Date.now() - view.touched > 4000 && view.box.clientHeight) {
        const top = el.offsetTop - (view.box.clientHeight - el.offsetHeight) / 2;
        view.box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }
  }

  function unmount() { view = null; }
  const mounted = (text) => !!view && view.text === text;

  const api = { remember, wordsFor, layout, schedule, indexAt, mount, tick, unmount, mounted };
  root.StoryFollow = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
