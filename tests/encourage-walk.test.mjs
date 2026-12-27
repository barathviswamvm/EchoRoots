import test from "node:test";
import assert from "node:assert/strict";
import { restCopy } from "../lib/encourage-copy.mjs";
import { earnedCheer, simulatedPace } from "../lib/encourage-walk.mjs";
import { cues } from "../lib/workout.mjs";
import { intent, replyText } from "../lib/walk-talk.mjs";

const note = (transcript, lang = "en") => ({
  id: "private",
  locale: lang + "-IN",
  transcript,
  clip: new Blob([new Uint8Array(32044)]),
  words: [{ text: transcript, start: 0, end: 1 }],
});

test("All coach languages recognize tiredness, including English code switching, and offer a fixed localized rest cue", () => {
  assert.deepEqual(Object.keys(restCopy).sort(), Object.keys(cues).sort());
  for (const [lang, row] of Object.entries(restCopy)) {
    assert(Object.values(row).every(Boolean));
    if (lang !== "en")
      assert(
        Object.values(row).every(
          (v) => !Object.values(restCopy.en).includes(v),
        ),
      );
    assert.equal(intent("I’m tired today!", lang), "rest");
    for (const variant of row.tired.split("|")) {
      assert.equal(intent(variant + "!", lang), "rest", variant);
      assert.equal(intent("Did she say " + variant + "?", lang), "question");
    }
    assert.equal(replyText(lang, "encourage"), row.line);
    const source = note(row.match.split("|")[0], lang);
    assert.equal(earnedCheer([source], lang, false), source);
  }
  for (const invalid of ["__proto__", "constructor", "und", null])
    assert.equal(replyText(invalid, "encourage"), "");
  assert.equal(replyText("en", "encourage:my recording"), "");
});

test("The preview never reads family material. Only an eligible whole note can be offered in a real workout", () => {
  const source = note("I’m proud of you!");
  assert.equal(earnedCheer([source], "en", true), null);
  assert.equal(earnedCheer([source], "ta", false), null);
  assert.equal(earnedCheer([], "en", false), null);
  const rejected = [
    { ...source, id: "home-en" },
    { ...source, clip: undefined },
    { ...source, words: [] },
    { ...source, clip: new Blob([new Uint8Array(500000)]) },
    note("I'm not proud of you"),
    note("She never said I’m proud of you"),
    { ...note("Too far"), translated: "I'm proud of you" },
  ];
  assert.equal(earnedCheer(rejected, "en", false), null);
  assert.equal(earnedCheer([...rejected, source], "en", false), source);
});

test("Choosing easy changes just the remaining brisk portion while preserving prior simulated step credit", () => {
  for (const minutes of [5, 10, 15]) {
    const total = minutes * 60;
    assert.equal(simulatedPace(total, total).steps, minutes * 88);
    for (const point of [0, total / 5, total * 0.5, total * 0.8, total]) {
      assert.equal(
        simulatedPace(total, point, point).steps,
        simulatedPace(total, point).steps,
      );
      assert.equal(
        simulatedPace(total, total, point).steps,
        minutes * 88 -
          Math.max(0, total * 0.8 - Math.max(total * 0.2, point)) * 0.4,
      );
    }
    assert.equal(simulatedPace(total, total * 0.5, total * 0.3).cadence, 72);
    assert.equal(simulatedPace(total, total * 0.5).cadence, 96);
  }
});
