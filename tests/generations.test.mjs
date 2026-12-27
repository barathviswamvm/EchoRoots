import { test } from "node:test";
import assert from "node:assert/strict";
import {
  journey,
  coast,
  recordDay,
  weekOf,
  sampleDay,
} from "../lib/generations.mjs";
import { coastCopy } from "../lib/generations-copy.mjs";
import { seal, unseal, random } from "../lib/pair-client.mjs";
import { group } from "../lib/group-server.mjs";
const fri = "2026-12-25";
const entry = (goal, steps, rest = false) =>
  recordDay(null, fri, { goal, rest: rest ? fri : "" }, { [fri]: { steps } });
test("short and long goals carry equal weight, rest is neutral and an empty day earns nothing", () => {
  assert.equal(coast([entry(350, 350), entry(1500, 0)], fri).percent, 10);
  assert.equal(
    coast([entry(350, 175), entry(1500, 750), entry(700, 350)], fri).percent,
    10,
  );
  assert.equal(
    coast([entry(350, 9999), entry(1500, 0, true)], fri).percent,
    20,
  );
  assert.equal(coast([entry(1500, 500, true)], fri).percent, 0);
  assert.equal(coast([entry(350, 350)], "2026-12-28").percent, 0);
  assert.equal(weekOf("2027-01-01").monday, "2026-12-28");
  assert.equal(weekOf("2026-12-27").index, 6);
});
test("no pre-join history, caps and hearts survive sync, completed days freeze their goal", () => {
  const days = { "2026-12-24": { steps: 1000 }, [fri]: { steps: 1000 } };
  const a = recordDay(null, fri, { goal: 350 }, days, true);
  assert.equal(a.entries[3], null);
  assert.equal(a.entries[4].steps, 350);
  assert.deepEqual(recordDay(a, fri, { goal: 350 }, days), a);
  const b = recordDay(a, "2026-12-26", { goal: 1500 }, days);
  assert.deepEqual(b.entries[4], a.entries[4]);
  assert.equal(b.entries[5].heart, false);
  const c = recordDay(b, "2026-12-28", { goal: 1500 }, days);
  assert.equal(c.entries[4], null);
  assert.equal(journey.safeParse({ ...a, name: "secret" }).success, false);
});
test("three-walker demo finishes and every supported language has a Sunday script", () => {
  const { friday, trails } = sampleDay("2026-12-27", false, false, false);
  assert.equal(coast(trails, friday).percent, 96);
  assert.equal(
    coast(sampleDay(friday, true, false, true).trails, friday).percent,
    100,
  );
  const langs = "en ta te hi ml kn bn mr gu pa or".split(" ");
  assert.equal(new Set(langs.map((l) => coastCopy(l)[1])).size, 11);
  for (const lang of langs) {
    assert.equal(coastCopy(lang).length, 10);
    assert.match(coastCopy(lang)[8], /\{p\}/);
  }
});
test("three encrypted memberships sync independently, opt out and leave old marathon clients working", async () => {
  let row;
  const store = {
    read: async () => structuredClone(row),
    write: async (b, k, data) => {
      row = { data, version: 1 };
    },
  };
  const token = random(),
    guest = random(),
    third = random(),
    key = random(32),
    box = { key, room: "circle" };
  const profile = await seal(
    box,
    "progress",
    JSON.stringify({ name: "Family", steps: 0 }),
  );
  const { room } = await group({ op: "host", token, profile }, store);
  const call = (t, extra = {}) =>
    group({ op: "sync", room, token: t, ...extra }, store);
  for (const t of [guest, third]) {
    const invite = random();
    await call(token, { op: "invite", invite });
    await call(t, { op: "join", profile, invite });
  }
  const week = sampleDay(fri, false, false, true).trails;
  for (const [i, t] of [token, guest, third].entries()) {
    const journey = await seal(box, "generations", JSON.stringify(week[i]));
    assert.equal((await call(t, { journey, joinJourney: true })).mine, i);
  }
  assert.ok(!JSON.stringify(row).includes("monday"));
  const data = await call(guest, { profile });
  assert.equal(data.profiles.length, 3);
  const trails = await Promise.all(
    data.journeys.map(async (x) =>
      journey.parse(JSON.parse(await unseal(box, "generations", x))),
    ),
  );
  assert.deepEqual(trails, week);
  await call(guest, { journey: null });
  await call(guest, { journey: data.journeys[1] }); // stale sync cannot undo leave
  const after = await call(third);
  assert.equal(after.journeys[1], null);
  assert.equal(after.journeys[2], data.journeys[2]);
  await assert.rejects(call(random(), { journey: null }), { status: 403 });
});
test("a return to Together picks up local walks after opt-in and respects saved goals", () => {
  const old = entry(350, 180);
  const latest = recordDay(
    old,
    "2026-12-27",
    { goal: 700 },
    {
      "2026-12-24": { steps: 190 },
      [fri]: { steps: 1000 },
      "2026-12-26": { steps: 490 },
    },
  );
  assert.equal(latest.entries[3], null);
  assert.equal(latest.entries[4].steps, 350);
  assert.equal(latest.entries[5].steps, 490);
});
