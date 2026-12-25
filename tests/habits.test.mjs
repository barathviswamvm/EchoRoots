import test from "node:test";
import assert from "node:assert/strict";
import {
  recordMotion,
  movement,
  challengeTarget,
  stepLength,
} from "../lib/fitness.mjs";
import { sharedFlowers, bloomDays, stageFor, stages } from "../lib/garden.mjs";
import { advance, pedometer } from "../lib/walk.mjs";

test("two 500ms cadences exclude detection delays, rests, and session transitions", () => {
  const peak = pedometer();
  let prior,
    day = { steps: 0, unlocked: [] };
  for (const t0 of [0, 60000])
    for (let t = 0; t < 10000; t += 20) {
      const delta = peak(
        t + t0,
        0,
        0,
        9.8 + 2 * Math.sin((2 * Math.PI * t) / 500),
      );
      if (!delta) continue;
      day = {
        ...advance(day, delta, []),
        ...recordMotion(day, t + t0, prior, delta),
      };
      prior = t + t0;
    }
  assert.equal(day.steps, 40);
  assert.equal(day.intervals, 34);
  assert.deepEqual(movement(day), {
    steps: 40,
    seconds: 17,
    metres: 28,
    cadence: 120,
  });
  assert.deepEqual(recordMotion(day, 500000, 0, 1), {
    movingMs: 17000,
    intervals: 34,
  });
  assert.equal(recordMotion(day, 830, undefined, 1).intervals, 34);
});
test("distance is adjustable and old walks have no invented timing", () => {
  assert.deepEqual(movement({ steps: 1000 }, 81), {
    steps: 1000,
    metres: 810,
    seconds: null,
    cadence: null,
  });
  assert.equal(
    movement({ steps: 50, movingMs: 100, intervals: 100 }).cadence,
    null,
  );
  assert.equal(stepLength("89"), 89);
  for (const bad of [900, -1, "six", null, 40.5])
    assert.equal(stepLength(bad), 70);
});
test("personal challenge follows the recent median, daily cap and today's rest setting", () => {
  const days = {
      "2026-01-01": { steps: 420 },
      "2026-01-02": { steps: 750 },
      "2026-01-03": { steps: 550 },
    },
    today = "2026-01-04";
  assert.equal(challengeTarget(days, today, 1000, true), null);
  assert.equal(challengeTarget(days, today, 1000, false).steps, 600);
  assert.equal(challengeTarget(days, today, 300, false).steps, 300);
  assert.equal(challengeTarget({}, today, 1000, false).steps, 500);
});
test("a shared bloom stays through a missed week without retaining a partner's details", () => {
  const today = "2027-01-02",
    days = {
      "2026-12-16": { steps: 1000 },
      "2027-01-01": { steps: 490 },
      [today]: { steps: 500 },
    };
  const saved = sharedFlowers(
    '["2026-12-16"]',
    days,
    today,
    [0, 0, 0, 0, 0, 500, 501],
  );
  assert.deepEqual(saved, ["2026-12-16", today]);
  assert.deepEqual(
    sharedFlowers(JSON.stringify(saved), days, "2027-02-01"),
    saved,
  );
  assert.deepEqual(sharedFlowers("invalid", days, today, [500]), []);
});
test("archive preserves earned order, excludes missing stories and respects relay locks across midnight", () => {
  const days = {
    "2026-12-27": { steps: 1500, unlocked: ["gone", "amma1", "amma1"] },
    "2027-01-01": { steps: 250, unlocked: [] },
  };
  const stories = [
    { id: "amma1" },
    { id: "from-amma", relayStart: 1250 },
    { id: "locked", relayStart: 1251 },
  ];
  const blooms = bloomDays(days, stories, "2027-01-01");
  assert.deepEqual(
    blooms.map((b) => b.ids),
    [["from-amma"], ["amma1"]],
  );
  assert.equal(blooms.filter((b) => b.earned).length, 1);
  assert.deepEqual(bloomDays(days, [], "2026-12-31")[0].ids, []);
});
test("garden grows at all six milestones and remains full beyond one hundred walks", () => {
  assert.deepEqual(
    stages.map((s) => s.at),
    [0, 1, 3, 7, 14, 30, 100],
  );
  assert.deepEqual(
    [0, 1, 2, 6, 7, 13, 14, 29, 30, 99, 100, 200].map(stageFor),
    [0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6],
  );
});
