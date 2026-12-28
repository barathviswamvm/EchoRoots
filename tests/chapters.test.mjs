import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import chapters from "../lib/chapters.json" with { type: "json" };
import first from "../lib/family-stories.json" with { type: "json" };
import more from "../lib/family-extras.json" with { type: "json" };
const all = [...Object.values(first), ...Object.values(more)];

test("All eleven story shelves have three distinct full recordings", () => {
  assert.equal(all.length, 33);
  assert.deepEqual(Object.keys(chapters).sort(), all.map((x) => x.id).sort());
  assert.equal(new Set(Object.values(chapters).map((x) => x.audio)).size, 33);
  assert.equal(new Set(Object.values(chapters).map((x) => x.english)).size, 33);
  for (const l of new Set(all.map((x) => x.code)))
    assert.equal(all.filter((x) => x.code === l).length, 3);
});
test("Each full story has two answer cues, a waveform and ordered caption bounds", () => {
  for (const { id, q1, q2 } of all) {
    const story = chapters[id];
    const { seconds, cues, answers, english, audio, peaks } = story;
    assert.ok(seconds >= 80 && seconds <= 100, id + " duration " + seconds);
    assert.match(
      audio,
      new RegExp("^/chapters/" + id + "-[a-f0-9]{10}\\.mp3$"),
    );
    const file = new URL("../public" + audio, import.meta.url);
    assert.ok(statSync(file).size > seconds * 6500, id);
    assert.ok(readFileSync(file).subarray(0, 3).equals(Buffer.from("ID3")));
    assert.ok(english.length > 220);
    assert.equal(peaks.length, 56);
    assert.ok(peaks.every((v) => v >= 0 && v <= 1) && Math.max(...peaks) > 0.5);
    assert.ok(q1 && q2);
    assert.equal(answers.length, 2);
    assert.equal(new Set(answers).size, 2);
    assert.ok(
      answers.every((i) => Number.isInteger(i) && cues[i]?.text.length > 2),
    );
    assert.equal(cues[0].start, 0);
    assert.equal(cues.at(-1).end, seconds);
    for (const [i, c] of cues.entries()) {
      assert.ok(c.start < c.end && c.text.trim(), id + " cue " + i);
      if (i) assert.ok(c.start > cues[i - 1].end);
    }
  }
});
test("The bakery questions retrieve their original spoken sentences", () => {
  const en = chapters["home-en"];
  assert.deepEqual(
    en.answers.map((i) => en.cues[i].text),
    [
      "We walked the long way to see the bakery lights come on.",
      "We split one warm bun on the steps.",
    ],
  );
  assert.equal(en.cues.map((c) => c.text).join(" "), en.english);
});
