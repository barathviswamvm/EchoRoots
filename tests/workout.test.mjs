import test from "node:test";
import assert from "node:assert/strict";
import {
  durations,
  workoutAt,
  clock,
  sessionStats,
  sessionCadence,
  paceCheck,
  phases,
  cues,
  workoutCue,
} from "../lib/workout.mjs";

test("each workout uses warm-up, brisk, cool-down boundaries and clamps at completion", () => {
  for (const min of durations) {
    const span = min * 12;
    for (const [second, index, left, done = false] of [
      [-3, 0, span],
      [0, 0, span],
      [span - 0.01, 0, 1],
      [span, 1, span * 3],
      [4 * span - 0.01, 1, 1],
      [4 * span, 2, span],
      [5 * span, 2, 0, true],
      [5 * span + 200, 2, 0, true],
    ]) {
      const part = workoutAt(min, second);
      assert.deepEqual([part.index, part.left, part.done], [index, left, done]);
      assert.equal(part.total, min * 60);
      assert.ok(part.elapsed >= 0 && part.elapsed <= part.total);
    }
    assert.equal(
      workoutAt(min, 30 * min * 2).done,
      true,
      "preview ends at 30s",
    );
  }
  assert.equal(workoutAt(900, NaN).total, 600);
  assert.equal(clock(119.01), "02:00");
  assert.equal(clock(-42), "00:00");
  assert.equal(clock(0), "00:00");
});

test("a workout excludes earlier walks and never invents cadence", () => {
  const base = Object.freeze({ steps: 2000, movingMs: 50000, intervals: 95 });
  const end = Object.freeze({ steps: 2020, movingMs: 60000, intervals: 110 });
  const delta = sessionStats(end, base);
  assert.deepEqual(delta, { steps: 20, movingMs: 10000, intervals: 15 });
  assert.equal(sessionCadence(delta), 90);
  assert.equal(sessionCadence(sessionStats(base, end)), null);
  assert.equal(sessionCadence(sessionStats({ steps: 250 }, null)), null);
  assert.equal(sessionCadence({ movingMs: 12, intervals: 15 }), null);
  assert.equal(sessionCadence({ movingMs: 90000, intervals: 15 }), null);
  assert.deepEqual(sessionStats(null, null), {
    steps: 0,
    movingMs: 0,
    intervals: 0,
  });
});

test("midpoint cues depend on measured pace relative to the warm-up, falling back to a neutral prompt", () => {
  const warm = { movingMs: 60000, intervals: 80 };
  assert.equal(paceCheck(warm, { movingMs: 120000, intervals: 181 }), "ease");
  assert.equal(paceCheck(warm, { movingMs: 120000, intervals: 180 }), "lift");
  assert.equal(paceCheck(warm, { movingMs: 120000, intervals: 160 }), "steady");
  assert.equal(paceCheck(warm, { movingMs: 61000, intervals: 83 }), "steady");
  assert.equal(paceCheck({ movingMs: 0, intervals: 0 }, warm), "steady");
});

test("eleven coach languages share a finite prompt vocabulary", () => {
  assert.equal(Object.keys(cues).length, 11);
  const options = [
    ...phases.map((p) => p.key),
    "ease",
    "lift",
    "steady",
    "done",
  ];
  for (const lang of Object.keys(cues)) {
    for (const label of options) {
      const line = workoutCue(lang, label);
      assert.equal(typeof line, "string");
      assert.ok(line.length > 0 && line.length <= 400);
    }
    for (const unsafe of [
      "toString",
      "__proto__",
      "my personal details",
      ["warm"],
      {},
      null,
    ]) {
      assert.equal(workoutCue(lang, unsafe), "");
      assert.equal(workoutCue(unsafe, "warm"), "");
    }
  }
});
