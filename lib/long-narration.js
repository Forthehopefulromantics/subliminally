// Long text (a story, a letter) is read in segments and handed back as one clip.
//
// The text is only ever cut, never edited: joining the segments with a space
// gives back exactly what came in.

export const SEGMENT_CHARS = 900;
export const MAX_STORY_CHARS = 10000;
export const MAX_STORY_WORDS = 1500;

export function wordCount(text) {
  const t = String(text || '').trim();
  return t ? t.split(/\s+/).length : 0;
}

/* Cuts at the last sentence end that fits, then the last comma or dash, then the
   last space, and only mid-word when there is no space at all. `text` is already
   whitespace-normalised. */
export function splitNarration(text, max = SEGMENT_CHARS) {
  const out = [];
  let rest = String(text || '').trim();
  const lastEnd = (s, re) => {
    let end = 0;
    for (const m of s.matchAll(re)) end = m.index + m[0].length;
    return end;
  };
  while (rest.length > max) {
    // One past the limit, so a boundary that falls exactly on it is seen.
    const window = rest.slice(0, max + 1);
    const fits = (n) => n > 0 && n <= max;
    let cut = [/[.!?…]["'”’)]*(?=\s)/g, /[,;:—](?=\s)/g]
      .map((re) => lastEnd(window, re)).find(fits);
    if (!cut) cut = window.lastIndexOf(' ');
    if (!fits(cut)) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/* MP3 files can be joined frame to frame, but each one may open with an ID3 tag
   and a Xing/Info frame stating its own length. Left in, a player can believe
   the whole narration is as long as its first segment. */
function audioFrames(bytes) {
  let start = 0;
  if (bytes.length > 10 && bytes.toString('latin1', 0, 3) === 'ID3') {
    start = 10 + ((bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9]);
  }
  let end = bytes.length;
  if (end - start > 128 && bytes.toString('latin1', end - 128, end - 125) === 'TAG') end -= 128;
  const b = bytes.subarray(start, end);
  // MPEG layer III frame header: its length follows from bitrate and sample rate.
  if (b.length > 4 && b[0] === 0xff && (b[1] & 0xe6) === 0xe2) {
    const mpeg1 = (b[1] & 0x18) === 0x18;
    const kbps = (mpeg1
      ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
      : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[b[2] >> 4];
    const base = [44100, 48000, 32000][(b[2] >> 2) & 3];
    const rate = mpeg1 ? base : (b[1] & 0x08 ? base / 2 : base / 4);
    if (kbps && base) {
      const length = Math.floor(((mpeg1 ? 144000 : 72000) * kbps) / rate) + ((b[2] >> 1) & 1);
      const head = b.toString('latin1', 0, Math.min(length, 64));
      if (head.includes('Xing') || head.includes('Info')) return b.subarray(length);
    }
  }
  return b;
}

export function joinMp3(parts) {
  return parts.length === 1 ? parts[0] : Buffer.concat(parts.map(audioFrames));
}
