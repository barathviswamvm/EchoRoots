import { z } from "zod";
import { dateAt } from "./seven-days.mjs";
const seconds = z.number().int().nonnegative().nullable();
export const trial = z.strictObject({
  started: z.number().int().positive(),
  date: z.iso.date(),
  paired: seconds,
  walking: seconds,
  heard: seconds,
  stopped: seconds,
  startCount: z.number().int().nonnegative(),
  phone: z.number().int().nonnegative(),
  manual: z.number().int().min(1).max(99999).nullable(),
  returned: z.boolean(),
});
export function observe(
  run,
  { day, paired, walking, heard, steps, now, stop, manual },
) {
  const elapsed = Math.max(0, Math.round((now - run.started) / 1000));
  if (day !== run.date || run.stopped !== null) {
    if (day === dateAt(run.date, 1) && walking && steps > 0 && !run.returned)
      return { ...run, returned: true };
    return run;
  }
  const next = {
    ...run,
    paired: run.paired ?? (paired ? elapsed : null),
    walking: run.walking ?? (walking ? elapsed : null),
    heard: run.heard ?? (heard ? elapsed : null),
    phone: Math.max(0, steps - run.startCount),
    stopped: stop ? elapsed : null,
    manual: stop ? manual : null,
  };
  return trial.parse(next);
}
// No wall-clock time, date, pair identifiers, paths, device IDs, audio or names.
export function exportTrial(trialRun, lang) {
  const { paired, walking, heard, phone, manual, stopped, returned } =
    trial.parse(trialRun);
  return {
    format: "amma-field-v1",
    lang,
    pairVisibleSec: paired,
    trackingStartedSec: walking,
    firstIncomingPlaybackSec: heard,
    elapsedSec: stopped,
    manualSteps: manual,
    deviceStepDelta: phone,
    nextDayWalkingObserved: returned,
  };
}

// Manual counting is a reference supplied by the walker. No threshold turns
// a simulated session into evidence of accuracy on real devices.
export function compareCounts(device, manual) {
  if (
    !Number.isSafeInteger(manual) ||
    manual < 1 ||
    !Number.isSafeInteger(device) ||
    device < 0
  )
    return null;
  return { difference: device - manual, relative: (device - manual) / manual };
}
