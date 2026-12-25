import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eligible, locate, excerpt } from "../lib/evidence.mjs";
import { ask, validWave } from "../lib/sarvam.mjs";

const { words, transcript } = JSON.parse(
  readFileSync(new URL("../lib/flight.json", import.meta.url)),
);
const original = readFileSync(new URL("../public/flight.wav", import.meta.url));
const clip = new Blob([original], { type: "audio/wav" });
const story = { clip, words, transcript, locale: "ta-IN" };
const request = {
  question: "Which animals were first to fly?",
  sources: [{ speaker: "Reader", words: words.map((w) => w.text) }],
};

test("only intact timed Tamil and mixed recordings are searchable", () => {
  assert(eligible(story));
  assert(eligible({ ...story, locale: "mixed" }));
  for (const patch of [
    { clip: null },
    { locale: "en-IN" },
    { words: [] },
    { words: words.slice(1) },
    { transcript: "edited" },
    { words: [...words].reverse() },
    { words: [{ ...words[0], end: 90 }, ...words.slice(1)] },
  ]) {
    assert(!eligible({ ...story, ...patch }));
  }
});
test("exact passage preserves PCM bytes and ends at the selected boundary", async () => {
  for (const [first, last] of [
    [0, 4],
    [5, 16],
    [8, 10],
  ]) {
    const part = await excerpt(clip, words, first, last);
    const bytes = Buffer.from(await part.audio.arrayBuffer());
    assert(validWave(bytes));
    assert.deepEqual(
      bytes.subarray(44),
      original.subarray(
        44 + 32000 * words[first].start,
        44 + 32000 * words[last].end,
      ),
    );
  }
  await assert.rejects(() => excerpt(clip, words, 4, 2));
  await assert.rejects(() => excerpt(clip, words, 0, 17));
  await assert.rejects(() => excerpt(new Blob(["abc"]), words, 0, 1));
});
test("unique whole words required, punctuation optional", () => {
  const text = ["பூ", "மலர்.", "பூ"];
  assert.equal(locate(text, "பூ"), null);
  assert.equal(locate(text, "பூ பூ"), null);
  assert.equal(locate(text, "மல"), null);
  assert.deepEqual(locate(text, "மலர் பூ"), { first: 1, last: 2 });
});
test("unsupported, invented or multi-sentence quotes never reach translation", async (t) => {
  process.env.SARVAM_API_KEY = "mock";
  let answer;
  t.mock.method(globalThis, "fetch", async (url) => {
    assert(url.endsWith("/v2/chat/completions"));
    return Response.json({
      choices: [{ message: { content: JSON.stringify(answer) } }],
    });
  });
  for (answer of [
    { sentence: 0, quote: "" },
    { sentence: 1, quote: "நீலப் புடவை" },
    { sentence: 93, quote: transcript },
  ]) {
    assert.equal((await ask(request)).match, null);
  }
});
test("translates only the identified source passage and ignores provider offsets", async (t) => {
  process.env.SARVAM_API_KEY = "mock";
  const body = {
    ...request,
    sources: [{ speaker: "Other", words: ["மழை"] }, ...request.sources],
  };
  const quote = words
    .slice(0, 5)
    .map((w) => w.text)
    .join(" ");
  let offline = false,
    supported = true;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const data = JSON.parse(opts.body);
    if (url.endsWith("/translate")) {
      assert.equal(data.input, quote);
      assert.equal(data.target_language_code, "en-IN");
      if (offline) return new Response("", { status: 503 });
      return Response.json({
        translated_text: "Insects were the first animals to fly.",
      });
    }
    if (data.response_format.json_schema.name === "support") {
      assert.equal(
        JSON.parse(data.messages[1].content).passage,
        offline ? quote : "Insects were the first animals to fly.",
      );
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                answer: supported ? (offline ? "பூச்சிகளே" : "Insects") : "",
              }),
            },
          },
        ],
      });
    }
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({ sentence: 2, quote, start: 0, end: 999 }),
          },
        },
      ],
    });
  });
  const { match } = await ask(body);
  assert.deepEqual(match, {
    source: 1,
    first: 0,
    last: 4,
    translation: "Insects were the first animals to fly.",
  });
  supported = false;
  assert.equal((await ask(body)).match, null);
  supported = true;
  offline = true;
  assert.deepEqual((await ask(body)).match, { ...match, translation: "" });
});
test("reject unexpected audio, oversized archives and empty questions before an API call", async () => {
  for (const extra of [
    { audio: "base64" },
    { sources: Array(21).fill(request.sources[0]) },
    { question: " " },
  ]) {
    await assert.rejects(() => ask({ ...request, ...extra }), { status: 400 });
  }
});
