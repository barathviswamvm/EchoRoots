import { z } from "zod";
import { dateAt } from "./seven-days.mjs";
const seconds = z.number().int().nonnegative().nullable();
export const trial = z.strictObject({
  startGoal: z.number().int().min(50).max(50000).optional(),
  aided: z.boolean().optional(),
  imported: z.boolean().optional(),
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
    ...(trialRun.aided === undefined ? {} : { pairingHelp: trialRun.aided }),
    ...(trialRun.imported ? { includedImport: true } : {}),
    ...(trialRun.startGoal !== undefined &&
    trialRun.startCount < trialRun.startGoal &&
    !trialRun.imported &&
    walking !== null
      ? { goalReached: trialRun.startCount + phone >= trialRun.startGoal }
      : {}),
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
    pairingHelp: z.boolean().optional(),
    goalReached: z.boolean().optional(),
    includedImport: z.boolean().optional(),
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

// Pair membership is confirmed by the tester, never inferred from language or time.
export function fieldStudy(groups) {
  if (!Array.isArray(groups) || !groups.length || groups.length > 3)
    throw Error();
  const pairs = groups.map((pair) =>
    z.array(fieldReport).length(2).parse(pair),
  );
  const all = pairs.flat();
  if (
    all.some((f) => f.includedImport) ||
    new Set(all.map((f) => JSON.stringify(f))).size !== all.length
  )
    throw Error("Duplicate or imported counts");
  const newPairs = pairs.filter((pair) =>
    pair.every((f) => f.pairingHelp !== undefined),
  );
  const goals = pairs.filter((pair) =>
    pair.every((f) => f.goalReached !== undefined),
  );
  const played = all.filter(
    (f) => f.unlockStep !== undefined && f.firstPlaybackStep !== undefined,
  );
  const counted = all.filter((f) => f.manualSteps !== null);
  return {
    pairs: pairs.length,
    phones: all.length,
    unaided: [
      newPairs.filter((pair) =>
        pair.every((f) => f.pairVisibleSec !== null && !f.pairingHelp),
      ).length,
      newPairs.length,
    ],
    finished: [
      goals.filter((pair) => pair.every((f) => f.goalReached)).length,
      goals.length,
    ],
    onStep: [
      played.filter((f) => f.unlockStep === f.firstPlaybackStep).length,
      played.length,
    ],
    meanAbsoluteError: counted.length
      ? Math.round(
          (counted.reduce(
            (n, f) => n + Math.abs(f.deviceStepDelta - f.manualSteps),
            0,
          ) *
            10) /
            counted.length,
        ) / 10
      : null,
    counted: counted.length,
    nextDayObserved: all.filter((f) => f.nextDayWalkingObserved).length,
  };
}

// A read-only rehearsal. Only summary counts leave this function, so the
// example cannot be selected as a phone export or enter the real worksheet.
export function rehearsal() {
  const rows = ["ta", "en", "kn", "hi", "ml", "te"].map((lang, i) => ({
    format: "amma-field-v1",
    lang,
    pairingHelp: i === 2,
    goalReached: i !== 5,
    pairVisibleSec: 18 + i,
    trackingStartedSec: 35 + i,
    firstIncomingPlaybackSec: 68 + i,
    unlockStep: 50,
    firstPlaybackStep: i === 3 ? 52 : 50,
    elapsedSec: 133 + i,
    manualSteps: i === 5 ? null : 100,
    deviceStepDelta: [100, 101, 103, 100, 101, 86][i],
    nextDayWalkingObserved: i < 2,
  }));
  return fieldStudy([rows.slice(0, 2), rows.slice(2, 4), rows.slice(4)]);
}
