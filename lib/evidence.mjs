// Ignore punctuation and spacing, but keep Tamil vowel signs and other marks.
function compact(text) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

export function eligible(memory) {
  const { locale, clip, words, transcript } = memory;
  if (
    !clip ||
    !["ta-IN", "mixed"].includes(locale) ||
    !words?.length ||
    words.length > 200 ||
    !/\p{Script=Tamil}/u.test(transcript)
  )
    return false;
  const duration = (clip.size - 44) / 32000;
  return (
    words.every(
      ({ text, start, end }, i) =>
        text.trim() &&
        text.length <= 150 &&
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start >= 0 &&
        start < duration &&
        end > start &&
        end <= duration + 0.1 &&
        (!i || start >= words[i - 1].end),
    ) && compact(words.map((w) => w.text).join("")) === compact(transcript)
  );
}

// A quote must identify one unambiguous sequence of whole words.
export function locate(words, quote) {
  const target = compact(quote);
  if (!target) return null;
  const tokens = words.map(compact);
  let match = null;
  for (let first = 0; first < tokens.length; first++) {
    if (!tokens[first]) continue;
    let part = "";
    for (let last = first; last < tokens.length; last++) {
      part += tokens[last];
      if (part === target) {
        if (match) return null;
        match = { first, last };
        break;
      }
      if (!target.startsWith(part)) break;
    }
  }
  return match;
}

export async function excerpt(clip, words, first, last) {
  const invalid = new Error(
    "This passage has unreliable timing. Try a different recording.",
  );
  if (
    !Number.isInteger(first) ||
    !Number.isInteger(last) ||
    first < 0 ||
    last < first ||
    last >= words.length
  )
    throw invalid;
  const buffer = await clip.arrayBuffer();
  const header = new DataView(buffer.slice(0, 44));
  if (
    buffer.byteLength < 44 ||
    buffer.byteLength % 2 ||
    header.getUint32(0) !== 0x52494646 ||
    header.getUint32(8) !== 0x57415645 ||
    header.getUint32(20, true) !== 65537 ||
    header.getUint32(24, true) !== 16000 ||
    header.getUint16(34, true) !== 16 ||
    header.getUint32(36) !== 0x64617461 ||
    header.getUint32(40, true) !== buffer.byteLength - 44
  )
    throw invalid;
  const samples = new Int16Array(buffer, 44);
  const from = Math.round(words[first].start * 16000);
  const until = Math.round(words[last].end * 16000);
  if (!(
    from >= 0 &&
    until > from &&
    until <= samples.length + 1600 &&
    from < samples.length
  ))
    throw invalid;
  const to = Math.min(samples.length, until);
  const bytes = 2 * (to - from);
  header.setUint32(4, 36 + bytes, true);
  header.setUint32(40, bytes, true);
  // Keep the original PCM bytes. A bounded WAV also stops precisely on mobile.
  const audio = new Blob([header, clip.slice(44 + 2 * from, 44 + 2 * to)], {
    type: "audio/wav",
  });
  const peaks = Array.from({ length: 112 }, (_, i) => {
    let peak = 0;
    for (
      let j = Math.floor((i * samples.length) / 112);
      j < ((i + 1) * samples.length) / 112;
      j++
    )
      peak = Math.max(peak, Math.abs(samples[j]));
    return Math.sqrt(peak / 32768);
  });
  return {
    audio,
    start: from / 16000,
    end: to / 16000,
    duration: samples.length / 16000,
    peaks,
  };
}
