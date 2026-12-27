import { test } from "node:test";
import assert from "node:assert/strict";
import { pacePlan } from "../lib/pace-guide.mjs";
import { recapText } from "../lib/pace-recap.mjs";
import copy from "../lib/pace-copy.json" with { type: "json" };

const today = "2027-01-03",
  plan = { goal: 1000, rest: "" };
const days = Object.fromEntries(
  ["27", "28", "29", "30", "31", "01", "02"].map((d) => [
    (d < "03" ? "2027-01-" : "2026-12-") + d,
    { steps: 1000 },
  ]),
);
test("adaptive goal uses seven full days and ignores a partial day and future entries", () => {
  const history = {
    ...days,
    [today]: { steps: 2 },
    "2027-01-04": { steps: 50000 },
  };
  const steady = pacePlan(history, today, plan, "steady");
  assert.deepEqual(steady, pacePlan(days, today, plan, "steady"));
  assert.equal(steady.target, 1000);
  assert.equal(steady.active, 7);
  assert.equal(pacePlan(days, today, plan, "build").target, 1050);
  assert.equal(pacePlan(days, today, plan, "easy").target, 800);
  assert.equal(pacePlan({}, today, plan, "build").target, 500);
  assert.equal(pacePlan({}, today, plan, "fast"), null);
  assert.equal(pacePlan({}, today, { goal: 50001 }, "build"), null);
});
test("missed goals and gaps temper the increase while known rest days are excluded", () => {
  const gaps = { ...days, "2027-01-01": undefined, "2027-01-02": undefined };
  assert.equal(pacePlan(gaps, today, plan, "build").target, 900);
  const calendar = JSON.stringify({
    start: "2026-12-27",
    base: 500,
    rests: ["2027-01-01"],
  });
  assert.equal(pacePlan(gaps, today, plan, "build", calendar).target, 1050);
  assert.equal(pacePlan(days, today, plan, "steady", calendar).active, 4);
  assert.equal(
    pacePlan(days, today, { ...plan, rest: today }, "steady").resting,
    true,
  );
  assert.equal(
    pacePlan(days, today, { ...plan, goal: 1500 }, "build").reason,
    "resume",
  );
  assert.equal(
    pacePlan(
      days,
      today,
      plan,
      "steady",
      JSON.stringify({ start: "2026-12-31", base: 500 }),
    ).resting,
    true,
  );
});
const input = {
  language: "en",
  steps: 725,
  metres: 508,
  goal: 800,
  together: true,
  next: 650,
};
test("every language has a bounded recap with optional household participation and next target", () => {
  assert.equal(Object.keys(copy).length, 11);
  for (const [language, words] of Object.entries(copy)) {
    const text = recapText({ ...input, language });
    assert(text.includes(words.both));
    for (const n of [725, 508, 800, 650]) assert(text.includes(String(n)));
    assert(!text.includes("{"));
    assert(text.length < 400);
    const solo = recapText({ ...input, language, together: false, next: null });
    assert(!solo.includes(words.both));
    assert(!solo.includes("650"));
  }
});
test("no custom speech, private details, over-limit inputs or zero-count recap", () => {
  for (const patch of [
    { name: "Maa" },
    { text: "arbitrary" },
    { steps: 0 },
    { steps: 100001 },
    { metres: -1 },
    { language: "constructor" },
    { next: 50001 },
    { goal: 45 },
    { together: "true" },
  ])
    assert.equal(recapText({ ...input, ...patch }), null);
});
