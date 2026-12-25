import { test } from "node:test";
import assert from "node:assert/strict";
import { recentWeek } from "../lib/walk.mjs";
import {
  fitnessWeek,
  validGoal,
  readPlan,
  suggestGoal,
} from "../lib/fitness.mjs";
const today = "2027-01-03";
function history(end, counts) {
  const dates = recentWeek(end);
  return Object.fromEntries(counts.map((steps, i) => [dates[i], { steps }]));
}
test("a suggested pace needs three active dates and never uses today's unfinished walk", () => {
  const days = history(today, [0, 0, 0, 0, 1000, 800, 25000]);
  assert.equal(suggestGoal(days, today), null);
  days["2026-12-27"] = { steps: 733 };
  assert.equal(suggestGoal(days, today), 800);
  days["2026-12-28"] = { steps: 49999 };
  assert.equal(suggestGoal(days, today), 900);
});
test("sensible bounds apply to tiny walks and unusually high readings", () => {
  assert.equal(suggestGoal(history(today, [5, 12, 1, 1]), today), 50);
  assert.equal(
    suggestGoal(history(today, [100000, 60000, 70000]), today),
    50000,
  );
  for (const n of [null, 0, -10, 49, 4.5, 50001, "1500", Infinity])
    assert.equal(validGoal(n), false);
  for (const n of [50, 77, 1000, 50000]) assert.equal(validGoal(n), true);
});
test("device preferences default safely and rest is pinned to one local date", () => {
  const fallback = { goal: 1500, rest: "" };
  for (const raw of ["", "{}", "bad", null, '{"goal":"500"}', '{"goal":-10}'])
    assert.deepEqual(readPlan(raw), fallback);
  const plan = readPlan(
    JSON.stringify({ goal: 100, rest: today, unrelated: "private" }),
  );
  assert.deepEqual(plan, { goal: 100, rest: today });
  assert.notEqual(plan.rest, "2027-01-04");
});
test("a shared flower needs both walks on the same day, regardless of personal goals", () => {
  const days = history(today, [0, 900, 200, 500, 900, 600, 700]);
  const { walk, run, flowerCount, total } = fitnessWeek(
    days,
    today,
    [1000, 0, 1000, 500, 500, 900, 499],
  );
  assert.equal(walk[0].key, "2026-12-28");
  assert.equal(flowerCount, 3);
  assert.equal(run, 3);
  assert.equal(total, 3800);
  assert.equal(walk[6].earned, false);
  assert.equal(fitnessWeek(days, today, [0, 0, 0, 500, 500, 900, 500]).run, 4);
  assert.equal(fitnessWeek(days, today).flowerCount, 5);
});
test("chart compares adjacent calendar weeks and rejects misaligned paired history", () => {
  const days = {
    ...history("2026-12-27", [750, 220, 0, 0, 100, 20, 1]),
    ...history(today, Array(7).fill(500)),
  };
  const week = fitnessWeek(days, today, Array(7).fill(500));
  assert.equal(week.previous, 1091);
  assert.equal(week.total, 3500);
  assert.equal(week.run, 7);
  assert.equal(week.flowerCount, 7);
  assert.equal(fitnessWeek(days, today, [500, 500]).flowerCount, 0);
  assert.equal(
    fitnessWeek(days, today, [500, 500, 500, 500, 500, 200, 0]).run,
    0,
  );
});
