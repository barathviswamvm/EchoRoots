import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  usualRhythm,
  easyWindow,
  intervalPreview,
  aboveUsual,
} from "../lib/comfort-coach.mjs";
import { simulatedPace } from "../lib/encourage-walk.mjs";
test("cadence median needs two complete past motion days, ignores current, imported, implausible and short observations", () => {
  const row = (n) => ({ steps: n + 3, movingMs: 60000, intervals: n });
  const days = {
    "2026-12-21": row(190),
    "2026-12-22": row(95),
    "2026-12-24": { steps: 10000 },
    "2026-12-25": { ...row(55), movingMs: 30000 },
    "2026-12-27": row(201),
    "2026-12-29": row(170),
  };
  const today = "2026-12-29";
  assert.equal(usualRhythm(days, today), null);
  days["2026-12-28"] = row(105);
  assert.equal(usualRhythm(days, today), 100);
  days["2026-12-23"] = row(180);
  assert.equal(usualRhythm(days, today), 105);
  assert.equal(aboveUsual(100, 116, 29), false);
  assert.equal(aboveUsual(100, 115, 30), false);
  assert.equal(aboveUsual(100, 116, 30), true);
  assert.equal(aboveUsual(null, 160, 60), false);
});
test("easy intervals only change simulated brisk steps going forward and never overlap cool down", () => {
  const a = easyWindow(300, 99, []);
  const b = easyWindow(300, 225, a);
  assert.deepEqual(easyWindow(300, 59, []), []);
  assert.equal(easyWindow(300, 115, a), a);
  assert.deepEqual(b, [
    { start: 99, end: 159 },
    { start: 225, end: 240 },
  ]);
  assert.equal(
    intervalPreview(300, 99, null, b).steps,
    simulatedPace(300, 99).steps,
  );
  assert.equal(intervalPreview(300, 120, null, b).cadence, 72);
  assert.equal(intervalPreview(300, 159, null, b).cadence, 96);
  assert.equal(
    intervalPreview(300, 300, null, b).steps,
    simulatedPace(300, 300).steps - 30,
  );
  for (const gentle of [0, 60, 98, 110, 120, 159, 201, null]) {
    let last = 0;
    for (let s = 0; s <= 300; s++) {
      const current = intervalPreview(300, s, gentle, b).steps;
      assert.ok(last <= current && current <= last + 2);
      last = current;
    }
  }
});
test("comfort coaching keeps every phrase in each of the eleven supported languages", () => {
  const words = JSON.parse(
    readFileSync(new URL("../lib/comfort-coach.json", import.meta.url)),
  );
  assert.equal(Object.keys(words).length, 11);
  Object.values(words).forEach((row) =>
    assert.ok(row.length === 8 && row.every(Boolean)),
  );
});
