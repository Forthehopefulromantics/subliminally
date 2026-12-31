const assert = require('node:assert/strict');
const VoiceSpeed = require('../js/voice-speed.js');

const sr = 44100, tone = new Float32Array(sr * 3);
for (let i = 0; i < tone.length; i++) tone[i] = 0.5 * Math.sin(2 * Math.PI * 220 * i / sr);
const pitch = (a) => { let n = 0; for (let i = 1; i < a.length; i++) if (a[i - 1] < 0 && a[i] >= 0) n++; return n / (a.length / sr); };

for (const speed of [0.7, 0.85, 1.15, 1.3]){
  const [out] = VoiceSpeed.stretch([tone], sr, speed);
  assert.equal(out.length, Math.round(tone.length / speed), 'length follows speed');
  const body = out.subarray(sr / 10, out.length - sr / 10);
  assert.ok(Math.abs(pitch(body) - 220) < 3, `pitch kept at ${speed}: ${pitch(body)}`);
  assert.ok(body.every(v => Math.abs(v) < 0.6), 'no clipping or blow-up');
}
const long = new Float32Array(sr * 600);
for (let i = 0; i < long.length; i++) long[i] = tone[i % tone.length];
const started = Date.now();
VoiceSpeed.stretch([long], sr, 0.85);
console.log(`voice-speed: all checks passed (10 minutes of audio in ${Date.now() - started} ms)`);
