import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { challenge, letter, letterText } from "../lib/inspiration.mjs";
import { issueSession } from "../lib/session.mjs";
import { miraPath } from "../lib/mira.mjs";
process.env.SARVAM_API_KEY = "fake-document-key";
process.env.SARVAM_VOICE_KEY = "fake-voice-key";
const sample = readFileSync(new URL("../public/letter.jpg", import.meta.url));
const result = {
  status: "completed",
  documents: [
    {
      pages: [
        {
          blocks: [
            { text: "two", reading_order: 2 },
            { text: "one", reading_order: 1 },
          ],
        },
      ],
    },
  ],
};
const memory = { excerpt: "Jasmine by the river.", language: "en-IN", days: 2 };
const game = {
  title: "One scent",
  notice: "Notice a familiar scent.",
  question: "What did the jasmine smell like?",
};
test("session broker only talks to the versioned Mira runtime and strips unrelated data", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(
      url,
      "https://apps.sarvam.ai/api/app-runtime/" +
        miraPath +
        "?interaction_type=call&version=1",
    );
    assert.equal(options.headers["X-API-Key"], "fake-voice-key");
    assert.equal(options.redirect, "error");
    return Response.json({
      url: "wss://apps.sarvam.ai/call",
      reference_id: "abc",
      key: "do not return",
    });
  });
  assert.deepEqual(await issueSession(), {
    url: "wss://apps.sarvam.ai/call",
    reference_id: "abc",
  });
});
test("untrusted or missing voice session responses cannot start calls", async (t) => {
  for (const url of ["ws://apps.sarvam.ai", "wss://sarvam.ai.invalid/"]) {
    const f = t.mock.method(globalThis, "fetch", async () =>
      Response.json({ url, reference_id: "abc" }),
    );
    await assert.rejects(issueSession(), /Invalid voice session/);
    f.mock.restore();
  }
});
test("Document AI keeps reading order and indicates partial pages", () => {
  assert.equal(letterText(result).excerpt, "one\ntwo");
  assert.equal(
    letterText({ ...result, status: "partially_completed" }).partial,
    true,
  );
  assert.throws(() => letterText({ documents: [] }), /unreadable/);
});
test("malformed, oversized and unsupported pages never leave the server", async (t) => {
  const fn = t.mock.method(globalThis, "fetch", async () => {
    throw Error();
  });
  for (const [b, l] of [
    [Buffer.alloc(100), "en-IN"],
    [Buffer.alloc(2400001), "en-IN"],
    [sample, "xx"],
  ])
    await assert.rejects(letter(b, l, "mixed", new AbortController().signal));
  assert.equal(fn.mock.callCount(), 0);
});
test("one-page parse submits the correct mode and fetches only its own result", async (t) => {
  const f = t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(opts.headers["api-subscription-key"], "fake-document-key");
    if (url.endsWith("parse")) {
      assert.equal(opts.body.get("language"), "od-IN");
      assert.equal(opts.body.get("file").name, "page.jpg");
      assert.equal(opts.body.get("content_type"), "handwritten");
      return Response.json({ job_id: "demo_job" });
    }
    assert.match(url, /demo_job\/(status|results)$/);
    return Response.json(result);
  });
  assert.equal(
    (await letter(sample, "or-IN", "handwritten", new AbortController().signal))
      .excerpt,
    "one\ntwo",
  );
  assert.equal(f.mock.callCount(), 3);
});
test("Token Factory uses Gemma 4 and sends only the chosen passage, active day count and guide locale", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url, "https://api.sarvam.ai/v2/chat/completions");
    const b = JSON.parse(opts.body);
    assert.equal(b.model, "gemma4");
    assert.deepEqual(JSON.parse(b.messages[1].content), memory);
    return Response.json({
      choices: [{ message: { content: JSON.stringify(game) } }],
    });
  });
  assert.deepEqual(await challenge(memory), game);
  for (const input of [
    { days: 8 },
    { diary: "private" },
    { excerpt: "x" },
    { language: "fr-FR" },
  ])
    await assert.rejects(challenge({ ...memory, ...input }), /Choose a short/);
});
test("a broken or linked model answer is never turned into a walking card", async (t) => {
  for (const content of [
    "not json",
    JSON.stringify({ ...game, notice: "Go to https://example.org" }),
  ]) {
    const f = t.mock.method(globalThis, "fetch", async () =>
      Response.json({ choices: [{ message: { content } }] }),
    );
    await assert.rejects(challenge(memory), /No usable/);
    f.mock.restore();
  }
});
