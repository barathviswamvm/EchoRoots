import { test } from "node:test";
import assert from "node:assert/strict";
import {
  detectPause,
  endCommand,
  listeningHint,
  stopPhrase,
} from "../lib/listening.mjs";
import { languages } from "../lib/locales.mjs";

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

test("the displayed command ends a session in every microphone language", () => {
  for (const [locale] of languages.filter(([code]) => code !== "mixed")) {
    const word = stopPhrase(locale);
    if (locale !== "en-IN") assert.doesNotMatch(word, /[a-z]/i);
    const hint = listeningHint(locale.slice(0, 2), locale);
    assert.ok(hint.includes(word));
    assert.match(hint, /7.*3/);
    assert.ok(endCommand(word.normalize("NFD") + "।", locale));
    assert.ok(endCommand("Please stop.", locale));
    assert.ok(!endCommand("Who said " + word + "?", locale));
  }
  assert.match(listeningHint("hi", "ta-IN"), /हर जवाब.*நிறுத்து/);
  assert.equal(endCommand("बातचीत बंद करो।", "hi-IN"), true);
  assert.equal(endCommand("रुको", "ta-IN"), false);
  assert.equal(endCommand("रुको किसने कहा?", "hi-IN"), false);
  assert.equal(endCommand("बस कहाँ रुकी?", "hi-IN"), false);
});
