import test from "node:test";
import assert from "node:assert/strict";
import {
  validWave,
  guard,
  transcribe,
  enrich,
  failure,
} from "../lib/sarvam.mjs";

function fixture(seconds = 1) {
  const b = Buffer.alloc(44 + 32000 * seconds);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  return b;
}
test("bounds raw audio duration and format", () => {
  assert(validWave(fixture(25)));
  assert(!validWave(fixture(26)));
  assert(!validWave(fixture(0.25)));
  assert(!validWave(Buffer.alloc(18000)));
});
test("guards reject cross-origin and oversized requests", () => {
  const req = (headers) =>
    new Request("https://example.org/api/story", {
      headers: { "x-echo-request": "story", ...headers },
    });
  assert.throws(() => guard(req({ origin: "https://other.example" }), 100), {
    status: 403,
  });
  assert.throws(() => guard(req({ "content-length": "150" }), 100), {
    status: 413,
  });
});
test("Saaras sends mixed Tamil with word offsets and drops invalid times", async (t) => {
  process.env.SARVAM_API_KEY = "test-only";
  t.mock.method(globalThis, "fetch", async (url, { body }) => {
    assert.equal(url, "https://api.sarvam.ai/speech-to-text");
    assert.equal(body.get("model"), "saaras:v4");
    assert.equal(body.get("mode"), "codemix");
    assert.equal(body.get("timestamp_granularity"), "word");
    assert.equal(body.get("file").size, 32044);
    return Response.json({
      transcript: "பூ",
      words: [
        { text: "பூ", start: 0, end: 0.6 },
        { text: "bad", start: null, end: 3 },
      ],
    });
  });
  assert.equal((await transcribe(fixture(), "mixed")).words.length, 1);
});
test("Mayura translates the reviewed note, then 105B produces a question", async (t) => {
  process.env.SARVAM_API_KEY = "test-only";
  const paths = [];
  t.mock.method(globalThis, "fetch", async (url, { body }) => {
    const data = JSON.parse(body);
    paths.push(new URL(url).pathname);
    if (data.model === "mayura:v1") {
      assert.equal(data.source_language_code, "ta-IN");
      assert.equal(data.target_language_code, "en-IN");
      return Response.json({ translated_text: "Blue sari" });
    }
    assert.equal(data.model, "sarvam-105b");
    assert.equal(data.response_format.type, "json_schema");
    assert.ok(data.messages[1].content.includes("Blue sari"));
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              title: "The blue sari",
              question: "Why blue?",
            }),
          },
        },
      ],
    });
  });
  const data = await enrich({ locale: "ta-IN", transcript: "நீலப் புடவை" });
  assert.equal(data.question, "Why blue?");
  assert.deepEqual(paths, ["/translate", "/v2/chat/completions"]);
});
test("errors never pass provider data to the client", async (t) => {
  process.env.SARVAM_API_KEY = "test-only";
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("confidential", { status: 429 }),
  );
  await assert.rejects(
    () => transcribe(fixture(), "en-IN"),
    (e) => e.status === 502 && !e.message.includes("confidential"),
  );
  assert(
    !JSON.stringify(await failure(new Error("secret")).json()).includes(
      "secret",
    ),
  );
});
