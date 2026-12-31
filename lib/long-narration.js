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

/* How long a piece plays for, counted frame by frame, so the next piece's
   word times can be moved along by exactly that much. */
export function mp3Seconds(bytes) {
  const b = audioFrames(bytes);
  let at = 0, seconds = 0;
  while (at + 4 <= b.length && b[at] === 0xff && (b[at + 1] & 0xe6) === 0xe2) {
    const mpeg1 = (b[at + 1] & 0x18) === 0x18;
    const kbps = (mpeg1
      ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
      : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[b[at + 2] >> 4];
    const base = [44100, 48000, 32000][(b[at + 2] >> 2) & 3];
    if (!kbps || !base) break;
    const rate = mpeg1 ? base : (b[at + 1] & 0x08 ? base / 2 : base / 4);
    at += Math.floor(((mpeg1 ? 144000 : 72000) * kbps) / rate) + ((b[at + 2] >> 1) & 1);
    seconds += (mpeg1 ? 1152 : 576) / rate;
  }
  return seconds;
}

/* Character times -> one [offset, startMs, endMs] per word. */
export function wordTimes(alignment) {
  const chars = alignment && alignment.characters;
  const starts = alignment && alignment.character_start_times_seconds;
  const ends = alignment && alignment.character_end_times_seconds;
  if (!chars || !starts || !ends) return null;
  const words = [];
  let offset = 0, open = null;
  chars.forEach((c, i) => {
    if (/\s/.test(c)) open = null;
    else if (!open) { open = [offset, Math.round(starts[i] * 1000), Math.round(ends[i] * 1000)]; words.push(open); }
    else open[2] = Math.round(ends[i] * 1000);
    offset += c.length;
  });
  return words;
}

/* Segment word times -> times in the joined story. Null if any segment has
   none: half a story in step is worse than saying it is approximate. */
export function joinWordTimes(segments) {
  const out = [];
  let chars = 0, ms = 0;
  for (const s of segments) {
    if (!s.words) return null;
    s.words.forEach(([o, a, b]) => out.push([o + chars, Math.round(a + ms), Math.round(b + ms)]));
    chars += s.text.length + 1;
    ms += s.seconds * 1000;
  }
  return out;
}

export function joinMp3(parts) {
  return parts.length === 1 ? parts[0] : Buffer.concat(parts.map(audioFrames));
}
