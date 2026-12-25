import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ask, bulbul, dictate, transcribe, enrich } from "../lib/sarvam.mjs";
import { languages, speechCode } from "../lib/locales.mjs";
import { eligible } from "../lib/evidence.mjs";
const bytes = readFileSync(new URL("../public/amma0.wav", import.meta.url));
process.env.SARVAM_API_KEY = "test-only";
const snippets = [
  "நதி",
  "நதி river",
  "river",
  "नदी",
  "నది",
  "ನದಿ",
  "നദി",
  "নদী",
  "ਨਦੀ",
  "ନଦୀ",
  "નદી",
  "नदी",
];
test("All guide languages and mixed Tamil carry timestamps, Dictate and correct translation codes", async (t) => {
  let locale, utterance;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const { body } = opts;
    assert.equal(opts.redirect, "error");
    if (url.endsWith("/v2/dictate")) {
      assert.equal(
        body.get("language_code"),
        locale === "mixed" ? "ta-IN" : locale,
      );
      assert.equal(JSON.parse(body.get("style")).preset, "clean");
      return Response.json({ text: utterance + ".", degraded: null });
    }
    if (url.endsWith("/speech-to-text")) {
      assert.equal(body.get("language_code"), speechCode(locale));
      return Response.json({
        transcript: utterance,
        words: [{ text: utterance, start: 0, end: 0.8 }],
      });
    }
    const data = JSON.parse(body);
    if (url.endsWith("/translate")) {
      assert.equal(data.source_language_code, speechCode(locale));
      return Response.json({ translated_text: "The river." });
    }
    if (url.endsWith("/text-to-speech")) {
      assert.equal(data.model, "bulbul:v4-flash");
      assert.equal(data.language_code, speechCode(locale));
      assert.match(data.speaker, new RegExp("_" + locale.slice(0, 2) + "_"));
      return Response.json({ audios: [bytes.toString("base64")] });
    }
    assert.equal(data.model, "sarvam-105b");
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({ question: "Where?", title: "The river" }),
          },
        },
      ],
    });
  });
  assert.equal(languages.length, 12);
  for (const [i, [l]] of languages.entries()) {
    locale = l;
    utterance = snippets[i];
    const timed = await transcribe(bytes, l);
    const entry = await dictate(bytes, l);
    assert.equal(entry.diary, utterance + ".");
    assert(eligible({ ...timed, locale: l, clip: new Blob([bytes]) }));
    await enrich({ locale: l, transcript: utterance });
    if (l !== "mixed")
      assert.deepEqual(await bulbul(l.slice(0, 2), utterance), bytes);
  }
  assert.equal(speechCode("or-IN"), "od-IN");
});
test("Prism rejects low, malformed or missing evidence scores and returns only existing indices", async (t) => {
  let score;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (url.endsWith("/v2/systemone")) {
      const body = JSON.parse(opts.body);
      assert.equal(body.model, "sarvam-prism");
      assert.equal(JSON.parse(body.state).question, "कहाँ?");
      return Response.json({ answers: { answers: { noul: score } } });
    }
    assert(url.endsWith("/v2/chat/completions"));
    return Response.json({ choices: [{ message: { content: "1" } }] });
  });
  const query = {
    question: "कहाँ?",
    sources: [
      { locale: "en-IN", speaker: "Dad", words: ["By", "the", "river."] },
    ],
  };
  for (score of [0, 0.64, 1.1, "true", undefined, null])
    assert.equal((await ask(query)).match, null);
  score = 0.96;
  const result = await ask(query);
  assert.equal(result.verifiedBy, "Sarvam Prism");
  assert.deepEqual(result.match, {
    source: 0,
    first: 0,
    last: 2,
    translation: "",
  });
});
test("No unsupported locale, arbitrary speaker or broken WAV reaches Sarvam", async (t) => {
  const f = t.mock.method(globalThis, "fetch", async () => {
    throw Error();
  });
  await assert.rejects(() => bulbul("__proto__", "foo"));
  await assert.rejects(() => dictate(bytes, "other"));
  await assert.rejects(() => transcribe(bytes, "wrong"));
  await assert.rejects(() => dictate(Buffer.alloc(100), "ta-IN"));
  assert.equal(f.mock.callCount(), 0);
});
test("Dictate labels degraded output and rejects silence", async (t) => {
  let text = "Raw text";
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ degraded: "llm_timeout", text }),
  );
  assert.deepEqual(await dictate(bytes, "en-IN"), {
    diary: "Raw text",
    raw: true,
  });
  text = " ";
  await assert.rejects(() => dictate(bytes, "en-IN"), { status: 422 });
});

test("short Telugu notes are translated and verified without unnecessary ranking", async (t) => {
  let calls = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const data = JSON.parse(opts.body);
    calls.push(new URL(url).pathname);
    if (url.endsWith("/translate")) {
      assert.equal(data.source_language_code, "te-IN");
      return Response.json({
        translated_text: "Hear a story every 500 steps.",
      });
    }
    assert.equal(
      JSON.parse(data.state).englishGloss,
      "Hear a story every 500 steps.",
    );
    return Response.json({ answers: { answers: { noul: 0.95 } } });
  });
  const result = await ask({
    question: "How many steps?",
    sources: [
      {
        speaker: "Guide",
        locale: "te-IN",
        words: ["ప్రతి", "500", "అడుగులకు", "కథ."],
      },
    ],
  });
  assert.equal(result.match.last, 3);
  assert.deepEqual(calls, ["/translate", "/v2/systemone"]);
});
test("the authored sample caption cannot be applied to a changed recording", async (t) => {
  const [story] = JSON.parse(
    readFileSync(new URL("../lib/amma.json", import.meta.url)),
  );
  const source = {
    speaker: "Amma",
    locale: "ta-IN",
    words: story.words.map((w) => w.text),
  };
  let translated = 0;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (url.endsWith("/v2/chat/completions"))
      return Response.json({ choices: [{ message: { content: "2" } }] });
    if (url.endsWith("/translate")) {
      translated++;
      return Response.json({ translated_text: "We picked roses." });
    }
    return Response.json({ answers: { answers: { noul: 0.9 } } });
  });
  const q = { question: "What flowers did she pick?", sources: [source] };
  assert.equal(
    (await ask(q)).match.translation,
    "We picked jasmine on the way.",
  );
  source.words[12] = "ரோஜா";
  assert.equal((await ask(q)).match.translation, "We picked roses.");
  assert.equal(translated, 1);
});
