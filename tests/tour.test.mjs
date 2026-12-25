import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  chapters,
  lengthSeconds,
  peaks,
  questions,
  remainingClips,
  sceneAt,
  timeline,
  walkAt,
} from "../lib/tour.mjs";
import { excerpt } from "../lib/evidence.mjs";
const { words } = JSON.parse(
  readFileSync(new URL("../lib/amma.json", import.meta.url)),
)[0];
const cues = timeline(words);
test("30s tour unlocks only after both simulated walks, replay resets", () => {
  assert.deepEqual(walkAt(0), [0, 0]);
  assert.deepEqual(walkAt(2.7), [500, 0]);
  assert.deepEqual(walkAt(6), [500, 500]);
  assert.deepEqual(walkAt(0), [0, 0]);
  assert.equal(lengthSeconds, 30);
  chapters.forEach(({ at }, i) => assert.equal(sceneAt(at), i));
  assert.equal(sceneAt(lengthSeconds), 4);
});
test("tour answers use the same Tamil sample bounds as Ask", async () => {
  const file = readFileSync(new URL("../public/amma0.wav", import.meta.url));
  for (const [i, q] of questions.entries()) {
    const { start, end } = await excerpt(
      new Blob([file]),
      words,
      q.first,
      q.last,
    );
    const cue = cues[i * 2 + 1];
    assert.equal(cue.file, "original");
    assert.equal(cue.offset, start);
    assert.equal(cue.duration, end - start);
    assert.equal(Math.round(cue.duration * 16000), [74608, 35888][i]);
    assert.ok(cue.at + cue.duration < chapters[i + 2].at);
  }
});
test("question assets fit their slots and replies never overlap", () => {
  for (const [i, current] of cues.entries()) {
    if (i > 0) assert.ok(current.at >= cues[i - 1].at + cues[i - 1].duration);
    if (current.file === "original") continue;
    const wav = readFileSync(
      new URL("../public/tour-" + current.file + ".wav", import.meta.url),
    );
    const dataIndex = wav.indexOf("data");
    assert.equal(wav.toString("ascii", 8, 12), "WAVE");
    assert.equal(
      wav.readUInt32LE(dataIndex + 4) / wav.readUInt32LE(28),
      current.duration,
    );
  }
});
test("seeking into spoken passages keeps original end points", () => {
  const [first, next] = remainingClips(cues, 10.25);
  assert.equal(first.delay, 0);
  assert.equal(first.offset, cues[1].offset + 1);
  assert.equal(first.duration, cues[1].duration - 1);
  assert.equal(next.delay, 4.25);
  assert.deepEqual(remainingClips(cues, 21), []);
  assert.deepEqual(peaks([0.49, -1, 0, 0.25], 2), [1, 0.5]);
});
