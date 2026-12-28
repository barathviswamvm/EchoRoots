import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { futurePlan, futureStatus } from "../lib/future-self.mjs";
import { observeMotion } from "../lib/walking-impact.mjs";
import { dateAt } from "../lib/seven-days.mjs";
import { goalSpeech } from "../lib/voice-goal.mjs";
const today = "2026-12-31",
  tomorrow = "2027-01-01";
const memo = futurePlan(today, tomorrow, 351);
const motion = (steps, rest = false) => ({
  steps,
  walkMark: observeMotion({ steps: 0 }, 1500, rest),
});
test("a future note validates dates, local year rollovers and step range", () => {
  assert.equal(dateAt(today, 1), tomorrow);
  assert.equal(dateAt(today, 7), "2027-01-07");
  assert.equal(futurePlan(today, dateAt(today, 366), 50000).goal, 50000);
  for (const date of [
    today,
    "2026-12-29",
    "2027-02-29",
    "2027-13-01",
    "2027-02-1",
    null,
    dateAt(today, 367),
  ])
    assert.equal(futurePlan(today, date, 351), null);
  for (const goal of [49, 50001, "100", NaN, 260.5])
    assert.equal(futurePlan(today, tomorrow, goal), null);
  assert.equal(futurePlan("2028-02-28", "2028-02-29", 50).goal, 50);
});
test("original audio is ineligible for previews, imported totals, rest days and future-dated observations", () => {
  const days = { [today]: motion(2000), [tomorrow]: motion(176) };
  assert.deepEqual(futureStatus(memo, today, days), {
    ready: false,
    half: 176,
    steps: 0,
    earned: null,
  });
  assert.equal(futureStatus(memo, tomorrow, days, true), null);
  for (const record of [
    motion(300, true),
    { steps: 2500, walkMark: null },
    { steps: 5000 },
    { steps: NaN },
    motion(175.6),
    motion(175),
  ])
    assert.equal(
      futureStatus(memo, tomorrow, { [tomorrow]: record }).earned,
      null,
    );
});
test("a note uses its saved goal, waits through missed days and unlocks at the first whole halfway step on one eligible day", () => {
  const day2 = dateAt(today, 2),
    day3 = dateAt(today, 3);
  const days = {
    [today]: motion(3000),
    [tomorrow]: motion(175),
    [day2]: motion(175),
  };
  assert.equal(futureStatus(memo, day2, days).earned, null);
  days[day2] = motion(176);
  assert.equal(futureStatus(memo, day2, days).earned, day2);
  assert.equal(futureStatus(memo, day3, days).earned, day2);
});
test("all eleven editions have local prompts, sample audio and matching spoken halfway counts", () => {
  const read = (path) => JSON.parse(readFileSync(path, "utf8"));
  const copy = read("lib/future-copy.json");
  const ids = Object.values({ ...read("lib/family-stories.json") }).concat(
    Object.values(read("lib/family-extras.json")),
  );
  assert.equal(Object.keys(copy).length, 11);
  for (const [language, words] of Object.entries(copy)) {
    assert.deepEqual(Object.keys(words), Object.keys(copy.en));
    assert.ok(Object.values(words).every((x) => x.length > 1));
    assert.match(words.consent, /Sarvam/);
    assert.match(goalSpeech(language, 351), /176/);
    const src = ids.find((s) => s.id === "home-" + language);
    assert.ok(readFileSync("public" + src.audio).length > 44);
  }
});
