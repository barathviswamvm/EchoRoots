import test from "node:test";
import assert from "node:assert/strict";
import { pedometer, advance, recentWeek, streak, route } from "../lib/walk.mjs";
test("isolated jolts, flat readings, and rapid shakes add nothing", () => {
  const peak = pedometer();
  let n = 0;
  for (let t = 0; t < 10000; t += 20)
    n += peak(
      t,
      0,
      0,
      9.8 + (t === 800 || t === 3000 || (t > 5000 && t % 200 === 0) ? 2 : 0),
    );
  assert.equal(n, 0);
});
test("simulated walking cadence survives phone rotation and ignores gaps", () => {
  for (const period of [400, 520, 840]) {
    const peak = pedometer();
    let n = 0;
    for (let t = 0; t < period * 30; t += 20) {
      const a = 9.8 + 2 * Math.sin((t * 2 * Math.PI) / period);
      n += peak(t, 0, a * Math.cos(t / 2000), a * Math.sin(t / 2000));
    }
    assert.equal(n, 30);
    assert.equal(peak(40000, null, 0, 0), 0);
    assert.equal(peak(40001, 0, 9.8, 0), 0);
  }
});
test("awards each story once, preserving earned order when the queue changes", () => {
  let d = advance({ steps: 0, unlocked: [] }, 499, []);
  assert.deepEqual(d.unlocked, []);
  d = advance(d, 3, []);
  assert.deepEqual(d.unlocked, ["amma0"]);
  d = advance(d, 998, ["new", "amma0", "amma1"]);
  assert.deepEqual(d.unlocked, ["amma0", "new", "amma1"]);
  assert.deepEqual(route([], []), ["amma0", "amma1", "amma2"]);
});
test("local week and streak across year boundaries, with today still open", () => {
  const dates = recentWeek("2027-01-02");
  assert.equal(dates[0], "2026-12-27");
  const days = {
    "2027-01-01": { steps: 500 },
    "2026-12-31": { steps: 501 },
    "2026-12-30": { steps: 499 },
  };
  assert.equal(streak(days, "2027-01-02"), 2);
  assert.equal(streak(days, "2027-01-03"), 0);
});
