import test from "node:test";
import assert from "node:assert/strict";
import {
  observeMotion,
  noteStarted,
  walkImpact,
  impactExample,
} from "../lib/walking-impact.mjs";
import { dateAt } from "../lib/seven-days.mjs";
const today = "2027-01-02";
const day = (steps, playedAt = null, target = 100) => ({
  steps,
  walkMark: { target, playedAt },
});
const make = (offset, d) => ({ [dateAt(today, -offset)]: d });
test("only new tracked days qualify and an original target survives goal edits, rest and imports are excluded", () => {
  assert.equal(observeMotion({ steps: 55 }, 200, false), null);
  assert.equal(observeMotion({ steps: 0 }, 100, true), null);
  assert.equal(observeMotion({ steps: 25, walkMark: null }, 100, false), null);
  assert.deepEqual(observeMotion({ steps: 0 }, 100, false), day(0).walkMark);
  assert.deepEqual(observeMotion(day(80), 50, false), day(80).walkMark);
});
test("first successful playback counts once and only before goal completion", () => {
  const first = noteStarted(day(50));
  assert.equal(first.walkMark.playedAt, 50);
  const replay = { ...first, steps: 79 };
  assert.equal(noteStarted(replay), replay);
  for (const x of [day(0), day(100), { steps: 90 }])
    assert.equal(noteStarted(x), x);
});
test("28 full dates, odd goals round up and return requires a full following day", () => {
  const data = {
    ...make(1, day(101, 51, 101)),
    ...make(2, day(50, null, 101)),
    ...make(3, day(51, null, 101)),
    ...make(0, day(100, 65)),
    ...make(28, day(80, 55)),
    ...make(29, day(101)),
    ...make(4, { steps: 555 }),
    ...make(6, day(70, 80)),
  };
  const r = walkImpact(data, today);
  assert.deepEqual(r.heard, {
    count: 2,
    finished: 1,
    rate: 50,
    back: 0,
    eligible: 1,
  });
  assert.deepEqual(r.quiet, {
    count: 1,
    finished: 0,
    rate: 0,
    back: 1,
    eligible: 1,
  });
  assert.equal(r.after, 38);
  assert.equal(r.enough, false);
});
test("sample stays isolated and the comparison waits for at least three days in each group", () => {
  const r = impactExample(today);
  assert.equal(r.enough, true);
  assert.equal(r.heard.rate, 80);
  assert.equal(r.quiet.rate, 20);
  const empty = walkImpact({}, today);
  assert.equal(empty.heard.rate, null);
  assert.equal(empty.after, null);
});
import { observe, exportTrial, fieldReport } from "../lib/pilot.mjs";
test("field export keeps first absolute playback step separately from the walk delta", () => {
  const start = {
    started: 1000,
    date: today,
    paired: 0,
    walking: 1,
    heard: null,
    stopped: null,
    startCount: 100,
    phone: 0,
    manual: null,
    returned: false,
  };
  const input = {
    day: today,
    paired: true,
    walking: true,
    heard: true,
    steps: 175,
    now: 4000,
    stop: false,
    manual: null,
  };
  const first = observe(start, input);
  const stopped = observe(first, {
    ...input,
    now: 5000,
    steps: 222,
    stop: true,
  });
  const result = fieldReport.parse(exportTrial(stopped, "ta"));
  assert.equal(result.firstPlaybackStep, 175);
  assert.equal(result.deviceStepDelta, 122);
  assert.equal(result.firstIncomingPlaybackSec, 3);
  assert.equal(
    fieldReport.safeParse({ ...result, firstIncomingPlaybackSec: null })
      .success,
    false,
  );
});
