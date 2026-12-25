import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  amplitude,
  chapters,
  ending,
  formatFor,
  intro,
  playbackGain,
  reelWeek,
  sampleDays,
  voiceTrack,
  wrap,
} from "../lib/reel.mjs";

test("Reel gets the same fictional totals as the Cowork packet", () => {
  const sample = JSON.parse(
    readFileSync(new URL("../lib/sample-week.json", import.meta.url)),
  );
  const week = reelWeek(sampleDays);
  assert.equal(week.total, sample.steps);
  assert.equal(week.flowers.filter(Boolean).length, sample.flowers);
  assert.deepEqual(reelWeek([]).flowers, new Array(7).fill(false));
});
test("Shared reel counts a flower only on days both walkers reached the threshold", () => {
  const week = reelWeek(
    [0, 500, 499, 700, 200, -1, Infinity],
    [700, 500, 680, 499, 501, 900, 900],
  );
  assert.deepEqual(week.flowers, [
    false,
    true,
    false,
    false,
    false,
    false,
    false,
  ]);
  assert.equal(week.total, 1899 + 4680);
  assert.equal(week.paired, true);
});
test("Only the original voice and selected caption reach the encoder", () => {
  const clip = new Blob(["original"]),
    m = {
      id: "abc",
      clip,
      dub: { audio: new Blob(["translation"]) },
      transcript: "வணக்கம்",
      translated: "Hello",
      speaker: "Family",
      diary: "private",
    };
  assert.deepEqual(voiceTrack(m, true), { clip, caption: "Hello" });
  assert.deepEqual(voiceTrack(m, false), { clip, caption: "வணக்கம்" });
  for (const change of [
    { clip: undefined },
    { clip: new Blob([]) },
    { id: "amma1" },
    { transcript: " " },
  ])
    assert.throws(() => voiceTrack({ ...m, ...change }, false));
  assert.throws(() => voiceTrack({ ...m, translated: "" }, true));
});
test("Sequential tracks leave time for walking milestones and the final question", () => {
  const plan = chapters([5.3, 12]);
  assert.equal(plan.scenes[0].start, intro);
  assert.equal(plan.scenes[1].start, intro + 5.3);
  assert.equal(plan.outro, intro + 5.3 + 12);
  assert.equal(plan.total, plan.outro + ending);
  for (const invalid of [[], [1, 2, 3], [Infinity], [30], [NaN], [1, 0]])
    assert.throws(() => chapters(invalid));
});
test("Video recording selects a supported audio-capable container", () => {
  assert.match(
    formatFor(() => true),
    /mp4a/,
  );
  assert.match(
    formatFor((x) => x.includes("webm")),
    /opus/,
  );
  assert.equal(
    formatFor((x) => x === "video/mp4"),
    "video/mp4",
  );
  assert.equal(
    formatFor(() => false),
    undefined,
  );
});
test("Long words stay in view without splitting Tamil vowel marks", () => {
  assert.deepEqual(
    wrap("சா சா சாசா", 2, (t) => t.length),
    ["சா", "சா", "சா", "சா"],
  );
  assert.deepEqual(
    wrap("Our  next\n walk", 8, (t) => t.length),
    ["Our next", "walk"],
  );
});
test("Waveform uses local original samples, quiet recordings get limited gain", () => {
  const pcm = new Float32Array(800).fill(0.25);
  const buffer = { numberOfChannels: 1, getChannelData: () => pcm };
  assert.equal(playbackGain(buffer), 3);
  assert.deepEqual(amplitude(buffer), new Array(80).fill(0.5));
  pcm[3] = 1;
  assert.equal(playbackGain(buffer), 0.84);
  pcm.fill(0);
  assert.equal(playbackGain(buffer), 1);
});
