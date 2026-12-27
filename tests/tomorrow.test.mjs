import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pair } from "../lib/pair-server.mjs";
import { group } from "../lib/group-server.mjs";
import { device, profile, random, seal, unseal } from "../lib/pair-client.mjs";
import {
  tomorrowPrompt,
  tomorrowQuestion,
  tomorrowPoint,
  questionOpen,
  questionText,
} from "../lib/tomorrow.mjs";
import {
  packMarker,
  readMarker,
  readClip,
  available,
  threshold,
} from "../lib/beside.mjs";

const labels = JSON.parse(
  readFileSync(new URL("../lib/tomorrow-copy.json", import.meta.url)),
);
const make = (prompt = { topic: "dream" }, asked = "2026-12-31") =>
  tomorrowQuestion.parse({ id: random(), prompt, asked });

test("three family questions keep the same meaning across eleven editions and custom text stays verbatim", () => {
  const languages = [
    "en",
    "ta",
    "hi",
    "te",
    "ml",
    "kn",
    "bn",
    "mr",
    "pa",
    "gu",
    "or",
  ];
  for (const code of languages) {
    assert.deepEqual(Object.keys(labels[code]), Object.keys(labels.en));
    if (code !== "en")
      for (const s of Object.values(labels[code]))
        assert.match(s, /[\u0900-\u0dff]/);
    for (const topic of ["dream", "street", "joy"])
      assert.equal(
        questionText(make({ topic }), labels[code]),
        labels[code][topic],
      );
    const own = make({ text: "  இன்று யாரைச் சந்தித்தீர்கள்?  " });
    assert.equal(questionText(own, labels[code]), "இன்று யாரைச் சந்தித்தீர்கள்?");
  }
});

test("a reply recorded on either day opens at half of the asker's goal the day after the question", () => {
  for (const [asked, next] of [
    ["2026-12-31", "2027-01-01"],
    ["2028-02-28", "2028-02-29"],
    ["2027-02-28", "2027-03-01"],
  ]) {
    const question = make({ topic: "joy" }, asked);
    assert.equal(questionOpen(question, asked), true);
    assert.equal(questionOpen(question, next), true);
    const point = tomorrowPoint(question);
    assert.equal(point.from, next);
    assert.equal(point.reply, question.id);
    assert.equal(available(point, asked, 1500, 1500), false);
    assert.equal(available(point, next, 749, 1500), false);
    assert.equal(available(point, next, 750, 1500), true);
    assert.equal(threshold(point, 351), 176);
  }
  assert.equal(questionOpen(undefined, "2026-12-31"), false);
  assert.equal(questionOpen(make(), "2027-01-02"), false);
});

test("invalid questions never enter the paired profile and ordinary questions coexist", async () => {
  const daily = { name: "Amma", goal: 1500, days: [] };
  for (const spec of [
    { text: " " },
    { text: "x".repeat(97) },
    { topic: "unknown" },
    { topic: "joy", text: "secret" },
    { audio: "voice" },
  ]) {
    assert.equal(tomorrowPrompt.safeParse(spec).success, false);
    assert.equal(
      profile.safeParse({ ...daily, tomorrow: { ...make(), prompt: spec } })
        .success,
      false,
    );
  }
  const d = {
    ...daily,
    days: Array(7).fill(["2026-12-31", 1000000]),
    name: "ம".repeat(24),
    goal: 50000,
    tomorrow: make({ text: "க".repeat(96) }),
    question: { id: random(), text: "அ".repeat(240) },
    week: {
      start: "2026-12-31",
      goal: 50000,
      joined: 0,
      rests: 127,
      reached: 127,
    },
  };
  assert.deepEqual(profile.parse(d), d);
  assert(
    (
      await seal(
        { room: random(), key: random(32) },
        "owner:profile",
        JSON.stringify(d),
      )
    ).length <= 2200,
  );
  const previous = {
    room: random(),
    token: random(),
    key: random(32),
    name: "Anu",
    role: "guest",
    since: "2026-12-31",
    outgoing: d.question,
  };
  assert.deepEqual(device.parse(previous), previous);
  assert.deepEqual(
    device.parse({ ...previous, tomorrow: d.tomorrow }).outgoing,
    d.question,
  );
});

test("paired phones exchange a private question and receive the recorded clip through the existing marker relay", async () => {
  const db = new Map();
  const store = {
    async read(id) {
      return structuredClone(db.get(id));
    },
    async write(id, data, version) {
      assert.equal(db.get(id)?.version ?? null, version ?? null);
      db.set(id, { data: structuredClone(data), version: random() });
    },
    async remove(id) {
      db.delete(id);
    },
  };
  const groups = {
    read: (bucket, k) => store.read(bucket === "pair" ? k : bucket + k),
    write: (bucket, k, d, v) => store.write(bucket + k, d, v),
  };
  const token = random(),
    key = random(32),
    invite = random();
  const { room } = await pair({ op: "create", token, invite }, store, 0);
  const owner = { room, token },
    guest = { room, token: random() };
  await pair({ op: "join", ...guest, invite }, store, 1);
  await pair({ op: "approve", ...owner }, store, 2);
  const tomorrow = make();
  const data = profile.parse({ name: "Anu", goal: 1500, days: [], tomorrow });
  const packet = await seal(
    { room, key },
    "owner:profile",
    JSON.stringify(data),
  );
  await pair({ op: "sync", ...owner, profile: packet }, store, 3);
  const response = await pair({ op: "sync", ...guest }, store, 4);
  const incoming = profile.parse(
    JSON.parse(await unseal({ room, key }, "owner:profile", response.profile)),
  ).tomorrow;
  assert.equal(questionText(incoming, labels.hi), labels.hi.dream);
  const clip = readFileSync(
    new URL("../public/family/hi-q1.wav", import.meta.url),
  ).toString("base64");
  const msg = await packMarker(
    { room, key, role: "guest" },
    random(),
    tomorrowPoint(incoming),
    clip,
  );
  await group({ op: "mark", ...guest, ...msg }, groups, 5);
  await group({ op: "mark", ...guest, ...msg }, groups, 6);
  const { rows } = await group({ op: "markers", ...owner }, groups, 7);
  assert.equal(rows.length, 1);
  const row = await readMarker({ room, key, role: "owner" }, rows[0]);
  assert.equal(row.reply, tomorrow.id);
  assert(!available(row, "2026-12-31", 1500, 1500));
  assert(available(row, "2027-01-01", 750, 1500));
  const { voice } = await group(
    { op: "hear", ...owner, message: row.id },
    groups,
    8,
  );
  assert.equal(
    await readClip({ room, key, role: "owner" }, row.id, voice),
    clip,
  );
  const encoded = JSON.stringify([...db.values()]);
  for (const secret of [clip, tomorrow.id, "dream", "2027-01-01"])
    assert(!encoded.includes(secret));
  await pair({ op: "leave", ...owner }, store, 9);
  await assert.rejects(
    group({ op: "hear", ...owner, message: row.id }, groups, 10),
    { status: 410 },
  );
});
