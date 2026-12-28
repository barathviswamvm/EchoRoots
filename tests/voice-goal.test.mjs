import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  canonicalCommand,
  directGoal,
  goalSpeech,
} from "../lib/voice-goal.mjs";
import { readGoal, interpretGoal } from "../lib/voice-goal-server.mjs";
import copy from "../lib/voice-goal-copy.json" with { type: "json" };
import { languages, speechCode } from "../lib/locales.mjs";
import { Problem } from "../lib/sarvam.mjs";
const locales = languages
  .filter(([code]) => code !== "mixed")
  .map(([code]) => code.slice(0, 2));
process.env.SARVAM_API_KEY = "voice-goal-test";

test("all 11 examples recognize their displayed phrase and read back an odd goal at its actual midpoint", () => {
  assert.equal(Object.keys(copy).length, 11);
  for (const language of locales) {
    assert.deepEqual(Object.keys(copy[language]), Object.keys(copy.en));
    for (const [name, v] of Object.entries(copy[language])) {
      assert(v.trim().length > 0);
      if (language !== "en") assert.notEqual(v, copy.en[name]);
    }
    assert.equal(directGoal(language, copy[language].phrase + "."), 1000);
    for (const goal of [50, 351, 1000, 50000]) {
      const cue = goalSpeech(language, goal);
      assert(cue.length < 400);
      assert.deepEqual(cue.match(/[0-9]+/g), [
        String(goal),
        String(Math.ceil(goal / 2)),
      ]);
    }
  }
});

test("spoken goals accept Indian numeral systems and reject multiple values, durations and impossible goals", () => {
  for (const digits of [
    "१२३४",
    "১২৩৪",
    "੧੨੩੪",
    "૧૨૩૪",
    "୧୨୩୪",
    "௧௨௩௪",
    "౧౨౩౪",
    "೧೨೩೪",
    "൧൨൩൪",
  ]) {
    assert.equal(canonicalCommand(digits), "1234");
    assert.equal(directGoal("en", digits), 1234);
  }
  assert.equal(directGoal("hi", "आज मुझे १,५०० कदम चलना है।"), 1500);
  assert.equal(directGoal("en", "Set my goal to 50,000 steps."), 50000);
  assert.equal(directGoal("ta", "இன்று 1000 அடிகள் நடக்க வேண்டும்"), 1000);
  assert.equal(directGoal("ta", "இன்று ஆயிரம் அடிகள் நடக்க வேண்டும்"), 1000);
  for (const t of [
    "",
    "50,001",
    "0",
    "-100 steps",
    "50 to 200 steps",
    "1.5 km",
    "200 minutes",
    "1500.5 steps",
    "200 or 300 steps",
    "5,00 steps",
    "200-300",
    "४९ कदम",
    "100,000,000",
  ]) {
    assert.equal(directGoal("en", t), null, t);
  }
  for (const g of [null, -10, 49, 3.4, 100000, 999.25, "1000", "1000 steps!"]) {
    assert.equal(goalSpeech("en", g), null);
  }
  for (const code of [
    "mixed",
    "__proto__",
    "od",
    "constructor",
    "en-IN",
    null,
  ]) {
    assert.equal(goalSpeech(code, 1000), null);
    assert.equal(directGoal(code, "1000"), null);
  }
});

test("recorded commands use the selected speech locale, return a draft and never send playback text to recognition", async (t) => {
  let language;
  const wav = readFileSync(new URL("../public/family/ta.wav", import.meta.url));
  const spy = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert(url.endsWith("/speech-to-text"));
    const form = options.body;
    assert.equal(form.get("language_code"), speechCode(language + "-IN"));
    assert.equal(form.get("model"), "saaras:v4");
    assert.equal(form.get("file").size, wav.length);
    return Response.json({ transcript: copy[language].phrase });
  });
  for (language of locales)
    assert.deepEqual(await readGoal(language, wav), {
      transcript: copy[language].phrase,
      goal: 1000,
    });
  await assert.rejects(readGoal("mixed", wav), Problem);
  await assert.rejects(readGoal("en", Buffer.from("broken WAV")), Problem);
  assert.equal(spy.mock.callCount(), 11);
});

