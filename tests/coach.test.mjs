import { test } from "node:test";
import assert from "node:assert/strict";
import {
  coachWeek,
  coachOptions,
  validSummary,
  validatePick,
  paceNames,
  durations,
} from "../lib/coach.mjs";
import { validGoal } from "../lib/fitness.mjs";

const typical = {
  active: 4,
  median: 900,
  goal: 1500,
  pace: "steady",
  minutes: 10,
};

test("coach reads seven complete local days across the new year and excludes today's ongoing walk", () => {
  const days = {
    "2026-12-25": { steps: 4100 },
    "2026-12-26": { steps: 800 },
    "2026-12-28": { steps: 901 },
    "2026-12-30": { steps: 900 },
    "2027-01-01": { steps: 30000 },
    "2027-01-02": { steps: 1600 },
  };
  assert.deepEqual(coachWeek(days, "2027-01-02"), {
    week: [800, 0, 901, 0, 900, 0, 30000],
    active: 4,
    median: 900,
  });
  assert.equal(
    coachWeek({ ...days, "2027-01-02": { steps: 0 } }, "2027-01-02").median,
    900,
  );
});

test("local coach respects rest days and protects walkers without enough history", () => {
  assert.equal(coachOptions(typical, true), null);
  for (const active of [0, 1, 2]) {
    const s = coachOptions({ ...typical, active, median: null, pace: "build" });
    assert.equal(s.full, 500);
    assert.equal(s.tip, "anchor");
    assert.equal(
      coachOptions({
        ...typical,
        goal: 87,
        active,
        median: null,
        pace: "build",
      }).full,
      87,
    );
  }
});

test("daily targets react to time, effort and median while staying independent of the 500 step story", () => {
  const plan = (input) => {
    const result = coachOptions({ ...typical, ...input });
    return result[result.choice];
  };
  assert.equal(plan({ minutes: 5 }), 810);
  assert.equal(plan({ pace: "easy" }), 720);
  assert.equal(plan({}), 900);
  assert.equal(plan({ pace: "build" }), 940);
  assert.equal(plan({ pace: "build", active: 3 }), 900);
  assert.equal(plan({ median: 100 }), 100);
  assert.equal(plan({ goal: 50 }), 50);
});

test("all available choices stay inside the goal bounds and conservative increase cap", () => {
  for (const goal of [50, 57, 490, 999, 1500, 25000, 50000])
    for (const median of [null, 50, 400, 800, 1050, 50000])
      for (const pace of Object.keys(paceNames))
        for (const minutes of durations) {
          const result = coachOptions({
            active: median ? 5 : 1,
            goal,
            median,
            minutes,
            pace,
          });
          const max =
            Math.min(median ?? 500, goal) *
            (pace === "build" && median ? 1.05 : 1);
          assert.ok(result.comfort <= result.full);
          for (const n of [result.comfort, result.full]) {
            assert.ok(validGoal(n));
            assert.ok(n <= max);
          }
        }
});

test("invalid or inconsistent summaries are rejected before selecting targets", () => {
  for (const patch of [
    { active: -1 },
    { active: 2 },
    { active: 8 },
    { median: 910 },
    { median: null },
    { median: 900.01 },
    { pace: "__proto__" },
    { minutes: 60 },
    { goal: 50001 },
  ]) {
    assert.equal(validSummary({ ...typical, ...patch }), false);
    assert.equal(coachOptions({ ...typical, ...patch }), null);
  }
});

test("only two safe identifiers from AI survive, never freeform text or arbitrary targets", () => {
  const selected = { choice: "comfort", tip: "anchor" };
  assert.deepEqual(
    validatePick({ ...selected, goal: 5000000, tipText: "unknown advice" }),
    selected,
  );
  for (const input of [
    null,
    {},
    { tip: "__proto__", choice: "comfort" },
    { tip: "constructor", choice: "full" },
    { tip: "short", choice: 500 },
    { tip: "activity", choice: "full" },
  ]) {
    assert.equal(validatePick(input), null);
  }
});

test("adopting a lighter plan does not compound the reduction on reopening", () => {
  for (const s of [typical, { ...typical, active: 0, median: null }]) {
    for (const pace of ["easy", "steady"]) {
      for (const minutes of durations) {
        const options = coachOptions({ ...s, pace, minutes });
        const adopted = options[options.choice];
        const next = coachOptions({ ...s, pace, minutes, goal: adopted });
        assert.equal(next[next.choice], adopted);
      }
    }
  }
});
