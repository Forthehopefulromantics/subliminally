// Word times through splitting and joining, and the follow-along's reading of them.
const assert = require('node:assert');
const F = require('../js/story-follow.js');
(async () => {
  const { splitNarration, wordTimes, joinWordTimes, mp3Seconds } = await import('../lib/long-narration.js');
  const story = 'I wake up early. The light is soft, and I am calm!\n\nToday I begin. ' + 'Every step feels easy and true. '.repeat(60);
  const flat = story.replace(/\s+/g, ' ').trim();
  const segs = splitNarration(flat);
  assert(segs.length > 1);
  const said = segs.map((text) => ({ text, seconds: text.length / 10, words: wordTimes({
    characters: [...text],
    character_start_times_seconds: [...text].map((_, i) => i / 10),
    character_end_times_seconds: [...text].map((_, i) => (i + 1) / 10),
  }) }));
  const words = joinWordTimes(said);
  assert.strictEqual(words.length, flat.split(' ').length, 'one time per word');
  const plan = F.schedule(F.layout(story), words, 0);
  assert.strictEqual(plan.words.map((w) => w.text).join(' '), flat, 'text is never altered');
  let before = 0;
  plan.words.forEach((w) => { assert(w.time >= before, 'times only move forward'); before = w.time; });
  assert.strictEqual(plan.sentences[1].words[0].text, 'The');
  assert.strictEqual(F.indexAt(plan.sentences, plan.sentences[2].time + 0.01), 2);
  assert.strictEqual(joinWordTimes([said[0], { ...said[1], words: null }]), null);
  assert.strictEqual(F.schedule(F.layout(story), null, 100).approximate, true);
  const frame = Buffer.alloc(417); frame.set([0xff, 0xfb, 0x90, 0x00]);
  assert(Math.abs(mp3Seconds(Buffer.concat([frame, frame])) - 2 * 1152 / 44100) < 1e-9);
  console.log('story follow: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
