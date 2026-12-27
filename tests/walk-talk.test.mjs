import test from "node:test";
import assert from "node:assert/strict";
import {
  chatCopy,
  intent,
  replyText,
  remainingId,
  verbs,
} from "../lib/walk-talk.mjs";
import { stopPhrase } from "../lib/listening.mjs";
import { cues } from "../lib/workout.mjs";

test("native workout commands teach exactly the phrases they accept", () => {
  assert.deepEqual(Object.keys(chatCopy).sort(), Object.keys(cues).sort());
  for (const [code, strings] of Object.entries(chatCopy)) {
    for (const key of verbs) {
      for (const input of strings[key].split("|")) {
        assert.equal(intent(input, code), key, code + " " + input);
      }
    }
    assert.equal(intent(stopPhrase(code + "-IN"), code), "end");
    assert.equal(intent("Stop listening!", code), "end");
    assert.equal(intent("How much further?", code), "progress");
    assert.equal(intent("Let's slow down.", code), "slow");
  }
});

test("commands change the walk only for full utterances", () => {
  for (const text of [
    "Where did you stop?",
    "Did Amma slow down?",
    "When did you say I need a break?",
    "What happened after that?",
    "Tell me more.",
  ])
    assert.equal(intent(text, "en"), "question");
  assert.equal(intent("Amma, how much further?", "en"), "progress");
  assert.equal(intent("I’m getting tired!", "en"), "rest");
  assert.equal(intent("அம்மா, கதை சொல்லு", "ta"), "story");
  assert.equal(intent("माँ, धीरे चलो।", "hi"), "slow");
  assert.equal(intent("अम्मा कब आराम कर रही थी?", "hi"), "question");
});

test("Bulbul receives only finite server-authored walking replies", () => {
  for (const code of Object.keys(cues)) {
    for (const id of [
      "reduced",
      "miss",
      ...Array.from({ length: 15 }, (_, i) => "left-" + (i + 1)),
    ]) {
      const text = replyText(code, id);
      assert(text.length > 0 && text.length <= 400);
      assert(!text.includes("#"));
    }
    for (const bad of [
      null,
      [],
      {},
      ["reduced"],
      "constructor",
      "__proto__",
      "left-0",
      "left-16",
      "left-1.5",
      "left-2 hello",
      "Arbitrary words",
    ]) {
      assert.equal(replyText(code, bad), "");
      assert.equal(replyText(bad, "reduced"), "");
    }
  }
  assert.equal(remainingId(900), "left-15");
  assert.equal(remainingId(60.1), "left-2");
  assert.equal(remainingId(0.1), "left-1");
  for (const n of [0, -1, Infinity, NaN, 901]) assert.equal(remainingId(n), "");
});
