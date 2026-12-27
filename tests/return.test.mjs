import test from "node:test";
import assert from "node:assert/strict";
import { returnTarget } from "../lib/comeback.mjs";
import { compareWalks } from "../lib/pilot.mjs";
test("return target respects days off, resists outliers and never resets paired goals", () => {
  const day = "2027-01-02",
    history = {
      "2026-12-30": { steps: 450 },
      "2026-12-27": { steps: 20000 },
      "2026-12-29": { steps: 400 },
    };
  assert.equal(returnTarget({}, day, 500), null);
  assert.equal(returnTarget(history, day, 1500), 110);
  assert.equal(
    returnTarget({ ...history, [day]: { steps: 99 } }, day, 1500),
    110,
  );
  assert.equal(
    returnTarget({ ...history, "2026-12-31": { steps: 1 } }, day, 1500),
    null,
  );
  assert.equal(returnTarget(history, day, 50), 10);
  assert.equal(
    returnTarget({ "2026-10-29": { steps: 50000 } }, day, 1500),
    250,
  );
});
const a = {
  format: "amma-field-v1",
  lang: "ta",
  pairVisibleSec: 2,
  trackingStartedSec: 6,
  firstIncomingPlaybackSec: null,
  elapsedSec: 98,
  manualSteps: 102,
  deviceStepDelta: 100,
  nextDayWalkingObserved: false,
};
const b = { ...a, lang: "hi", firstIncomingPlaybackSec: 80, manualSteps: null };
test("two local checks preserve missing evidence and compare counts independently", () => {
  const [x, y] = compareWalks([a, b]);
  assert.equal(x.count.difference, -2);
  assert.equal(x.firstIncomingPlaybackSec, null);
  assert.equal(y.count, null);
  assert.equal(y.firstIncomingPlaybackSec, 80);
});
test("reject duplicate, unfinished, malformed or identifying field sheets", () => {
  for (const v of [
    a,
    { ...b, elapsedSec: null },
    { ...b, elapsedSec: 5 },
    { ...b, manualSteps: -1 },
    { ...b, name: "x" },
    { ...b, lang: "?" },
  ])
    assert.throws(() => compareWalks([a, v]));
});
