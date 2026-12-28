import test from "node:test";
import assert from "node:assert/strict";
import { outdoor } from "../lib/outdoor-copy.mjs";
import { cues } from "../lib/workout.mjs";
import { intent } from "../lib/walk-talk.mjs";
import { directGoal, goalSpeech } from "../lib/voice-goal.mjs";

test("every outdoor language teaches a pause and a reviewable mixed-language goal", () => {
  assert.deepEqual(Object.keys(outdoor).sort(), Object.keys(cues).sort());
  for (const [language, copy] of Object.entries(outdoor)) {
    assert.deepEqual(Object.keys(copy), Object.keys(outdoor.en));
    assert(Object.values(copy).every((value) => value.trim()));
    assert.equal(intent(copy.example, language), "rest");
    assert.equal(directGoal(language, copy.example), 500);
    assert.match(goalSpeech(language, 500), /500.*250/u);
  }
});
test("Tamil and Hindi switches recognize distinct actions and safe mixed step requests", () => {
  for (const [lang, input, n] of [
    [
      "ta",
      "Amma, inniku konjam tired ah irukken. Let's do five hundred steps.",
      500,
    ],
    ["hi", "माँ, आज थोड़ा टायर्ड हूँ। लेट्स डू पाँच सौ स्टेप्स।", 500],
    ["ta", "Amma, inniku konjam tired ah irukken. Let's do 500 steps.", 500],
    ["ta", "அம்மா, இன்னிக்கு கொஞ்சம் டயர்டா இருக்கேன். லெட்ஸ் டூ ௫௦௧ ஸ்டெப்ஸ்.", 501],
    ["hi", "Maa, aaj thoda tired hoon. Let's walk 1,500 steps.", 1500],
    ["hi", "माँ, आज थोड़ा टायर्ड हूँ। लेट्स डू ७५० स्टेप्स।", 750],
  ]) {
    assert.equal(directGoal(lang, input), n);
    assert.equal(intent(input, lang), "rest");
  }
  for (const [input, verb] of [
    ["Amma, konjam slow ah polam", "slow"],
    ["थोड़ा slow चलो", "slow"],
    ["இன்னும் எவ்வளவு time?", "progress"],
    ["Kitna time baaki hai?", "progress"],
    ["Story sunao", "story"],
    ["Pause pannunga!", "rest"],
    ["Maa, break venum", "rest"],
  ])
    assert.equal(intent(input, "en"), verb, input);
});
test("ambiguous fatigue goals can pause the workout but cannot supply a goal", () => {
  for (const tail of [
    "50 or 100 steps",
    "500.1 steps",
    "500 km",
    "-500 steps",
    "500 steps tomorrow",
    "50000,00 steps",
    "51,000 steps",
    "49 steps",
  ]) {
    const phrase = "Amma, inniku konjam tired ah irukken. Let's do " + tail;
    assert.equal(intent(phrase, "ta"), "rest", tail);
    assert.notEqual(typeof directGoal("ta", phrase), "number", tail);
  }
  for (const text of [
    "Did she say pause karo?",
    "I'm not tired today. Let's do 500 steps.",
    "Who asked to slow ah nadakkalam?",
  ]) {
    assert.equal(intent(text, "en"), "question");
    assert.notEqual(typeof directGoal("en", text), "number");
  }
});
test("the spoken fatigue request pauses and proposes the specific count in each transcript", () => {
  const rows = [
    ["en", "I am tired today. Let's do 500 steps."],
    ["hi", "माँ, आज थोड़ा टायर्ड हूँ। लेट अस डू 500 स्टेप्स।"],
    ["ta", "அம்மா, இன்னைக்கு கொஞ்சம் டயர்ட்டா இருக்கேன். லெட்ஸ் டூ 500 ஸ்டெப்ஸ்."],
  ];
  for (const [l, phrase] of rows) {
    assert.equal(intent(phrase, l), "rest");
    assert.equal(directGoal(l, phrase), 500);
    assert.equal(directGoal(l, phrase.replace("500", "351")), 351);
    assert.notEqual(
      typeof directGoal(l, phrase.replace("500", "500 600")),
      "number",
    );
  }
});
