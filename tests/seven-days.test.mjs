import test from "node:test";
import assert from "node:assert/strict";
import { bases, dateAt, schedule, restoreWeek } from "../lib/seven-days.mjs";
const start = "2026-12-29",
  plan = {
    start,
    active: 5,
    mine: 1500,
    lang: "hi",
    restFirst: false,
    cards: null,
  };
test("walking targets adapt to both people, not a partial day or a single outlier", () => {
  const days = Object.fromEntries(
    [1300, 1500, 1700, 0, 0, 9999, 1500, 20000].map((steps, i) => [
      dateAt(start, i - 7),
      { steps },
    ]),
  );
  const pair = bases(days, start, 2000, {
    goal: 650,
    steps: [300, 350, 400, 0, 0, 0, 40000],
  });
  assert.deepEqual(pair, { active: 5, mine: 1500, other: 350 });
  assert.deepEqual(bases({}, start, 100), {
    active: 0,
    mine: 100,
    other: null,
  });
  assert.equal(schedule(plan, pair.other)[1].other, 350);
  assert.equal(schedule(plan)[1].other, null);
});
test("weekly schedules honour rest, include recovery, and stay under opted-in limits across year end", () => {
  for (const active of [0, 1, 3, 4, 7])
    for (const restFirst of [true, false])
      for (const mine of [50, 53, 1500, 50000]) {
        const rows = schedule({ ...plan, mine, active, restFirst }, 350);
        assert.equal(rows[6].date, "2027-01-04");
        assert.equal(rows[0].slot === null, restFirst);
        assert.equal(rows.filter((d) => d.minutes).length, active >= 4 ? 5 : 3);
        assert(
          rows.every(
            (d) =>
              d.mine <= mine &&
              d.other <= 350 &&
              [0, 5, 10, 15].includes(d.minutes),
          ),
        );
      }
});
test("preview plans expire and local data cannot add an arbitrary exercise", () => {
  const good = JSON.stringify(plan);
  assert.deepEqual(restoreWeek(good, "2027-01-04", "hi"), plan);
  for (const raw of [
    "bad",
    JSON.stringify({ ...plan, mine: 999999 }),
    JSON.stringify({ ...plan, evil: true }),
  ])
    assert.equal(restoreWeek(raw, start, "hi"), null);
  assert.equal(restoreWeek(good, start, "ta"), null);
  assert.equal(restoreWeek(good, "2027-01-05", "hi"), null);
});
test("a smaller goal takes effect on an existing saved week", () => {
  const rows = schedule(plan, 350, 50);
  assert.equal(rows[0].mine, 50);
  assert.equal(rows[1].mine, 50);
  assert.equal(rows[1].other, 350);
});
