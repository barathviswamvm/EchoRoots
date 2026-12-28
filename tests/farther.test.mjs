import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyRoutine,
  remember,
  readRoutine,
  routineStats,
  exampleRoutine,
} from "../lib/routine.mjs";
import {
  motivationWeek,
  motivationExample,
  motivationStart,
} from "../lib/walking-impact.mjs";
import {
  preference,
  cleanFamilyName,
  familyBrand,
} from "../lib/first-choice.mjs";
import { rehearsal, fieldReport } from "../lib/pilot.mjs";
import { dateAt } from "../lib/seven-days.mjs";
import { showFirstWalk } from "../lib/welcome.mjs";
import { readFileSync } from "node:fs";
const today = "2026-12-28",
  ago = (i) => dateAt(today, -i);
const row = (steps, playedAt = null) => ({
  steps,
  walkMark: { target: 100, playedAt },
});
test("routine requires opt in, keeps first time bucket only and strips unrelated data", () => {
  assert.equal(remember(null, today, { hour: 8 }), null);
  let mem = remember(emptyRoutine(), today, { hour: 8 });
  mem = remember(mem, today, { hour: 17, effort: "easy" });
  assert.deepEqual(mem.days[today], { time: 0, effort: "easy" });
  mem.days[ago(14)] = { time: 2 };
  mem.days[ago(13)] = { time: 2, extra: "remove" };
  mem.days[ago(-1)] = { time: 1 };
  assert.deepEqual(Object.keys(readRoutine(JSON.stringify(mem), today).days), [
    today,
    ago(13),
  ]);
  assert.equal(readRoutine("bad", today), null);
  assert(
    !JSON.stringify(readRoutine(JSON.stringify(mem), today)).includes("extra"),
  );
});
test("only closed, motion-marked walking days count and a tie gives no time suggestion", () => {
  let mem = emptyRoutine();
  const days = {};
  for (let i = 0; i <= 6; i++) {
    mem = remember(mem, ago(i), { hour: i % 2 ? 8 : 20 });
    days[ago(i)] = row(100);
  }
  days[ago(6)] = { steps: 1200 };
  const stats = routineStats(mem, days, today, { rest: ago(5), goal: 150 });
  assert.equal(stats.count, 4);
  assert.equal(stats.period, null);
  assert.equal(exampleRoutine(today).period, 2);
});
test("a week begins tomorrow if today's walk is underway, and can span a year", () => {
  assert.equal(motivationStart({ [today]: row(1) }, today), ago(-1));
  assert.equal(motivationWeek({}, today, ago(-1)).pending, true);
  assert.equal(motivationWeek({}, today, ago(-2)), null);
  assert.equal(motivationWeek({}, today, "2026-02-30"), null);
  assert.equal(motivationWeek({}, today, today).slots[6].date, "2027-01-03");
});
test("sample comparison uses only six eligible walks and closes after day seven", () => {
  const { result, finished, completed } = motivationExample(today);
  assert(finished && result.enough);
  assert.equal(completed, 7);
  assert.deepEqual(
    [
      result.heard.count,
      result.heard.finished,
      result.quiet.count,
      result.quiet.finished,
    ],
    [3, 3, 3, 1],
  );
  const days = {
    [ago(7)]: row(102, 50),
    [ago(6)]: { steps: 100 },
    [ago(5)]: row(49),
    [ago(4)]: row(60),
  };
  const week = motivationWeek(days, today, ago(7));
  assert.equal(week.result.enough, false);
  assert.equal(week.result.quiet.count, 1);
  days[today] = row(200, 70);
  assert.deepEqual(motivationWeek(days, ago(-1), ago(7)), week);
});
test("rehearsal has one delayed note, one missing count and no exportable report", () => {
  const r = rehearsal();
  assert.equal(r.phones, 6);
  assert.equal(r.counted, 5);
  assert.deepEqual(r.onStep, [5, 6]);
  assert.deepEqual(r.finished, [2, 3]);
  assert.equal(r.meanAbsoluteError, 1);
  assert.equal(fieldReport.safeParse(r).success, false);
});
test("explicit personal deep link, local choice and clean family names", () => {
  assert(showFirstWalk("#personal", () => 1));
  assert(!showFirstWalk("#routine", () => null));
  assert.equal(preference("beside"), "beside");
  assert.equal(preference("auto"), "walk");
  assert.equal(cleanFamilyName(" \u202eஅம்மா\n"), "அம்மா");
  assert.equal(
    familyBrand("en", { mom: "Amma", brand: "Walk with Amma" }, "Nani"),
    "Walk with Nani",
  );
});
test("each new control set includes eleven languages with matching keys", () => {
  for (const file of [
    "first-choice",
    "motivation-copy",
    "routine-copy",
    "walk-focus-copy",
  ]) {
    const copy = JSON.parse(
      readFileSync(new URL("../lib/" + file + ".json", import.meta.url)),
    );
    assert.deepEqual(
      Object.keys(copy).sort(),
      "bn en gu hi kn ml mr or pa ta te".split(" "),
    );
    for (const [locale, t] of Object.entries(copy)) {
      assert.deepEqual(
        Object.keys(t).sort(),
        Object.keys(copy.en).sort(),
        locale,
      );
      assert(Object.values(t).every(Boolean), locale);
    }
  }
});
