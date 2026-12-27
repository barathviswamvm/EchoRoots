import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createTwenty, demoTick } from "../lib/first-twenty.mjs";

const sample = (timeStamp, z = 9.81) => ({
  timeStamp,
  accelerationIncludingGravity: { x: 0, y: 0, z },
});
function pulses(run, from, n) {
  const changes = [];
  for (let t = from; t < from + 500 * n; t += 20) {
    const value = run(
      t,
      sample(t, 9.81 + 2 * Math.sin(((t - from) * 2 * Math.PI) / 500)),
    );
    if (value) changes.push(value);
  }
  return changes;
}

test("the isolated first walk uses the actual pedometer and unlocks once at step 10", () => {
  const run = createTwenty("sensor", 0);
  assert.equal(run(5, {}), null);
  assert.equal(run(10, sample(10, 0)), null);
  assert.equal(run(15), null);
  const result = pulses(run, 100, 25);
  assert.deepEqual(
    result.filter((x) => x.unlock).map((x) => x.steps),
    [10],
  );
  assert.equal(result.at(-1).steps, 20);
  assert.equal(run(14400, sample(14400)), null);
});

test("a cadence restart crossing halfway still delivers exactly one note", () => {
  const run = createTwenty("sensor", 0);
  const first = pulses(run, 0, 9);
  assert.equal(first.at(-1).steps, 9);
  assert.ok(first.every((item) => !item.unlock));
  const second = pulses(run, 6200, 18);
  assert.deepEqual(
    second.filter((x) => x.unlock).map((x) => x.steps),
    [12],
  );
  assert.equal(second.at(-1).steps, 20);
});

test("motion loss and timeout never generate demo steps", () => {
  const run = createTwenty("sensor", 0);
  assert.equal(run(5200), null);
  assert.deepEqual(run(5300, sample(5300)), {
    steps: 0,
    issue: "signal",
    unlock: false,
  });
  assert.equal(run(6000), null);
  const stopped = createTwenty("sensor", 0);
  for (let i = 0; i < 120000; i += 500) stopped(i, sample(i));
  assert.deepEqual(stopped(120000), {
    steps: 0,
    issue: "timeout",
    unlock: false,
  });
});

test("only explicit demo ticks progress a simulation, including the last 10 steps", () => {
  const simulated = createTwenty("demo", 0);
  for (let i = 1; i <= 20; i++) {
    assert.equal(simulated(i * demoTick, sample(i * demoTick)), null);
    assert.deepEqual(simulated(i * demoTick), {
      steps: i,
      issue: null,
      unlock: i === 10,
    });
  }
  assert.equal(simulated(21 * demoTick), null);
  assert.throws(() => createTwenty("other", 0), RangeError);
});

test("all editions have first-walk instructions, captions and local audio", () => {
  const json = (name) =>
    JSON.parse(
      readFileSync(new URL("../lib/" + name + ".json", import.meta.url)),
    );
  const labels = json("first-twenty");
  const stories = {
    ...json("family-stories"),
    en: json("family-extras")["en-1"],
  };
  assert.deepEqual(Object.keys(labels).sort(), Object.keys(stories).sort());
  for (const [lang, copy] of Object.entries(labels)) {
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(labels.en).sort());
    assert.ok(Object.values(copy).every((s) => s.trim()));
    assert.match(copy.title, /20/);
    assert.match(copy.intro, /10/);
    assert.ok(stories[lang].words.length);
    assert.ok(
      existsSync(new URL("../public" + stories[lang].audio, import.meta.url)),
    );
  }
});

test("shared motion guidance and audio controls are available in every non-English edition", () => {
  const json = (path) =>
    JSON.parse(
      readFileSync(new URL("../lib/" + path + ".json", import.meta.url)),
    );
  const keys = [
    "Close",
    "Stop",
    "Try again",
    "Play",
    "steps",
    "Fictional voice",
    "Open this page on a phone with motion sensors using HTTPS.",
    "Motion access is off. Allow it in your browser settings, then try again.",
    "No motion readings. Check motion access or try another phone.",
    "The check timed out. Start again when you have time to walk.",
    "The check stopped when you left this page. Keep it open and try again.",
    "Keep the screen on. Carry your phone as usual and count 20 steps at your own pace.",
    "Allow motion if asked. Keep this page open while we check for readings.",
    "Sample unavailable. Check your connection.",
  ];
  for (const code of Object.keys(json("first-twenty"))) {
    if (code === "en") continue;
    const dictionary = json("ui/" + code);
    for (const key of keys)
      assert.ok(dictionary[key]?.trim(), code + " " + key);
  }
});
