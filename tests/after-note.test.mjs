import test from "node:test";
import assert from "node:assert/strict";
import {
  afterNote,
  noteStarted,
  observeMotion,
} from "../lib/walking-impact.mjs";
import { recapText } from "../lib/pace-recap.mjs";
import copy from "../lib/after-note.json" with { type: "json" };
const goal = 1500;
const started = noteStarted({
  steps: 760,
  walkMark: observeMotion({ steps: 0 }, goal, false),
});
const end = { ...started, steps: 990 };
test("Count from the first actual playback, including later sessions today", () => {
  assert.equal(afterNote(started, goal), 0);
  assert.equal(afterNote(noteStarted(end), goal), 230);
  assert.equal(afterNote({ ...end, steps: 1700 }, goal), 940);
});
test("No attribution on goal changes, imports, clock only, rest, failed playback or a new day", () => {
  for (const d of [
    undefined,
    { steps: 990 },
    { steps: 0 },
    { steps: 990, walkMark: null },
    { ...end, steps: 600 },
    { ...end, walkMark: { target: goal, playedAt: null } },
    noteStarted({ steps: 1500, walkMark: { target: goal, playedAt: null } }),
  ])
    assert.equal(afterNote(d, goal), null);
  assert.equal(afterNote(end, 1000), null);
  assert.equal(afterNote(end, goal, true), null);
});
test("Eleven consent previews use validated counts, never raw audio or identities", () => {
  assert.equal(Object.keys(copy).length, 11);
  for (const language of Object.keys(copy)) {
    const stats = {
      language,
      goal,
      steps: 990,
      metres: 702,
      together: false,
      next: null,
      after: 230,
    };
    assert.ok(recapText(stats).includes("230"));
    assert.ok(recapText({ ...stats, after: 0 }).includes(copy[language][3]));
    for (const after of [990, 1000, -1, 0.4, "family"])
      assert.equal(recapText({ ...stats, after }), null);
    assert.equal(recapText({ ...stats, name: "someone" }), null);
  }
});
