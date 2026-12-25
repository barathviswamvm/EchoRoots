import { test } from "node:test";
import assert from "node:assert/strict";
import { detectPause, endCommand } from "../lib/listening.mjs";

test("silence and a single click do not submit an empty question", () => {
  const detect = detectPause();
  assert.equal(detect(100, 0.1), "listen");
  assert.equal(detect(5000, 0.004), "listen");
  assert.equal(detect(7000, 0), "quiet");
});
test("allow a pause mid-question, then stop after the last spoken word", () => {
  const detect = detectPause();
  for (const t of [300, 350, 400]) assert.equal(detect(t, 0.05), "listen");
  assert.equal(detect(1550, 0), "listen");
  assert.equal(detect(1600, 0.03), "listen");
  assert.equal(detect(3000, 0), "listen");
  assert.equal(detect(3050, 0), "finish");
});
test("an open microphone is bounded even in a noisy room", () => {
  const detect = detectPause();
  for (let t = 50; t < 20000; t += 50) assert.equal(detect(t, 0.1), "listen");
  assert.equal(detect(20000, 0.1), "finish");
});

test("spoken stop commands end the session without intercepting normal questions", () => {
  for (const q of [
    "Stop.",
    "Stop listening!",
    "Please end the conversation.",
    "That’s all.",
    "Cancel",
    "Goodbye.",
  ])
    assert.ok(endCommand(q));
  for (const q of [
    "When did they stop?",
    "Why did she cancel?",
    "Who said goodbye?",
  ])
    assert.ok(!endCommand(q));
});
