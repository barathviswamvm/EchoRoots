import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  changeRest,
  exampleWeek,
  familyWeek,
  optionsFor,
  sharedWeek,
  startWeek,
  weekDate,
  weekMessage,
  weekReport,
} from "../lib/family-week.mjs";
import { profile, device, seal, unseal, random } from "../lib/pair-client.mjs";

const start = "2026-12-27";
const next = "2027-01-03";
const days = (values, first = start) =>
  Object.fromEntries(values.map((steps, i) => [weekDate(first, i), { steps }]));
const mine = startWeek(start, start, 1500);
const peer = startWeek(start, start, 350);

test("Five walk days, two recovery days and unequal goals across New Year", () => {
  const report = weekReport(
    mine,
    days([1500, 1499, 9000, 1600, 1800, 5100, 1700]),
    next,
    weekMessage(peer, days([350, 400, 395, 349, 405, 850, 500]), next),
  );
  assert.equal(report.mine, 4);
  assert.equal(report.shared, 3);
  assert.equal(report.planned, 5);
  assert.equal(report.available, 5);
  assert.equal(report.finished, true);
  assert.deepEqual(
    report.rows.filter((r) => r.scheduled).map((r) => r.date),
    ["2026-12-29", "2027-01-01"],
  );
  assert.equal(report.rows.at(-1).date, "2027-01-02");
});

test("Same-day rest can be undone and removes a shared day without changing the step history", () => {
  const history = days([1500]),
    other = days([350]);
  const rest = changeRest(mine, start);
  assert.equal(weekMessage(rest, history, start).reached, 0);
  const r = weekReport(
    mine,
    history,
    start,
    weekMessage(changeRest(peer, start), other, start),
  );
  assert.equal(r.shared, 0);
  assert.equal(r.available, 4);
  assert.equal(r.mine, 1);
  assert.equal(r.compared, 0);
  assert.equal(history[start].steps, 1500);
  assert.deepEqual(changeRest(rest, start), mine);
  assert.deepEqual(changeRest(mine, weekDate(start, 2)), mine);
  assert.deepEqual(changeRest(mine, next), mine);
});

test("Joining late, differently dated challenges and time zones never grant early credit", () => {
  const second = weekDate(start, 1);
  const joined = startWeek(start, second, 350);
  const report = weekReport(
    mine,
    days([1500, 1500]),
    second,
    weekMessage(joined, days([350, 350]), second),
  );
  assert.equal(report.shared, 1);
  assert.equal(report.available, 4);
  assert.equal(report.rows[0].partnerJoined, false);
  assert.equal(
    weekReport(
      mine,
      days([1500]),
      start,
      weekMessage(peer, days([350, 500]), second),
    ).rows[1].other,
    false,
  );
  assert.equal(
    weekReport(mine, days([1500]), start, {
      ...peer,
      start: second,
      reached: 127,
    }).partner,
    null,
  );
  assert.equal(startWeek(start, next, 500), null);
  assert.equal(startWeek(weekDate(start, 2), start, 500), null);
  assert.equal(startWeek(second, start, 500).joined, 0);
  assert.equal(weekMessage(mine, days([1500, 9000]), start).reached, 1);
});

test("Same-weekday comparison uses a fixed personal goal and excludes today, late joins and rest dates", () => {
  const history = {
    ...days([1500, 1500, 1500, 1500]),
    ...days([0, 0, 1500, 1500], weekDate(start, -7)),
  };
  const report = weekReport(
    changeRest(mine, start),
    history,
    weekDate(start, 3),
  );
  assert.equal(report.compared, 1);
  assert.equal(report.prior, 0);
  assert.equal(report.current, 1);
  assert.equal(weekReport(mine, days([1500]), next).prior, null);
  assert.equal(
    weekReport(mine, days([Number.NaN, Infinity, -1, 1500.2]), next).mine,
    0,
  );
});

