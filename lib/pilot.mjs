import { z } from "zod";
import { dateAt } from "./seven-days.mjs";
const seconds = z.number().int().nonnegative().nullable();
export const trial = z.strictObject({
  started: z.number().int().positive(),
  date: z.iso.date(),
  paired: seconds,
  walking: seconds,
  heard: seconds,
  playbackStep: seconds.optional(),
  unlockedAt: z.number().int().min(0).max(50000).optional(),
  stopped: seconds,
  startCount: z.number().int().nonnegative(),
  phone: z.number().int().nonnegative(),
  manual: z.number().int().min(1).max(99999).nullable(),
  returned: z.boolean(),
});
export function observe(
  run,
  { day, paired, walking, heard, unlockedAt, steps, now, stop, manual },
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
    ...(heard && run.heard == null
      ? {
          playbackStep: steps,
          ...(Number.isSafeInteger(unlockedAt) &&
          unlockedAt >= 0 &&
          unlockedAt <= Math.min(50000, steps)
            ? { unlockedAt }
            : {}),
        }
      : {}),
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
    ...(Number.isSafeInteger(trialRun.playbackStep)
      ? { firstPlaybackStep: trialRun.playbackStep }
      : {}),
    ...(trialRun.unlockedAt !== undefined
      ? { unlockStep: trialRun.unlockedAt }
      : {}),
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

// A report carries no identifying data. A reader cannot establish who created it.
export const fieldReport = z
  .strictObject({
    format: z.literal("amma-field-v1"),
    lang: z.enum([
      "en",
      "ta",
      "hi",
      "kn",
      "ml",
      "or",
      "te",
      "pa",
      "gu",
      "mr",
      "bn",
    ]),
    pairVisibleSec: seconds,
    trackingStartedSec: seconds,
    firstIncomingPlaybackSec: seconds,
    unlockStep: z.number().int().min(0).max(50000).optional(),
    firstPlaybackStep: z.number().int().nonnegative().optional(),
    elapsedSec: z.number().int().nonnegative(),
    manualSteps: z.number().int().min(1).max(99999).nullable(),
    deviceStepDelta: z.number().int().nonnegative(),
    nextDayWalkingObserved: z.boolean(),
  })
  .refine(
    (r) =>
      r.unlockStep === undefined ||
      (r.firstPlaybackStep !== undefined &&
        r.firstPlaybackStep >= r.unlockStep),
  )
  .refine(
    (r) =>
      r.firstPlaybackStep === undefined || r.firstIncomingPlaybackSec !== null,
  )
  .refine((r) =>
    [r.pairVisibleSec, r.trackingStartedSec, r.firstIncomingPlaybackSec].every(
      (t) => t === null || t <= r.elapsedSec,
    ),
  );
export function compareWalks(files) {
  const rows = z.array(fieldReport).length(2).parse(files);
  if (JSON.stringify(rows[0]) === JSON.stringify(rows[1]))
    throw new Error("Duplicate report");
  return rows.map((row) => ({
    ...row,
    count: compareCounts(row.deviceStepDelta, row.manualSteps),
  }));
}
