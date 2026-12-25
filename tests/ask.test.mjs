import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eligible, excerpt } from "../lib/evidence.mjs";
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

test("intact timed Tamil and mixed recordings are searchable, mislabeled clips are rejected", () => {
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
test("invalid, missing and out-of-range choices never reach translation", async (t) => {
  process.env.SARVAM_API_KEY = "mock";
  let content;
  t.mock.method(globalThis, "fetch", async (url) => {
    assert(url.endsWith("/v2/chat/completions"));
    return Response.json({ choices: [{ message: { content } }] });
  });
  for (content of ["0", "3", "-1", "2, 1", "invented quote"]) {
    assert.equal((await ask(request)).match, null);
  }
});
test("translates the selected sentence, checks relevance and preserves original word offsets", async (t) => {
  process.env.SARVAM_API_KEY = "mock";
  const body = {
    ...request,
    sources: [{ speaker: "Other", words: ["மழை"] }, ...request.sources],
  };
  let offline = false,
    supported = true,
    sentence = 2;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const data = JSON.parse(opts.body);
    const original = words
      .slice(sentence === 2 ? 0 : 5, sentence === 2 ? 5 : undefined)
      .map((w) => w.text)
      .join(" ");
    if (url.endsWith("/translate")) {
      assert.equal(data.input, original);
      assert.equal(data.target_language_code, "en-IN");
      if (offline) return new Response("", { status: 503 });
      return Response.json({
        translated_text: "Insects were the first animals to fly.",
      });
    }
    if (url.endsWith("/v2/systemone")) {
      assert.equal(data.model, "sarvam-prism");
      assert.equal(data.questions.answers.type, "noul");
      assert.equal(JSON.parse(data.state).passage, original);
      return Response.json({
        answers: { answers: { noul: supported ? 0.95 : 0.12 } },
      });
    }
    assert.equal(JSON.parse(data.messages[1].content).sentences.length, 3);
    return Response.json({
      choices: [{ message: { content: String(sentence) } }],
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
  sentence = 3;
  assert.deepEqual((await ask(body)).match, {
    source: 1,
    first: 5,
    last: 16,
    translation: "",
  });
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

test("resolve follow-ups against previous passages before independent retrieval and verification", async (t) => {
  process.env.SARVAM_API_KEY = "mock";
  const history = [{ question: request.question, source: 0, first: 0 }];
  const question = "How did that help them?";
  let checks = 0;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (url.endsWith("/translate")) {
      if (body.input === request.sources[0].words.slice(0, 5).join(" "))
        return Response.json({
          translated_text: "Insects were the first to fly.",
        });
      assert.equal(body.input, request.sources[0].words.slice(5).join(" "));
      return Response.json({ translated_text: "They could escape." });
    }
    if (url.endsWith("/v2/systemone")) {
      assert.equal(JSON.parse(body.state).context.question, request.question);
      return Response.json({ answers: { answers: { noul: 0.96 } } });
    }
    const data = JSON.parse(body.messages[1].content);
    const resolved = "How does flying help insects?";
    if (data.previous) {
      assert.equal(data.followUp, question);
      assert.deepEqual(data.previous, [
        {
          question: request.question,
          speaker: "Reader",
          quote: request.sources[0].words.slice(0, 5).join(" "),
        },
      ]);
      return Response.json({ choices: [{ message: { content: resolved } }] });
    }
    assert.equal(data.question, resolved);
    assert.equal(data.previous, undefined);
    if (data.passages) {
      assert.equal(data.passages[0].previousAnswer, true);
      assert.equal(data.passages[1].text, "They could escape.");
      assert.equal(data.followUp, question);
    }
    checks++;
    // Even when first retrieval repeats the old answer, the contextual
    // check can pick the next sentence containing the requested detail.
    return Response.json({
      choices: [{ message: { content: data.sentences ? "1" : "2" } }],
    });
  });
  const result = await ask({ ...request, question, history });
  assert.equal(checks, 2);
  assert.equal(result.resolved, "How does flying help insects?");
  assert.deepEqual(result.match, {
    source: 0,
    first: 5,
    last: 16,
    translation: "They could escape.",
  });
});
test("reject fabricated passages, stale references and excess history before searching", async () => {
  const turn = { source: 0, first: 0, question: "What flew?" };
  for (const history of [
    [{ ...turn, quote: "Fake" }],
    [{ ...turn, first: 1 }],
    [{ ...turn, source: 4 }],
    Array(5).fill(turn),
  ]) {
    await assert.rejects(() => ask({ ...request, history }), { status: 400 });
  }
});
