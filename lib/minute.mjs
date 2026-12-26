// Only bundled, fictional data. The walkthrough never opens the live step store.
import { chapters, clamp, questions } from "./tour.mjs";
import { workoutAt } from "./workout.mjs";
export const duration = 60;
export const scenes = [
  { at: 0, name: "Workout", title: "Start with a short walk." },
  { at: 12, name: "Family", title: "Two walks unlock one story." },
  { at: 22, name: "Voice", title: "Hear the exact moment." },
  { at: 39, name: "Report", title: "Did we walk more often?" },
  { at: 49, name: "Letter", title: "A reason to walk tomorrow." },
];

export const questionTime = [22.3, 31.4];

export function minuteAt(t, minutes = 5) {
  const seconds = Number.isFinite(t) ? clamp(t, 0, duration) : 0;
  const scene = scenes.reduce(
    (found, s, i) => (seconds >= s.at ? i : found),
    0,
  );
  // Keep the first cue visible long enough for each pre-recorded translation.
  const progress =
    seconds < 4
      ? seconds / 20
      : seconds < 9
        ? 0.2 + ((seconds - 4) * 0.6) / 5
        : 0.8 + clamp((seconds - 9) / 3) * 0.2;
  const total = workoutAt(minutes, 0).total;
  const part = workoutAt(minutes, Math.floor(total * progress + 1e-6));
  // The sender has finished the workout. A relative joins later, on their own time.
  const own = Math.floor((total / 60) * 100 * progress);
  const other = Math.floor(500 * clamp((seconds - 12) / 6.5));
  return {
    seconds,
    scene,
    part,
    own,
    other,
    unlocked: own >= 500 && other >= 500,
    question: seconds < questionTime[1] ? 0 : 1,
    complete: seconds === duration,
  };
}

// Explore the unlock on a separate, temporary copy of the tour counters.
export function lastStep(moment, taken) {
  const other = taken ? 500 : 499;
  return { ...moment, other, unlocked: moment.own >= 500 && other >= 500 };
}

/** @typedef {{firstEnd:number, ask1Seconds:number, ask2Seconds:number}} StoryTiming */

/** @param {StoryTiming | null} story */
export function answerBounds(length, question, story) {
  if (!story) return questions[question];
  return question
    ? { first: story.firstEnd + 1, last: length - 1 }
    : { first: 0, last: story.firstEnd };
}

/**
 * @param {{start:number,end:number}[]} words
 * @param {number} warmSeconds
 * @param {StoryTiming | null} [story]
 */
export function minuteAudio(words, warmSeconds, story = null) {
  // Use real prompt durations and the split in this recording. English keeps
  // the original bilingual timing, including its longer pause before reply 2.
  const clips = questionTime.flatMap((at, i) => {
    const { first, last } = answerBounds(words.length, i, story);
    const offset = words[first].start;
    const duration = story
      ? i
        ? story.ask2Seconds
        : story.ask1Seconds
      : i
        ? 3.1
        : 3;
    const delay = story ? duration + 0.2 : questions[i].at - chapters[i + 1].at;
    return [
      { file: i ? "q2" : "q1", at, offset: 0, duration },
      {
        file: "original",
        at: at + delay,
        offset,
        duration: words[last].end - offset,
      },
    ];
  });
  return [
    { file: "warm", at: 0.18, offset: 0, duration: Math.min(3.8, warmSeconds) },
    ...clips,
  ];
}
