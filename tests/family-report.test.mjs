import test from "node:test";
import assert from "node:assert/strict";
import {
  crossing,
  sharedPlayback,
  reportFacts,
  postcardFacts,
} from "../lib/family-report.mjs";
import { exampleWeek } from "../lib/family-week.mjs";
import { profile } from "../lib/pair-client.mjs";
import copy from "../lib/family-report-copy.json" with { type: "json" };
const date = "2026-12-28";
test("Companion moves only after a genuine same-day increase at the same goal", () => {
  const a = { id: "pair", date, goal: 351, steps: 175 };
  assert.equal(crossing(a, { ...a, steps: 176 }), "half");
  assert.equal(crossing(a, { ...a, steps: 351 }), "finish");
  assert.equal(crossing({ ...a, steps: 176 }, { ...a, steps: 177 }), "advance");
  for (const diff of [
    { goal: 300 },
    { date: "2026-12-29" },
    { steps: 0 },
    { steps: 175 },
    { id: "new" },
  ])
    assert.equal(crossing(a, { ...a, steps: 351, ...diff }), null);
});
test("Only current-day explicit playback permits survive in the paired payload", () => {
  const before = { name: "A", days: [], goal: 250 };
  assert.deepEqual(profile.parse(before), before);
  for (const permit of [undefined, "2026-12-27", null, ""]) {
    assert.equal(
      JSON.stringify(
        profile.parse({ ...before, playbackDay: sharedPlayback(permit, date) }),
      ),
      JSON.stringify({ name: "A", goal: 250, days: [] }),
    );
  }
  assert.equal(sharedPlayback(date, date), date);
  assert.equal(
    profile.safeParse({ ...before, playbackDay: "guess" }).success,
    false,
  );
});
test("Postcard includes only goal counts and sample status", () => {
  const { report: view } = exampleWeek(date);
  assert.deepEqual(postcardFacts(view, true), {
    mine: 5,
    planned: 5,
    shared: 4,
    available: 5,
    sample: true,
  });
  const data = reportFacts(view, {}, true);
  assert.equal(data.plays, 3);
  assert.equal(data.after, 2475);
  assert.equal(data.best.steps, 1770);
  assert.equal(reportFacts(view, {}).after, null);
  const days = Object.fromEntries(
    view.rows.map((r) => [
      r.date,
      { walkMark: { target: 1500, playedAt: 750 } },
    ]),
  );
  days[view.rows[0].date].walkMark.playedAt = 0;
  assert.equal(reportFacts(view, days).plays, 4);
});
test("All family report translations have matching fields", () => {
  assert.equal(Object.keys(copy).length, 11);
  for (const o of Object.values(copy)) {
    assert.deepEqual(Object.keys(o), Object.keys(copy.en));
    assert.equal(
      Object.values(o).every((x) => x.trim()),
      true,
    );
  }
});
