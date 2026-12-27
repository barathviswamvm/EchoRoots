import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { conversationTurn } from "../lib/conversation-turn.mjs";
import { measure } from "../lib/measurement.mjs";
import { languages, speechCode } from "../lib/locales.mjs";
import { validWave, Problem } from "../lib/sarvam.mjs";
import labels from "../lib/conversation-copy.json" with { type: "json" };
import primary from "../lib/family-stories.json" with { type: "json" };
import extra from "../lib/family-extras.json" with { type: "json" };

const note = {
  consent: true,
  from: "ta",
  to: "hi",
  transcript: "அம்மா என்னுடன் நடந்தார்.",
};
const hindi = "माँ मेरे साथ चलीं।";
const question = "आप दोनों कहाँ चले थे?";
const all = languages
  .filter((x) => x[0] !== "mixed")
  .map((x) => x[0].slice(0, 2));
const path = (name) => new URL("../public" + name, import.meta.url);
process.env.SARVAM_API_KEY = "conversation-unit-test";

test("11 conversation screens and fictional samples are complete and playable in the live pipeline", () => {
  assert.equal(all.length, 11);
  for (const from of all) {
    const labelsHere = labels[from];
    assert.deepEqual(Object.keys(labelsHere), Object.keys(labels.en));
    for (const [key, value] of Object.entries(labelsHere)) {
      assert.ok(value.trim().length, key);
      if (from !== "en")
        assert.notEqual(value, labels.en[key], from + " " + key);
    }
    const sample = primary[from] ?? extra[from + "-1"];
    assert.equal(sample.id, "home-" + from);
    assert.equal(validWave(readFileSync(path(sample.audio))), true, from);
  }
});

test("private transcript needs consent and disallows extra fields, audio and unknown or identical languages", async (t) => {
  const spy = t.mock.method(globalThis, "fetch", () => {
    throw Error();
  });
  for (const changes of [
    { consent: false },
    { consent: undefined },
    { from: "mixed" },
    { to: "missing" },
    { to: "ta" },
    { audio: "private" },
    { history: [note] },
    { transcript: " " },
    { transcript: "A".repeat(1001) },
  ]) {
    await assert.rejects(conversationTurn({ ...note, ...changes }), Problem);
  }
  assert.equal(spy.mock.callCount(), 0);
});

test("direct Tamil ↔ Hindi translation and all 110 language directions send only this turn, with REST-specific Odia codes", async (t) => {
  let selected;
  const log = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const body = JSON.parse(opts.body);
    log.push(body);
    if (url.endsWith("/translate")) {
      assert.equal(body.model, "mayura:v1");
      assert.equal(body.input, selected.transcript);
      assert.equal(
        body.source_language_code,
        speechCode(selected.from + "-IN"),
      );
      assert.equal(body.target_language_code, speechCode(selected.to + "-IN"));
      return Response.json({
        translated_text: selected.to === "hi" ? hindi : "translated sample",
      });
    }
    assert.ok(url.endsWith("/v2/chat/completions"));
    return Response.json({
      choices: [{ message: { content: JSON.stringify({ question }) } }],
    });
  });
  for (const from of all)
    for (const to of all)
      if (from !== to) {
        selected = { ...note, from, to };
        const response = await measure(async () =>
          Response.json(await conversationTurn(selected)),
        );
        const result = await response.json();
        assert.deepEqual(
          JSON.parse(response.headers.get("X-Walk-Operations")).map(
            (item) => item.service,
          ),
          ["Mayura", "Sarvam 105B"],
        );
        assert.equal(
          result.translated,
          to === "hi" ? hindi : "translated sample",
        );
        if (to === "hi") assert.equal(result.question, question);
        if (to === "ta") assert.equal(result.question, null);
      }
  assert.equal(log.length, 220);
  assert.deepEqual(JSON.parse(log[1].messages[1].content), {
    source: note.transcript,
    translated: "translated sample",
  });
  assert.equal(log[1].model, "sarvam-105b");
  assert.equal(log[1].messages.length, 2);
});

test("a failed question never hides the translation or fabricates words", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) =>
    url.endsWith("/translate")
      ? Response.json({ translated_text: hindi })
      : new Response("retry", { status: 503 }),
  );
  assert.deepEqual(await conversationTurn(note), {
    translated: hindi,
    question: null,
  });
});

test("a missing translation never goes to the chat model", async (t) => {
  const spy = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ translated_text: "  " }),
  );
  await assert.rejects(conversationTurn(note));
  assert.equal(spy.mock.callCount(), 1);
});

test("the bilingual editor can correct relationship errors using the source, with no audio in the second request", async (t) => {
  const source = "அங்கே என் பழைய தோழியைப் பார்த்தேன்.";
  const draft = "मैं वहाँ अपनी बूढ़ी औरत से मिली।";
  const corrected = "वहाँ मुझे मेरी पुरानी सहेली मिली।";
  const model = t.mock.method(globalThis, "fetch", async (url) =>
    url.endsWith("/translate")
      ? Response.json({ translated_text: draft })
      : Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  translation: corrected,
                  question: "आपकी सहेली कैसी हैं?",
                }),
              },
            },
          ],
        }),
  );
  const result = await conversationTurn({ ...note, transcript: source });
  assert.equal(result.translated, corrected);
  assert.deepEqual(
    JSON.parse(
      JSON.parse(model.mock.calls[1].arguments[1].body).messages[1].content,
    ),
    { source, translated: draft },
  );
});
test("a revision in the wrong script does not displace the Mayura draft", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) =>
    url.endsWith("/translate")
      ? Response.json({ translated_text: hindi })
      : Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  translation: "Wrong language",
                  question: "Another language?",
                }),
              },
            },
          ],
        }),
  );
  assert.deepEqual(await conversationTurn(note), {
    translated: hindi,
    question: null,
  });
});
