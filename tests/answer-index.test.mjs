import test from "node:test";
import assert from "node:assert/strict";
import { ask } from "../lib/sarvam.mjs";
import { checkIntegrity } from "../build-tools/answer-integrity.mjs";
import { readQuestion, requestAnswer } from "../lib/answer-request.mjs";
import { indexedCandidate, indexedTranscript } from "../lib/answer-index.mjs";
import { probes } from "../build-tools/answer-cases.mjs";
import first from "../lib/family-stories.json" with { type: "json" };
import extras from "../lib/family-extras.json" with { type: "json" };
import integrity from "../docs/answer-checks/integrity.json" with { type: "json" };
import mixed from "../docs/answer-checks/mixed.json" with { type: "json" };
import absent from "../docs/answer-checks/absent.json" with { type: "json" };

const source = {
  locale: "hi-IN",
  speaker: first.hi.mom,
  words: first.hi.words.map((w) => w.text),
};
const askHi = (question, sources = [source]) => ask({ question, sources });
function mockModels(t, score = 0.99) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push(body);
    if (url.endsWith("/translate"))
      return Response.json({ translated_text: "Edited." });
    if (url.endsWith("/v2/systemone"))
      return Response.json({ answers: { answers: { noul: score } } });
    assert(url.endsWith("/v2/chat/completions"));
    return Response.json({ choices: [{ message: { content: "1" } }] });
  });
  return calls;
}
process.env.SARVAM_API_KEY = "test-only";

test("All 66 authored addresses return exact source bytes for eleven locales and 33 WAVs", async () => {
  const rows = await checkIntegrity();
  assert.deepEqual(rows, integrity);
  assert.equal(Object.keys(rows).length, 11);
  for (const r of Object.values(rows)) {
    assert.equal(r.stories, 3);
    assert.equal(r.excerpts, 6);
  }
});
test("The published code-switched queries do not resolve to prepared answers", () => {
  assert.equal(new Set(probes.map(([code]) => code)).size, 11);
  for (const [code, text, n, missing] of probes) {
    const story = first[code] ?? extras["en-1"];
    const lines = indexedTranscript(
      code + "-IN",
      story.words.map((w) => w.text),
    );
    for (const q of [text, missing])
      assert.equal(indexedCandidate(lines, q), null);
    const expected = [lines[n - 1].first, lines[n - 1].last];
    assert.deepEqual(
      mixed.rows.find((r) => r.code === code && r.question === text)?.expected,
      expected,
    );
    assert.equal(
      absent.rows.find((r) => r.code === code && r.question === missing)
        ?.expected,
      null,
    );
  }
});
test("Prepared first question skips ranking and translation but requires a fresh Prism decision", async (t) => {
  const calls = mockModels(t);
  const q = first.hi.q1.replace("?", "").replaceAll(" ", "  ");
  const result = await askHi(q);
  assert.equal(result.match.first, 0);
  assert.equal(result.match.last, first.hi.firstEnd);
  assert.equal(
    result.match.translation,
    "My grandfather taught me to cycle in the field.",
  );
  assert.deepEqual(
    calls.map((c) => c.model),
    ["sarvam-prism"],
  );
  const second = await askHi(first.hi.q2);
  assert.equal(second.match.first, first.hi.firstEnd + 1);
  const state = JSON.parse(calls[1].state);
  assert.equal(
    state.precedingSentence,
    source.words.slice(0, first.hi.firstEnd + 1).join(" "),
  );
  assert.equal(
    state.passage,
    source.words.slice(first.hi.firstEnd + 1).join(" "),
  );
});
test("No prepared question, compound request or missing field can override a declined Prism verdict", async (t) => {
  const calls = mockModels(t, 0.24);
  for (const q of [
    first.hi.q1,
    first.hi.q1 + " And how much did it cost?",
    first.hi.q1.replace("?", " और उसकी कीमत क्या थी?"),
    "What colour was the bike?",
  ]) {
    calls.length = 0;
    const answer = await askHi(q);
    assert.equal(answer.match, null);
    assert.equal(calls.at(-1).model, "sarvam-prism");
    assert.equal(calls.length, q === first.hi.q1 ? 1 : 2);
  }
});
test("Edited words, changed locale and duplicate samples fall back to live selection", async (t) => {
  const calls = mockModels(t);
  for (const sources of [
    [{ ...source, words: [...source.words.slice(0, -1), "बदला।"] }],
    [{ ...source, locale: "mr-IN" }],
    [source, source],
  ]) {
    calls.length = 0;
    const result = await askHi(first.hi.q1, sources);
    assert.equal(calls[0].model, "sarvam-105b-conversations");
    assert.equal(
      result.match.translation,
      sources.length === 1
        ? "Edited."
        : "My grandfather taught me to cycle in the field.",
    );
  }
});
test("Deadline also cancels a hanging JSON body, and closing a conversation cancels immediately", async (t) => {
  const controls = [];
  t.mock.method(globalThis, "fetch", async (_, opts) => {
    controls.push(opts.signal);
    return {
      json: () =>
        new Promise((resolve, reject) =>
          opts.signal.addEventListener(
            "abort",
            () => reject(opts.signal.reason),
            { once: true },
          ),
        ),
    };
  });
  const session = new AbortController();
  await assert.rejects(
    readQuestion("/api/ask", "{}", "application/json", session.signal, 10),
    /Search failed/,
  );
  assert(controls[0].aborted && !session.signal.aborted);
  const pending = requestAnswer({ question: "Where?" }, session.signal);
  await new Promise((resolve) => setImmediate(resolve));
  session.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert(controls[1].aborted);
  await assert.rejects(requestAnswer({}, session.signal), {
    name: "AbortError",
  });
  assert.equal(controls.length, 2);
});