test("unfamiliar number phrases use bounded Sarvam interpretation, rejecting missing quotes, altered digits and invented targets", async (t) => {
  let reply, speech;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert(url.endsWith("/v2/chat/completions"));
    const data = JSON.parse(options.body);
    assert.equal(data.model, "sarvam-105b");
    assert.equal(data.response_format.json_schema.strict, true);
    assert.deepEqual(JSON.parse(data.messages[1].content), { speech });
    return Response.json({
      choices: [{ message: { content: JSON.stringify(reply) } }],
    });
  });
  speech = "Walk me through fifteen hundred steps today";
  reply = { steps: 1500, numberWords: "fifteen hundred" };
  assert.equal(await interpretGoal("en", speech), 1500);
  speech = "I’m aiming for 1,500 steps";
  reply = { steps: 2000, numberWords: "1,500" };
  assert.equal(await interpretGoal("en", speech), null);
  for (reply of [
    null,
    {},
    { steps: 1500, numberWords: "two thousand" },
    { steps: 1500, numberWords: "" },
    { steps: 51000, numberWords: "1,500" },
    { steps: "1500", numberWords: "1,500" },
  ])
    assert.equal(await interpretGoal("en", speech), null);
});

test("plain step counts work without model inference in every edition", () => {
  const counts = {
    en: "2,000 steps",
    hi: "२००० कदम",
    ta: "௨௦௦௦ அடிகள்",
    mr: "२००० पावले",
    te: "౨౦౦౦ అడుగులు",
    kn: "೨೦೦೦ ಹೆಜ್ಜೆಗಳು",
    ml: "൨൦൦൦ ചുവടുകൾ",
    bn: "২০০০ পা",
    pa: "੨੦੦੦ ਕਦਮ",
    gu: "૨૦૦૦ પગલાં",
    or: "୨୦୦୦ ପାଦ",
  };
  for (const l of locales) assert.equal(directGoal(l, counts[l]), 2000, l);
  assert.equal(directGoal("ta", "ஆயிரம் அடிகள்"), 1000);
  assert.equal(directGoal("hi", "एक हजार कदम"), 1000);
  assert.equal(directGoal("en", "one thousand steps"), 1000);
});
test("recognises first-person Hindi walk goals while preserving ambiguity checks", () => {
  assert.equal(directGoal("hi", "आज मैं 350 कदम चलना चाहती हूँ।"), 350);
  assert.equal(directGoal("hi", "मैं २,३४५ कदम चलना चाहता हूँ।"), 2345);
  assert.notEqual(directGoal("hi", "मैं 350 कदम नहीं चलना चाहती हूँ।"), 350);
  assert.equal(directGoal("hi", "आज मैं 350 या 750 कदम चलना चाहती हूँ।"), null);
});
test("extracts an explicit Hindi target without choosing among alternatives", () => {
  assert.equal(directGoal("hi", "आज मेरा लक्ष्य 750 कदम है।"), 750);
  assert.equal(directGoal("hi", "मेरा लक्ष्य १,५०० कदम है।"), 1500);
  assert.notEqual(directGoal("hi", "आज मेरा लक्ष्य 750 कदम नहीं है।"), 750);
  assert.equal(directGoal("hi", "मेरा लक्ष्य 750 या 850 कदम है।"), null);
  assert.equal(directGoal("hi", "मेरा लक्ष्य ५१,००० कदम है।"), null);
});

import { spokenCardinal } from "../lib/spoken-cardinal.mjs";
test("written counts and numeric counts agree without a model conversion", async (t) => {
  const spy = t.mock.method(globalThis, "fetch", async () => {
    throw Error("No service should be needed");
  });
  for (const [words, n] of [
    ["seven hundred and fifty", 750],
    ["three hundred fifty", 350],
    ["five hundred and seventy-five", 575],
    ["fifty", 50],
    ["forty-nine thousand nine hundred and ninety-nine", 49999],
    ["one thousand and one", 1001],
    ["fifty thousand", 50000],
  ]) {
    assert.equal(
      await interpretGoal("en", "My goal is " + words + " steps."),
      n,
    );
    assert.equal(
      directGoal("en", "I want to walk " + words + " steps today"),
      n,
    );
    assert.equal(directGoal("en", "My goal is " + n + " steps."), n);
  }
  assert.equal(spy.mock.callCount(), 0);
  for (const phrase of [
    "",
    "one thousand thousand",
    "ten or twelve",
    "fifty to sixty",
    "two hundreds",
    "sixty - five",
    "five hundred and",
    "not one hundred",
    "two and three",
    "hundred",
    "a hundred fifty hundred",
  ])
    assert.equal(spokenCardinal(phrase), null, phrase);
  assert.equal(
    directGoal("en", "My goal is fifty thousand and one steps"),
    null,
  );
});
test("a correctly quoted English number cannot be changed by model inference", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              steps: 575,
              numberWords: "seven hundred and fifty",
            }),
          },
        },
      ],
    }),
  );
  assert.equal(
    await interpretGoal("en", "I'm thinking of seven hundred and fifty steps"),
    null,
  );
});
