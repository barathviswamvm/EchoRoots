import test from "node:test";
import assert from "node:assert/strict";
import { translateDraft } from "../lib/paired-caption.mjs";
import { packMarker, readNote, readClip, placeMarker } from "../lib/beside.mjs";
import { random } from "../lib/pair-client.mjs";
import { readFileSync } from "node:fs";
const draft = readFileSync(
  new URL("../public/family/ta-q1.wav", import.meta.url),
).toString("base64");
const caption = { from: "ta", to: "en", translated: "Did you see our school?" };
const input = {
  draft,
  from: "ta",
  to: "en",
  consent: true,
  signal: new AbortController().signal,
};
test("paired caption requires affirmative consent and different, supported language choices before uploading", async (t) => {
  const fn = t.mock.method(globalThis, "fetch", async () => {
    throw Error();
  });
  for (const extra of [
    { consent: undefined },
    { consent: false },
    { consent: "yes" },
    { to: "ta" },
    { from: "xx" },
    { draft: "" },
  ])
    await assert.rejects(translateDraft({ ...input, ...extra }));
  assert.equal(fn.mock.callCount(), 0);
});
test("a caption sends only the recording then transcript and choices. Aborting STT stops translation.", async (t) => {
  const transcript = "பள்ளியைப் பார்த்தாயா?";
  const controller = new AbortController();
  const fn = t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (url === "/api/transcribe?locale=ta-IN") {
      assert.equal(Buffer.from(opts.body).toString("base64"), draft);
      if (fn.mock.callCount() === 2) controller.abort();
      return Response.json({ transcript });
    }
    assert.equal(url, "/api/conversation");
    assert.deepEqual(JSON.parse(opts.body), {
      from: "ta",
      to: "en",
      consent: true,
      transcript,
    });
    return Response.json({
      translated: caption.translated,
      question: "Where?",
    });
  });
  assert.deepEqual(await translateDraft(input), { transcript, caption });
  assert.equal(fn.mock.callCount(), 2);
  await assert.rejects(translateDraft({ ...input, signal: controller.signal }));
  assert.equal(fn.mock.callCount(), 3);
});
test("paired caption is inside the same sealed note as original audio, old notes still play", async () => {
  const a = { room: random(), role: "owner", key: random(32) },
    b = { ...a, role: "guest" };
  const point = placeMarker("2026-12-29", 175, 350, false);
  for (const text of [undefined, caption]) {
    const payload = await packMarker(a, random(), point, draft, text);
    assert.ok(payload.voice.length <= 380000);
    assert.ok(!JSON.stringify(payload).includes(caption.translated));
    assert.deepEqual(await readNote(b, payload.message, payload.voice), {
      clip: draft,
      caption: text ?? null,
    });
    assert.equal(await readClip(b, payload.message, payload.voice), draft);
  }
  await assert.rejects(
    packMarker(a, random(), point, draft, { ...caption, to: "ta" }),
  );
});
