import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { pack, unpack } from "../lib/relay.mjs";
import { eligible, excerpt } from "../lib/evidence.mjs";
const samples = JSON.parse(
  await readFile(new URL("../lib/amma.json", import.meta.url)),
);
async function fixture(i) {
  return {
    ...samples[i],
    speaker: "Amma",
    title: "Test",
    locale: "ta-IN",
    translated: "English text",
    question: "Where?",
    id: randomUUID(),
    created: 1,
    replyTo: "private",
    diary: "private note",
    clip: new Blob([
      await readFile(new URL("../public/amma" + i + ".wav", import.meta.url)),
    ]),
  };
}
test("relay roundtrip preserves the recording, drops private links, and starts after import", async () => {
  const note = await fixture(0),
    file = await pack(note),
    m = await unpack(file, 123);
  assert.equal(m.relayStart, 123);
  assert.equal(m.replyTo, undefined);
  assert.equal(m.diary, undefined);
  assert(!(await file.text()).includes("private note"));
  assert.equal(m.id, "relay-" + note.id);
  assert.ok(eligible(m));
  assert.deepEqual(await m.clip.arrayBuffer(), await note.clip.arrayBuffer());
});
test("relay rejects invalid audio, oversized files, and fields that claim step credit", async () => {
  const packet = JSON.parse(await (await pack(await fixture(1))).text());
  const file = (extra) => new Blob([JSON.stringify({ ...packet, ...extra })]);
  for (const x of [
    file({ audio: "AAAA" }),
    file({ relayStart: -500 }),
    file({ translationLocale: "mixed" }),
    file({ translationLocale: "invented" }),
    file({ speaker: "a".repeat(300) }),
    new Blob([new Uint8Array(1200001)]),
  ])
    await assert.rejects(() => unpack(x, 0));
});
test("reader-language translation metadata survives import without changing legacy packets", async () => {
  const note = await fixture(0);
  const legacy = JSON.parse(await (await pack(note)).text());
  assert.ok(!Object.hasOwn(legacy, "translationLocale"));
  const file = await pack({
    ...note,
    locale: "en-IN",
    transcript: "We walked.",
    words: [],
    translated: "हम चले।",
    translationLocale: "hi-IN",
  });
  const imported = await unpack(file, 300);
  assert.equal(imported.translationLocale, "hi-IN");
  assert.equal(imported.translated, "हम चले।");
});
test("all three Tamil chapters have valid word timestamps and original samples", async () => {
  for (let i = 0; i < 3; i++) {
    const m = await fixture(i);
    assert.ok(eligible(m));
    const { audio } = await excerpt(m.clip, m.words, 0, 1);
    const first = Math.round(m.words[0].start * 16000);
    assert.deepEqual(
      await audio.slice(44).arrayBuffer(),
      await m.clip
        .slice(44 + 2 * first, 44 + 2 * first + audio.size - 44)
        .arrayBuffer(),
    );
  }
});
