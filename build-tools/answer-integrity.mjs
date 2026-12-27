import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import first from "../lib/family-stories.json" with { type: "json" };
import extras from "../lib/family-extras.json" with { type: "json" };
import { indexedCandidate, indexedTranscript } from "../lib/answer-index.mjs";
import { eligible, excerpt } from "../lib/evidence.mjs";

// A local check of authored hints, timing and PCM bytes. No language model
// participates. The separate answer-live runner measures actual retrieval.
export async function checkIntegrity() {
  const rows = {};
  for (const story of [...Object.values(first), ...Object.values(extras)]) {
    const locale = story.code + "-IN";
    const bytes = await readFile(
      new URL("../public" + story.audio, import.meta.url),
    );
    const clip = new Blob([bytes], { type: "audio/wav" });
    const script = story.words.map((w) => w.text);
    assert(
      eligible({
        clip,
        locale,
        words: story.words,
        transcript: script.join(" "),
      }),
      story.id,
    );
    const lines = indexedTranscript(locale, script);
    assert.equal(lines?.length, 2, story.id);
    assert(!indexedTranscript(locale, [...script.slice(0, -1), "edited."]));
    const row = (rows[story.code] ??= {
      stories: 0,
      excerpts: 0,
      originalBytes: 0,
    });
    row.stories++;
    for (const [question, first, last] of [
      [story.q1, 0, story.firstEnd],
      [story.q2, story.firstEnd + 1, script.length - 1],
    ]) {
      const target = indexedCandidate(lines, question);
      assert.equal(target?.first, first);
      assert.equal(target?.last, last);
      assert(!indexedCandidate(lines, question + " And what did it cost?"));
      const cut = await excerpt(clip, story.words, target.first, target.last);
      const samples = Buffer.from(await cut.audio.arrayBuffer()).subarray(44);
      const from = 44 + 2 * Math.round(story.words[first].start * 16000);
      const to = 44 + 2 * Math.round(story.words[last].end * 16000);
      assert(
        samples.length > 0 && samples.equals(bytes.subarray(from, to)),
        story.id,
      );
      row.excerpts++;
      row.originalBytes += samples.length;
    }
  }
  return rows;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(await checkIntegrity(), null, 2));
