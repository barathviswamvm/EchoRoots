import assert from "node:assert/strict";
import { test } from "node:test";
import { observe, exportTrial } from "../lib/pilot.mjs";
const date = "2026-12-26",
  run = {
    started: 1000,
    date,
    paired: null,
    walking: null,
    heard: null,
    stopped: null,
    startCount: 32,
    phone: 0,
    manual: null,
    returned: false,
  };
test("two-phone field sheet keeps first events and actual delta without identifying details", () => {
  const args = { now: 4000, day: date, paired: true, steps: 32 };
  let r = observe(run, args);
  assert.equal(r.paired, 3);
  r = observe(r, { ...args, now: 9000, walking: true });
  assert.equal(r.walking, 8);
  assert.equal(r.heard, null);
  r = observe(r, {
    ...args,
    now: 90000,
    steps: 132,
    heard: true,
    stop: true,
    manual: 102,
  });
  assert.equal(observe(r, { ...args, steps: 999 }).phone, 100);
  assert.deepEqual(exportTrial(r, "hi"), {
    format: "amma-field-v1",
    lang: "hi",
    pairVisibleSec: 3,
    trackingStartedSec: 8,
    firstIncomingPlaybackSec: 89,
    firstPlaybackStep: 132,
    elapsedSec: 89,
    manualSteps: 102,
    deviceStepDelta: 100,
    nextDayWalkingObserved: false,
  });
  assert.equal(
    observe(r, { ...args, day: "2026-12-27", walking: true, steps: 0 })
      .returned,
    false,
  );
  assert.equal(
    observe(r, { ...args, day: "2026-12-27", walking: true, steps: 3 })
      .returned,
    true,
  );
});
import { parseManualCount } from "../lib/device-check.mjs";
test("field test accepts local digits but ambiguous entries cannot become a silent zero", () => {
  for (const start of [
    0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66,
  ]) {
    assert.equal(
      parseManualCount(
        String.fromCharCode(start + 1, start + 5, start, start),
        5,
      ),
      1500,
    );
  }
  assert.equal(parseManualCount("१२३४"), null);
  for (const raw of ["३0x", "-12", "0", "999999"])
    assert.equal(parseManualCount(raw, 5), null);
});
test("reports unlock and observed play separately, even after replay", () => {
  const args = {
    now: 2000,
    day: date,
    heard: true,
    steps: 754,
    unlockedAt: 750,
  };
  const r = observe(run, args);
  const report = exportTrial(
    observe(r, {
      ...args,
      now: 3000,
      unlockedAt: 800,
      steps: 801,
      manual: null,
      stop: true,
    }),
    "hi",
  );
  assert.equal(report.unlockStep, 750);
  assert.equal(report.firstPlaybackStep, 754);
  assert.equal(
    observe(run, { ...args, unlockedAt: 755 }).unlockedAt,
    undefined,
  );
});
