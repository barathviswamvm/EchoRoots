import test from "node:test";
import assert from "node:assert/strict";
import {
  exampleReport,
  readResolution,
  resolution,
  stagesFor,
  storeProgress,
  weeklyReport,
} from "../lib/resolution.mjs";

const start = "2026-12-26";
const code = "d".repeat(64);
const plan = readResolution(JSON.stringify({ start, base: 500 }));
const steps = { [start]: { steps: 534 } };
const pairWeek = [0, 0, 0, 0, 0, 0, 628];
test("calendar crosses into January with 22 walks and 8 recovery days", () => {
  const r = resolution(plan, steps, "2027-01-24", false);
  assert.equal(r.day, 30);
  assert.equal(r.walks, 22);
  assert.equal(r.finished, false);
  assert.equal(r.complete, 1);
  assert.equal(r.target, 700);
  assert.deepEqual(
    r.calendar.filter((d) => d.rest).map((d) => d.number),
    [4, 7, 11, 14, 18, 21, 25, 28],
  );
  assert.deepEqual(stagesFor(250), [250, 275, 300, 325, 350]);
  assert.equal(resolution(plan, steps, "2027-01-25", false).finished, true);
  assert.equal(resolution(plan, steps, "2027-01-25", false).target, 0);
  assert.equal(resolution(plan, steps, "2026-12-25", false).complete, 0);
});
test("personal rest survives midnight without crediting a recovery day", () => {
  const rest = resolution(plan, steps, start, true, code, pairWeek);
  assert.equal(rest.target, 0);
  assert.equal(rest.complete, 0);
  assert.equal(rest.walks, 21);
  const stored = storeProgress(plan, rest, code);
  assert.deepEqual(stored.rests, [start]);
  assert.deepEqual(stored.shared, []);
  assert.equal(resolution(stored, steps, "2026-12-27", false).walks, 21);
  assert.equal(resolution(stored, steps, start, false).walks, 22);
});
test("paired success persists beyond seven days without retaining totals or crossing pairings", () => {
  const live = resolution(plan, steps, start, false, code, pairWeek);
  assert.equal(live.shared, 1);
  const stored = storeProgress(plan, live, code);
  assert.deepEqual(stored, {
    start,
    base: 500,
    rests: [],
    pair: code,
    shared: [start],
  });
  const emptyWeek = Array(7).fill(0);
  const later = "2027-01-10";
  assert.equal(
    resolution(stored, steps, later, false, code, emptyWeek).shared,
    1,
  );
  const detached = resolution(stored, steps, later, false);
  assert.equal(detached.shared, 0);
  assert.deepEqual(storeProgress(stored, detached, "").shared, [start]);
  const other = "7".repeat(64);
  const swapped = resolution(stored, steps, later, false, other, emptyWeek);
  assert.equal(swapped.shared, 0);
  assert.deepEqual(storeProgress(stored, swapped, other).shared, []);
});
test("the later weekly target has to be reached by both walkers", () => {
  const today = "2027-01-02";
  const week5 = [0, 0, 0, 0, 0, 0, 549];
  const days = { [today]: { steps: 550 } };
  assert.equal(resolution(plan, days, today, false, code, week5).shared, 0);
  assert.equal(resolution(plan, days, today, false, code, [600]).shared, 0);
  assert.equal(resolution(plan, days, today, false, code, pairWeek).shared, 1);
  assert.equal(resolution(plan, {}, today, false, code, pairWeek).shared, 0);
});
test("invalid plans and impossible dates do not create bogus reports", () => {
  assert.equal(readResolution("["), null);
  assert.equal(
    readResolution(JSON.stringify({ base: 500, start: "2027-02-30" })),
    null,
  );
  assert.equal(readResolution(JSON.stringify({ base: -1, start })), null);
  assert.equal(resolution(null, {}, start, false), null);
  assert.equal(weeklyReport({}, "", 70), null);
});
test("rolling periods do not overlap and exclude future or older steps", () => {
  const report = weeklyReport(
    {
      "2026-12-12": { steps: 777 },
      "2026-12-13": { steps: 400 },
      "2026-12-19": { steps: 600 },
      "2026-12-20": { steps: 750 },
      [start]: { steps: 400 },
      "2026-12-27": { steps: 10000 },
    },
    start,
    80,
  );
  assert.equal(report.current.total, 1150);
  assert.equal(report.current.metres, 920);
  assert.equal(report.current.active, 2);
  assert.equal(report.current.flowers, 1);
  assert.equal(report.current.seconds, null);
  assert.equal(report.current.cadence, null);
  assert.equal(report.prior.total, 1000);
  assert.equal(report.percent, 15);
  assert.equal(report.change, 150);
});
test("cadence is weighted by real intervals and untimed imports never create movement", () => {
  const { current, percent } = weeklyReport(
    {
      "2026-12-23": { steps: 300, intervals: 200, movingMs: 100000 },
      "2026-12-24": { steps: 200, intervals: 100, movingMs: 100000 },
      "2026-12-25": { steps: 100, intervals: 500, movingMs: 150000 },
      [start]: { steps: 1100 },
    },
    start,
    70,
  );
  assert.equal(current.measured, 2);
  assert.equal(current.cadence, 90);
  assert.equal(current.seconds, 200);
  assert.equal(current.total, 1700);
  assert.equal(percent, null);
});
test("sample week is separate from actual empty history", () => {
  const history = {};
  assert.equal(exampleReport(start).current.total, 8780);
  assert.equal(weeklyReport(history, start, 70).current.total, 0);
  assert.deepEqual(history, {});
});