test("a weekly comparison requires a valid previous count on every comparable day, including explicit zeros", () => {
  const priorStart = weekDate(start, -7);
  const history = {
    ...days([1500, 1500, 0, 1500, 1500, 0, 1500]),
    ...days([1500], priorStart),
  };
  assert.equal(weekReport(mine, history, next).prior, null);
  assert.equal(weekReport(mine, history, start).prior, null);
  for (const slot of [1, 3, 4, 6])
    history[weekDate(priorStart, slot)] = { steps: 0 };
  const report = weekReport(mine, history, next);
  assert.equal(report.prior, 1);
  assert.equal(report.current, 5);
  assert.equal(report.compared, 5);
  history[weekDate(priorStart, 6)] = { steps: NaN };
  assert.equal(weekReport(mine, history, next).prior, null);
});

test("A fictional sample shows four shared successes without a paired profile", () => {
  const sample = exampleWeek(start);
  assert.equal(sample.report.mine, 5);
  assert.equal(sample.report.prior, 3);
  assert.equal(sample.report.shared, 4);
  assert.equal(sample.report.available, 5);
  assert.equal(sample.report.finished, true);
});

test("Thresholds stay under the selected daily goal, malformed plans are rejected", () => {
  assert.deepEqual(optionsFor(350), [175, 350]);
  assert.deepEqual(optionsFor(50), [50]);
  assert.deepEqual(optionsFor(1500), [500, 750, 1500]);
  for (const goal of [0, -10, 40, 1.3, 50001])
    assert.equal(startWeek(start, start, goal), null);
  assert.equal(startWeek("2026-02-30", start, 500), null);
  for (const bad of [
    { rests: 128 },
    { joined: 7 },
    { other: 1 },
    { goal: 0 },
    { start: "2026-12-00" },
  ])
    assert.equal(familyWeek.safeParse({ ...mine, ...bad }).success, false);
  assert.equal(sharedWeek.safeParse({ ...mine, reached: 128 }).success, false);
});

test("The optional encrypted challenge carries goals and dates while keeping the previous week local", async () => {
  const session = device.parse({
    room: random(),
    token: random(),
    role: "owner",
    key: random(32),
    since: start,
    name: "அம்மா",
    week: mine,
  });
  const previous = {
    ...days([1500, 1000]),
    ...days([12345], weekDate(start, -7)),
  };
  const week = weekMessage(session.week, previous, next);
  const packet = profile.parse({
    name: session.name,
    days: [[start, 1500]],
    goal: 1500,
    week,
  });
  assert.deepEqual(Object.keys(packet.week).sort(), [
    "goal",
    "joined",
    "reached",
    "rests",
    "start",
  ]);
  assert(!JSON.stringify(packet).includes("12345"));
  const encrypted = await seal(
    session,
    "owner:profile",
    JSON.stringify(packet),
  );
  assert(encrypted.length <= 2200);
  const received = profile.parse(
    JSON.parse(await unseal(session, "owner:profile", encrypted)),
  );
  assert.deepEqual(received.week, packet.week);
  assert.equal(
    profile.parse({ name: "अनु", days: [], goal: 200 }).week,
    undefined,
  );
  assert.equal(weekMessage(undefined, previous, next), undefined);
});

test("The same complete challenge is available in every app language", () => {
  const copy = JSON.parse(
    readFileSync(
      new URL("../lib/family-week-copy.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(Object.keys(copy).sort(), [
    "bn",
    "en",
    "gu",
    "hi",
    "kn",
    "ml",
    "mr",
    "or",
    "pa",
    "ta",
    "te",
  ]);
  for (const [lang, values] of Object.entries(copy)) {
    assert.deepEqual(Object.keys(values), Object.keys(copy.en));
    for (const [key, text] of Object.entries(values)) {
      assert(text.trim().length > 0);
      if (lang !== "en") assert.notEqual(text, copy.en[key]);
    }
  }
});
