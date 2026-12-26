import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  duration,
  minuteAt,
  minuteAudio,
  scenes,
  questionTime,
} from "../lib/minute.mjs";
import { questions, remainingClips } from "../lib/tour.mjs";
const read = (path) => readFileSync(new URL("../" + path, import.meta.url));
const [{ words }] = JSON.parse(read("lib/amma.json"));

test("one minute contains five seekable chapters and both walkers must finish", () => {
  assert.equal(duration, 60);
  assert.deepEqual(
    scenes.map((s) => s.at),
    [0, 12, 22, 39, 49],
  );
  scenes.forEach(({ at }, i) => assert.equal(minuteAt(at).scene, i));
  for (const minutes of [5, 10, 15]) {
    assert.equal(minuteAt(0, minutes).part.total, 60 * minutes);
    assert.equal(minuteAt(4, minutes).part.index, 1);
    assert.equal(minuteAt(9, minutes).part.index, 2);
    assert.equal(minuteAt(12, minutes).own, 100 * minutes);
    assert.equal(minuteAt(18.49, minutes).unlocked, false);
    assert.equal(minuteAt(18.5, minutes).unlocked, true);
  }
  assert.equal(minuteAt(59.99).complete, false);
  assert.equal(minuteAt(61).seconds, 60);
  assert.equal(minuteAt(60).complete, true);
  assert.equal(minuteAt(-1).own, 0);
  assert.equal(minuteAt(NaN).scene, 0);
});
test("the two original Tamil answers and resumed clips stay inside their transcript bounds", () => {
  const cues = minuteAudio(words, 5);
  assert.deepEqual(
    cues.map((c) => c.file),
    ["warm", "q1", "original", "q2", "original"],
  );
  assert.ok(cues[0].at + cues[0].duration < 4);
  for (const [i, q] of questions.entries()) {
    const clip = cues[2 + 2 * i];
    assert.equal(minuteAt(questionTime[i]).question, i);
    assert.equal(clip.offset, words[q.first].start);
    assert.equal(clip.offset + clip.duration, words[q.last].end);
    assert.ok(clip.at + clip.duration < (questionTime[i + 1] || 39));
    const left = remainingClips(cues, clip.at + 1)[0];
    assert.ok(Math.abs(left.offset + left.duration - words[q.last].end) < 1e-6);
  }
  assert.deepEqual(remainingClips(cues, 39), []);
});
test("every tour voice has a bundled audio sample", () => {
  for (const l of [
    "en",
    "hi",
    "ta",
    "te",
    "kn",
    "ml",
    "gu",
    "mr",
    "pa",
    "or",
    "bn",
  ]) {
    const audio = read("public/minute/" + l + ".wav");
    assert.equal(audio.toString("ascii", 0, 4), "RIFF");
    assert.equal(audio.toString("ascii", 8, 12), "WAVE");
    assert.ok(audio.length > 20000);
  }
});
