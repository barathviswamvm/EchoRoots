import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkDub, createDub, compactWave } from "../lib/studio.mjs";
import { guard, validWave } from "../lib/sarvam.mjs";
import { pack } from "../lib/relay.mjs";
process.env.SARVAM_API_KEY = "fake-test-key";
const source = readFileSync("public/amma0.wav");
const result = (data) => Response.json({ data });
const first = {
  job_id: "test-demo-id",
  upload_url: "https://example.blob.core.windows.net/upload",
};
function studio(t, spec = []) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    calls.push([String(url), opts]);
    if (calls.length === 1) return result(first);
    if (calls.length === 2) return new Response(null, { status: 201 });
    if (calls.length === 3) return result({});
    return spec.shift();
  });
  return calls;
}
const start = () => createDub(source, "ta-IN", "or-IN", true);
test("rejects missing consent, identical, mixed or unknown languages, malformed and short files before network", async (t) => {
  const calls = studio(t);
  for (const [src, to, yes] of [
    ["ta-IN", "hi-IN", false],
    ["ta-IN", "ta-IN", true],
    ["other", "hi-IN", true],
    ["mixed", "en-IN", true],
    ["ta-IN", "mixed", true],
  ])
    await assert.rejects(createDub(source, src, to, yes), /permission/);
  const short = source.subarray(0, 16044);
  await assert.rejects(createDub(short, "ta-IN", "hi-IN", true));
  assert.equal(calls.length, 0);
});
test("one preset voice, Odia API code, no cloning, no key sent to storage", async (t) => {
  const calls = studio(t);
  const response = await start();
  assert.equal(calls.length, 3);
  const data = JSON.parse(calls[0][1].body);
  assert.equal(data.voice_cloning, false);
  assert.equal(data.voice_id, "ishita");
  assert.equal(data.editor_flow, false);
  assert.deepEqual(data.target_langs, ["or-IN"]);
  assert.equal(calls[1][1].body, source);
  assert.equal(calls[1][1].headers["api-subscription-key"], undefined);
  assert.ok(calls[2][0].endsWith("/start"));
  assert.deepEqual(Object.keys(response), ["ticket"]);
});
test("invalid and expired job tickets do not call the API", async (t) => {
  const calls = studio(t);
  const { ticket } = await start();
  await assert.rejects(checkDub(ticket.replace("or-IN", "en-IN")), /expired/);
  t.mock.method(Date, "now", () => 9876543210000);
  await assert.rejects(checkDub(ticket), /expired/);
  assert.equal(calls.length, 3);
});
test("poll until the selected, current audio is ready, including a partial failure", async (t) => {
  const file = {
    export_type: "audio",
    target_language: "or-IN",
    status: "completed",
    download_url: "https://example.blob.core.windows.net/audio",
  };
  const calls = studio(t, [
    result({ status: "queued", progress: 0 }),
    result({ status: "completed" }),
    result({ exports: [] }),
    result({ status: "partial_failure" }),
    result({
      exports: [
        { ...file, is_stale: true, download_url: "stale" },
        { ...file, target_language: "ta-IN", download_url: "wrong" },
        file,
      ],
    }),
    new Response(source),
  ]);
  const { ticket } = await start();
  assert.deepEqual(await checkDub(ticket), { progress: 0 });
  assert.deepEqual(await checkDub(ticket), { progress: 99 });
  assert.deepEqual(await checkDub(ticket), source);
  assert.equal(calls.at(-1)[1].headers["api-subscription-key"], undefined);
});
test("job failure exits instead of indefinitely waiting", async (t) => {
  studio(t, [result({ status: "failed" })]);
  await assert.rejects(checkDub((await start()).ticket), /unchanged/);
});
test("untrusted upload host rejected before transfer", async (t) => {
  let n = 0;
  t.mock.method(globalThis, "fetch", async () => {
    n++;
    return result({ ...first, upload_url: "https://example.invalid/file" });
  });
  await assert.rejects(start(), /storage/);
  assert.equal(n, 1);
});
test("25 seconds of stereo PCM24 fits in a server response with the same duration", () => {
  const rate = 44100,
    frames = rate * 25;
  const wav = Buffer.alloc(44 + frames * 6);
  source.copy(wav, 0, 0, 44);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 6, 28);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt16LE(6, 32);
  wav.writeUInt16LE(24, 34);
  wav.writeUInt32LE(wav.length - 44, 40);
  wav.writeIntLE(512, 44, 3);
  wav.writeIntLE(-1024, 47, 3);
  const out = compactWave(wav);
  assert.equal(out.readInt16LE(44), -1);
  assert.equal(out.length, 44 + frames * 2);
  assert.equal(out.readUInt16LE(22), 1);
  assert.equal(out.readUInt32LE(24), rate);
  assert.throws(() => compactWave(wav.subarray(0, 66)));
});
test("all three English dubs match original duration and have audible speech", () => {
  for (const i of [0, 1, 2]) {
    const a = readFileSync("public/amma" + i + ".wav"),
      b = readFileSync("public/amma" + i + "-en.wav");
    assert(validWave(a));
    assert.equal((b.length - 44) / b.readUInt32LE(28), (a.length - 44) / 32000);
    assert(b.subarray(44).some((x) => x > 50));
  }
});
test("dubbing budget is independent from status checks and question answering", () => {
  const req = new Request("https://test.invalid", {
    headers: { "x-echo-request": "story" },
  });
  for (let i = 0; i < 3; i++) guard(req, 800044, "dub");
  assert.throws(() => guard(req, 800044, "dub"), /ten minutes/);
  guard(req, 512, "poll");
  guard(req, 800044);
});
test("relay carries only the original even if a translated track is saved", async () => {
  const m = {
    id: crypto.randomUUID(),
    speaker: "Test",
    title: "River",
    transcript: "test",
    locale: "ta-IN",
    translated: "test",
    question: "Where?",
    words: [],
    clip: new Blob([source]),
    dub: { lang: "en-IN", audio: new Blob(["private dub"]) },
  };
  const sent = JSON.parse(await (await pack(m)).text());
  assert.equal(sent.dub, undefined);
  assert.deepEqual(Buffer.from(sent.audio, "base64"), source);
});
