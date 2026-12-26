import test from "node:test";
import assert from "node:assert/strict";
import {
  createStepCheck,
  parseManualCount,
  compareCounts,
} from "../lib/device-check.mjs";
import { pedometer } from "../lib/walk.mjs";

const sample = (timeStamp, z = 9.81) => ({
  timeStamp,
  accelerationIncludingGravity: { x: 0, y: 0, z },
});

test("a check requires real sensor values before the user can begin", () => {
  const check = createStepCheck(0);
  for (const event of [
    {},
    sample(5, null),
    sample(10, 0),
    sample(11, Infinity),
  ]) {
    assert.equal(check.read(event, 10), undefined);
  }
  assert.equal(check.status(5200), "connecting");
  assert.equal(check.status(5201), "signal");
  assert.equal(check.start(5300), false);
  assert.equal(check.finish(5300), null);
});

test("counts on the product detector, ignores warmup and never caps the phone at twenty", () => {
  for (const steps of [0, 2, 18, 20, 24]) {
    const check = createStepCheck(0);
    assert.equal(check.read(sample(0), 0), "ready");
    const reading = (t) =>
      sample(t, 9.8 + 2 * Math.sin((t * 2 * Math.PI) / 500));
    for (let t = 20; t < 3000; t += 20) check.read(reading(t), t);
    assert.equal(check.status(3000), "ready");
    assert.equal(check.start(3000), true);
    assert.equal(check.start(3000), false);
    let count = 0;
    const detect = pedometer();
    for (let t = 3000; t < 3000 + steps * 500; t += 20) {
      const e = reading(t);
      check.read(e, t);
      count += detect(t, 0, 0, e.accelerationIncludingGravity.z);
    }
    assert.equal(count, steps < 3 ? 0 : steps);
    assert.equal(check.finish(3000 + steps * 500), count);
  }
});

test("signal loss and expired checks cannot generate a comparison", () => {
  const check = createStepCheck(0);
  check.read(sample(0), 0);
  check.start(50);
  assert.equal(check.finish(500), 0);
  assert.equal(check.finish(5201), null);
  const expired = createStepCheck(0);
  expired.read(sample(0), 0);
  expired.start(50);
  for (let t = 1000; t <= 120000; t += 1000) expired.read(sample(t), t);
  assert.equal(expired.status(120050), "timeout");
  assert.equal(expired.finish(120050), null);
});

test("manual comparison works with all eleven keyboard locales and rejects unusable entries", () => {
  for (const digits of [
    "20",
    "२०",
    "২০",
    "੨੦",
    "૨૦",
    "୨୦",
    "௨௦",
    "౨౦",
    "೨೦",
    "൨൦",
  ]) {
    assert.equal(parseManualCount(digits), 20);
  }
  for (const input of [
    "0",
    "000",
    "",
    "1e2",
    "12.3",
    "-1",
    "4 2",
    "20a",
    "1000",
    "தமிழ்",
  ]) {
    assert.equal(parseManualCount(input), null);
  }
});

test("the signed difference and absolute percent error use the manual baseline", () => {
  assert.deepEqual(compareCounts(19, 20), { delta: -1, error: 5 });
  assert.deepEqual(compareCounts(20, 20), { delta: 0, error: 0 });
  assert.deepEqual(compareCounts(23, 20), { delta: 3, error: 15 });
  assert.deepEqual(compareCounts(19, 18), { delta: 1, error: 5.6 });
  assert.deepEqual(compareCounts(0, 20), { delta: -20, error: 100 });
  assert.deepEqual(compareCounts(24, 10), { delta: 14, error: 140 });
  assert.equal(compareCounts(9, 0), null);
  assert.equal(compareCounts(-1, 20), null);
  assert.equal(compareCounts(4.5, 20), null);
});
