import test from "node:test";
import assert from "node:assert/strict";
import { lanes, workoutWords } from "../lib/family-workout.mjs";
import { compareCounts } from "../lib/pilot.mjs";
import { cues } from "../lib/workout.mjs";

const p = {
  minutes: 10,
  daily: 749,
  steps: 304,
  target: 1500,
  preview: false,
  partner: { name: "Amma", steps: [0, 0, 0, 0, 0, 0, 175], goal: 350 },
};
test("workout lanes use today's progress on both phones and floor the unlock percentage", () => {
  const a = lanes(p);
  assert.equal(a.me.percent, 49);
  assert.equal(a.other.percent, 50);
  assert.equal(lanes({ ...p, daily: 750 }).me.percent, 50);
  assert.equal(lanes({ ...p, daily: 1600 }).me.percent, 100);
  assert.equal(lanes({ ...p, partner: null }), null);
});
test("preview never shows a paired identity, real count or goal", () => {
  for (const minutes of [5, 10, 15]) {
    const demo = lanes({
      ...p,
      minutes,
      steps: minutes * 44,
      preview: true,
      sample: "Guest",
    });
    assert.equal(demo.name, "Guest");
    assert.deepEqual(demo.me, {
      count: minutes * 44,
      goal: minutes * 88,
      percent: 50,
    });
  }
});
test("all coach languages have equally complete family controls", () => {
  assert.deepEqual(Object.keys(workoutWords).sort(), Object.keys(cues).sort());
  for (const [code, words] of Object.entries(workoutWords)) {
    assert.equal(words.length, 7);
    assert(words.every(Boolean));
    if (code !== "en") assert(words.every((w) => !workoutWords.en.includes(w)));
  }
});
test("step comparison uses manual count as denominator and avoids invalid or missing references", () => {
  assert.deepEqual(compareCounts(99, 100), { difference: -1, relative: -0.01 });
  assert.deepEqual(compareCounts(0, 100), { difference: -100, relative: -1 });
  for (const bad of [0, -1, undefined, null, NaN])
    assert.equal(compareCounts(7, bad), null);
});
test("a spoken preview uses its own goal and leaves daily totals alone", () => {
  const demo = { ...p, preview: true, previewGoal: 500, steps: 249 };
  assert.equal(lanes(demo).me.percent, 49);
  assert.equal(lanes({ ...demo, steps: 250 }).me.percent, 50);
  assert.equal(lanes({ ...demo, preview: false }).me.goal, 1500);
});
