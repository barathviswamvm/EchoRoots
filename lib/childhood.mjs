import { motifs } from "./journey.mjs";
// Only source word timestamps can define a stop. Neither a model response nor
// the readable transcript supplies new words, time ranges or media URLs.
export function passages(words) {
  if (!Array.isArray(words)) return [];
  const parts = [];
  let start = 0,
    prev = 0,
    text = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (
      !w ||
      !Number.isFinite(w.start) ||
      !Number.isFinite(w.end) ||
      w.start < 0 ||
      w.start < prev - 0.08 ||
      w.end <= w.start ||
      w.end > 3600 ||
      typeof w.text !== "string" ||
      !w.text.trim()
    )
      return [];
    if (!text.length) start = w.start;
    text.push(w.text.trim());
    prev = w.end;
    if (
      i === words.length - 1 ||
      /[.?!।…]["’”']?$/u.test(w.text.trim()) ||
      words[i + 1]?.start - w.end > 0.62 ||
      w.end - start >= 12
    ) {
      parts.push({ start, end: w.end, text: text.join(" ") });
      text = [];
    }
  }
  return parts;
}
export function validStops(input, n) {
  if (!Array.isArray(input) || input.length !== Math.min(3, n) || !n)
    return null;
  const seen = new Set();
  const ordered = [];
  for (const x of input) {
    if (
      !x ||
      !Number.isSafeInteger(x.index) ||
      x.index < 0 ||
      x.index >= n ||
      seen.has(x.index) ||
      typeof x.motif !== "string" ||
      !Object.hasOwn(motifs, x.motif)
    )
      return null;
    seen.add(x.index);
    ordered.push({ index: x.index, motif: x.motif });
  }
  return ordered.sort((a, b) => a.index - b.index);
}
export function routeSteps(n, goal) {
  if (!Number.isInteger(goal) || goal < 50 || goal > 50000) return [];
  return n === 1
    ? [Math.ceil(goal / 2)]
    : n === 2
      ? [0, Math.ceil(goal / 2)]
      : n === 3
        ? [0, Math.ceil(goal / 2), goal]
        : [];
}
export function localStops(n) {
  const indexes =
    n > 2
      ? [0, Math.floor((n - 1) / 2), n - 1]
      : n === 2
        ? [0, 1]
        : n === 1
          ? [0]
          : [];
  return indexes.map((index, i) => ({
    index,
    motif: ["village", "hills", "river"][i],
  }));
}
