import assert from 'node:assert/strict';
import { splitNarration, joinMp3, SEGMENT_CHARS } from '../lib/long-narration.js';

for (const words of [500, 1500]) {
  const story = Array.from({ length: words }, (_, i) => (i % 13 === 12 ? 'home.' : 'light')).join(' ');
  const parts = splitNarration(story);
  assert.equal(parts.join(' '), story, 'no text lost or changed');
  assert.ok(parts.every((p) => p.length <= SEGMENT_CHARS), 'segments fit');
  assert.ok(parts.slice(0, -1).every((p) => p.endsWith('.')), 'cut at sentence ends');
}
assert.deepEqual(splitNarration('I am here.'), ['I am here.']);
const noSpaces = 'a'.repeat(2000);
assert.equal(splitNarration(noSpaces).join(''), noSpaces);

// MPEG1 layer III, 128 kbps, 44.1 kHz: 417-byte frames.
const frame = (mark) => { const f = Buffer.alloc(417); f.set([0xff, 0xfb, 0x90, 0x00]); if (mark) f.write(mark, 36); return f; };
const id3 = Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 2, 0, 0]);
const file = Buffer.concat([id3, frame('Info'), frame()]);
assert.equal(joinMp3([file, file]).length, 417 * 2, 'tags and length headers removed');
console.log('long-narration: all checks passed');
