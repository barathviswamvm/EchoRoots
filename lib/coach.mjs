import { maximum, minimum, suggestGoal, validGoal } from "./fitness.mjs";
import { dayKey, recentWeek } from "./walk.mjs";
import { durations } from "./workout.mjs";
export { durations };

// Keep dates and individual daily counts on this device. Today's walk is
// deliberately excluded so the suggested finish line stays put as you walk.
export function coachWeek(days, today) {
  const end = new Date(today + "T12:00:00");
  end.setDate(end.getDate() - 1);
  const week = recentWeek(dayKey(end)).map((key) => {
    const n = days[key]?.steps;
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  });
  return {
    week,
    active: week.filter((n) => n > 0).length,
    median: suggestGoal(days, today),
  };
}

export const paceNames = { easy: "Easy", steady: "Steady", build: "Build up" };

export const tips = {
  familiar:
    "Try a familiar loop. Turn back halfway and finish at an easy pace.",
  company:
    "Pick a time with Amma. Walk at your own pace and trade a voice note afterwards.",
  short:
    "Try one short loop. If you feel like walking again, save the rest for later.",
  rhythm:
    "Walk at a pace where you can talk comfortably. Ease off whenever you want.",
  anchor:
    "Pair this walk with something you already do, like a morning cup of tea.",
};

export function validSummary(s) {
  return (
    !!s &&
    Number.isInteger(s.active) &&
    s.active >= 0 &&
    s.active <= 7 &&
    (s.active < 3
      ? s.median === null
      : validGoal(s.median) && s.median % 50 === 0) &&
    validGoal(s.goal) &&
    typeof s.pace === "string" &&
    Object.hasOwn(paceNames, s.pace) &&
    durations.includes(s.minutes)
  );
}

// The model can pick only one of two locally computed daily targets.
// Only an explicit "Build up" on established history allows an increase,
// at most 5% of the lower of the usual walk and the current goal.
export function coachOptions(summary, resting = false) {
  if (resting || !validSummary(summary)) return null;
  const { goal, median, active, pace, minutes } = summary;
  const reference = median ?? 500;
  const base = Math.min(goal, reference);
  const roundDown = (n) =>
    Math.max(minimum, Math.min(maximum, Math.floor(n / 10) * 10));
  // Anchor lighter plans to history, not the previous recommendation.
  // Reopening an approved easy plan must not keep shrinking the goal.
  const lighterTarget = (tenths) =>
    Math.min(goal, roundDown((reference * tenths) / 10));
  const easy = pace === "easy";
  const stepUp = pace === "build" && median !== null;
  const comfort = easy ? lighterTarget(7) : stepUp ? base : lighterTarget(9);
  const full = easy
    ? lighterTarget(8)
    : stepUp
      ? Math.max(base, roundDown((base * 105) / 100))
      : base;
  const lighter = minutes === 5 || (active === 3 && pace === "build");
  const tip = easy
    ? "rhythm"
    : minutes === 5
      ? "short"
      : active < 3
        ? "anchor"
        : active >= 5
          ? "company"
          : "familiar";
  return { comfort, full, choice: lighter ? "comfort" : "full", tip };
}

export function validatePick(input) {
  return input &&
    ["comfort", "full"].includes(input.choice) &&
    typeof input.tip === "string" &&
    Object.hasOwn(tips, input.tip)
    ? { choice: input.choice, tip: input.tip }
    : null;
}
