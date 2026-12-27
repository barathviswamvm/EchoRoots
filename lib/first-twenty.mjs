import { createStepCheck } from "./device-check.mjs";

export const goal = 20;
export const halfway = goal / 2;
export const demoTick = 500;

// This short introduction owns its detector. It has no access to saved walks,
// real family notes or daily activity. A demo and a sensor run never mix.
export function createTwenty(mode, now) {
  if (mode !== "sensor" && mode !== "demo")
    throw new RangeError("Unknown mode");
  const sensor = mode === "sensor" ? createStepCheck(now) : null;
  let steps = 0;
  let stopped = false;

  return (time, event) => {
    if (stopped) return null;
    // Check before reading so the first event after a dropout cannot mask it.
    const state = sensor?.status(time);
    if (state === "signal" || state === "timeout") {
      stopped = true;
      return { issue: state, steps, unlock: false };
    }
    let count;
    if (sensor) {
      const firstReading = event && sensor.read(event, time) === "ready";
      if (firstReading) sensor.start(time);
      // finish() samples a count without mutating the detector.
      count = sensor.finish(time);
      if (count === null || (count === steps && !firstReading)) return null;
    } else {
      if (event) return null;
      count = steps + 1;
    }
    // The detector can return three steps at once after a pause.
    const unlock = steps < halfway && count >= halfway;
    steps = Math.min(count, goal);
    stopped = steps === goal;
    return { issue: null, steps, unlock };
  };
}
