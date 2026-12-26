// Only bundled, fictional data. The walkthrough never opens the live step store.
import { chapters, clamp, questions, timeline } from "./tour.mjs";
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

// Source spans come from the same timestamped transcript as the full story.
export function minuteAudio(words, warmSeconds) {
  const clips = timeline(words).map((cue, i) => {
    const n = Math.floor(i / 2);
    const gap = questions[n].at - chapters[n + 1].at;
    return { ...cue, at: questionTime[n] + (i % 2 === 1 ? gap : 0) };
  });
  return [
    { file: "warm", at: 0.18, offset: 0, duration: Math.min(3.8, warmSeconds) },
    ...clips,
  ];
}
