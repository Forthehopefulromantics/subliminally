/* Voice speed: faster or slower at the same pitch, done on the device from audio
   already in hand. Nothing here reaches /api/tts, so changing it costs nothing. */
const VoiceSpeed = (() => {
  const MIN = 70, MAX = 130;
  let rate = 1;
  const live = new Set();          // voices sounding now: each re-times itself

  /* WSOLA: overlapping 40 ms windows are laid down at a fixed step while being
     read from the source `speed` times as far apart. Each is nudged to where it
     best continues the last one, which is what keeps speech from warbling. */
  function stretch(channels, sampleRate, speed){
    const size = Math.round(sampleRate * 0.04) & ~1, hop = size / 2;
    const reach = Math.round(sampleRate * 0.01);
    const input = channels[0], length = input.length;
    const outLength = Math.max(1, Math.round(length / speed));
    const out = channels.map(() => new Float32Array(outLength));
    if (length < size * 2){
      channels.forEach((c, n) => { for (let i = 0; i < outLength; i++) out[n][i] = c[Math.min(length - 1, Math.floor(i * speed))]; });
      return out;
    }
    const fade = new Float32Array(size);
    for (let i = 0; i < size; i++) fade[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / size);
    const last = length - size;
    const match = (a, b) => {
      let dot = 0, energy = 1e-9;
      for (let i = 0; i < hop; i += 8){ dot += input[a + i] * input[b + i]; energy += input[b + i] * input[b + i]; }
      return dot / Math.sqrt(energy);
    };
    let from = 0;
    for (let k = 0, at = 0; at < outLength; k++, at += hop){
      if (k){
        const ideal = Math.min(last, Math.round(k * hop * speed));
        const next = Math.min(last, from + hop);
        let best = ideal, score = -Infinity;
        const search = (lo, hi, step) => {
          for (let p = Math.max(0, lo); p <= Math.min(last, hi); p += step){
            const s = match(next, p);
            if (s > score){ score = s; best = p; }
          }
        };
        search(ideal - reach, ideal + reach, 4);
        search(best - 3, best + 3, 1);
        from = best;
      }
      for (let n = 0; n < channels.length; n++){
        const c = channels[n], o = out[n];
        for (let i = 0; i < size && at + i < outLength; i++) o[at + i] += c[from + i] * (k || i >= hop ? fade[i] : 1);
      }
    }
    return out;
  }

  /* The clip's audio at the current speed, made once per speed. */
  function buffer(ctx, clip){
    if (rate === 1) return clip.buffer;
    if (clip.stretched && clip.stretched.rate === rate) return clip.stretched.buffer;
    const source = clip.buffer;
    const channels = Array.from({ length: source.numberOfChannels }, (_, n) => source.getChannelData(n));
    const made = stretch(channels, source.sampleRate, rate);
    const result = ctx.createBuffer(made.length, made[0].length, source.sampleRate);
    made.forEach((c, n) => result.getChannelData(n).set(c));
    clip.stretched = { rate, buffer: result };
    return result;
  }

  function paint(percent){
    const slider = document.getElementById('voiceSpeed'), readout = document.getElementById('voiceSpeedVal');
    if (slider) slider.value = percent;
    if (readout) readout.textContent = (percent / 100).toFixed(2) + '×';
  }
  /* `percent` is 70 to 130. Anything else, including a subliminal saved before
     this existed, is normal speed. */
  function set(percent){
    const value = Number.isFinite(Number(percent)) && percent !== null && percent !== undefined
      ? Math.max(MIN, Math.min(MAX, Math.round(Number(percent)))) : 100;
    paint(value);
    if (value / 100 === rate) return;
    rate = value / 100;
    live.forEach(retune => retune());
  }

  return { set, paint, stretch, buffer, live, rate: () => rate, percent: () => Math.round(rate * 100) };
})();
if (typeof module !== 'undefined') module.exports = VoiceSpeed;
