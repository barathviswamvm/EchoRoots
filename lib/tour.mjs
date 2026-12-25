// The tour reads only bundled fixtures. Its clock and steps never touch walk state.
export const lengthSeconds = 30;
export const chapters = [
  { at: 0, title: "Two walks" },
  { at: 6, title: "Ask in English" },
  { at: 14.5, title: "Follow up" },
  { at: 20.8, title: "Sunday Letter" },
  { at: 25.6, title: "Next walk" },
];
export const questions = [
  {
    text: "Where did she walk as a child?",
    translation:
      "When I was little, I walked to the riverbank with Grandma every day.",
    first: 0,
    last: 9,
    at: 9.25,
  },
  {
    text: "And what did she pick on the way?",
    translation: "We picked jasmine on the way.",
    first: 10,
    last: 13,
    at: 17.9,
  },
];
export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export function sceneAt(seconds) {
  let index = 0;
  for (let i = 1; i < chapters.length; i++)
    if (seconds >= chapters[i].at) index = i;
  return index;
}
export function walkAt(seconds) {
  const steps = (start) => Math.floor(500 * clamp((seconds - start) / 2.4));
  return [steps(0.15), steps(2.9)];
}
/** @param {{start:number,end:number}[]} words */
export function timeline(words) {
  return questions.flatMap(({ first, last, at }, i) => {
    const from = words[first].start;
    return [
      {
        file: i === 0 ? "q1" : "q2",
        at: chapters[i + 1].at,
        offset: 0,
        duration: i === 0 ? 3 : 3.1,
      },
      { file: "original", at, offset: from, duration: words[last].end - from },
    ];
  });
}
// Resume/seek by shortening just the current excerpt. Never let later words leak.
/** @param {ReturnType<typeof timeline>} cues */
export function remainingClips(cues, seconds) {
  return cues
    .filter((clip) => clip.at + clip.duration > seconds)
    .map((clip) => {
      const elapsed = Math.max(0, seconds - clip.at);
      return {
        file: clip.file,
        delay: Math.max(0, clip.at - seconds),
        offset: clip.offset + elapsed,
        duration: clip.duration - elapsed,
      };
    });
}
export function peaks(samples, count = 78) {
  return Array.from({ length: count }, (_, i) => {
    let top = 0;
    for (
      let j = Math.floor((samples.length * i) / count);
      j < Math.floor((samples.length * (i + 1)) / count);
      j++
    )
      top = Math.max(top, Math.abs(samples[j]));
    return Math.sqrt(top);
  });
}
