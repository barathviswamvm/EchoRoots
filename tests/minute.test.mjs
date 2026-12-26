import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  answerBounds,
  duration,
  lastStep,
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
test("the last-step experiment never changes the timed family walk", () => {
  const family = minuteAt(13, 15);
  const original = structuredClone(family);
  const locked = lastStep(family, false);
  assert.equal(locked.own, 1500);
  assert.equal(locked.other, 499);
  assert.equal(locked.unlocked, false);
  const unlocked = lastStep(family, true);
  assert.equal(unlocked.other, 500);
  assert.equal(unlocked.unlocked, true);
  assert.deepEqual(family, original);
  assert.equal(lastStep(minuteAt(2), true).unlocked, false);
});
test("every local exchange uses its own prompt durations, word split and source offsets", () => {
  const stories = JSON.parse(read("lib/family-stories.json"));
  assert.equal(Object.keys(stories).length, 10);
  for (const story of Object.values(stories)) {
    const { words, firstEnd, ask1Seconds, ask2Seconds, code } = story;
    const cues = minuteAudio(words, 2.8, story);
    for (const [n, seconds] of [ask1Seconds, ask2Seconds].entries()) {
      const ask = cues[1 + n * 2];
      const reply = cues[2 + n * 2];
      const bounds = answerBounds(words.length, n, story);
      const expected = n
        ? { first: firstEnd + 1, last: words.length - 1 }
        : { first: 0, last: firstEnd };
      assert.deepEqual(bounds, expected, code);
      assert.equal(ask.at, questionTime[n], code);
      assert.equal(ask.duration, seconds, code);
      assert.ok(Math.abs(reply.at - ask.at - seconds - 0.2) < 1e-6, code);
      assert.equal(reply.offset, words[expected.first].start, code);
      const end = words[expected.last].end;
      assert.ok(reply.duration > 0 && end <= story.seconds, code);
      assert.ok(Math.abs(reply.offset + reply.duration - end) < 1e-6, code);
      assert.ok(
        reply.at + reply.duration < (questionTime[n + 1] ?? scenes[3].at),
        code,
      );
      const resumed = remainingClips(cues, reply.at + reply.duration / 2)[0];
      assert.equal(resumed.file, "original", code);
      assert.ok(Math.abs(resumed.offset + resumed.duration - end) < 1e-6, code);
    }
  }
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
