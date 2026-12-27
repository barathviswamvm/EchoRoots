// Explicit opt-in only. Each batch sends at most 11 fictional text questions
// to a running Walk with Amma app, which in turn uses Sarvam credits.
import { probes } from "./answer-cases.mjs";
import first from "../lib/family-stories.json" with { type: "json" };
import more from "../lib/family-extras.json" with { type: "json" };
import { readFile } from "node:fs/promises";
import { excerpt } from "../lib/evidence.mjs";
const [origin, batch, only] = process.argv.slice(2);
if (
  !origin ||
  new URL(origin).origin !== origin ||
  !["mixed", "absent", "replay"].includes(batch) ||
  (only && !probes.some(([code]) => only === code))
) {
  throw Error(
    "Use node build-tools/answer-live.mjs https://your-deployment mixed|absent|replay [hi|en|…]",
  );
}
const rows = [];
for (const [code, mixed, sentence, absent] of probes) {
  if (only && code !== only) continue;
  if (batch === "replay" && code !== "hi") continue;
  const story = [...Object.values(first), ...Object.values(more)].find(
    (s) => s.id === "home-" + code,
  );
  const { words, firstEnd } = story;
  const question =
    batch === "replay"
      ? "Where did the narrator learn to ride a bike?"
      : batch === "mixed"
        ? mixed
        : absent;
  const expected =
    batch === "absent"
      ? null
      : sentence === 1
        ? [0, firstEnd]
        : [firstEnd + 1, words.length - 1];
  const body = {
    question,
    uiLanguage: "en",
    sources: [
      {
        locale: code + "-IN",
        speaker: batch === "replay" ? "Maa" : story.mom,
        words: words.map((w) => w.text),
      },
    ],
  };
  const start = performance.now();
  const row = {
    code,
    question,
    expected,
    at: new Date().toISOString(),
    pass: false,
  };
  rows.push(row);
  try {
    const response = await fetch(origin + "/api/ask", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(65000),
      headers: {
        "Content-Type": "application/json",
        "x-echo-request": "story",
        Origin: origin,
      },
      body: JSON.stringify(body),
    });
    row.http = response.status;
    const answer = await response.json();
    row.ms = Math.round(performance.now() - start);
    row.operations = JSON.parse(
      response.headers.get("x-walk-operations") || "[]",
    );
    if (!response.ok) {
      row.status = "http-error";
    } else if (answer.unverified) {
      row.status = "unverified";
    } else if (answer.match === null) {
      row.status = "silent";
      row.pass = expected === null;
    } else {
      const { first, last, source } = answer.match;
      row.actual = [first, last];
      row.status =
        answer.verifiedBy === "Sarvam Prism" ? "verified" : "unverified";
      const original = await readFile(
        new URL("../public" + story.audio, import.meta.url),
      );
      const cut = await excerpt(new Blob([original]), words, first, last);
      const samples = Buffer.from(await cut.audio.arrayBuffer()).subarray(44);
      const from = 44 + 2 * Math.round(words[first].start * 16000);
      const to = 44 + 2 * Math.round(words[last].end * 16000);
      row.identical =
        samples.length > 0 && samples.equals(original.subarray(from, to));
      row.pass =
        row.status === "verified" &&
        source === 0 &&
        row.identical &&
        expected?.[0] === first &&
        expected?.[1] === last;
    }
  } catch {
    row.status = "error";
    row.ms ??= Math.round(performance.now() - start);
  }
  console.error(
    code,
    row.http,
    row.status,
    row.ms,
    "ms",
    row.pass ? "pass" : "miss",
  );
  if (row.http === 429) break;
}
console.log(JSON.stringify({ origin, batch, rows }, null, 2));
if (!rows.length || !rows.every((row) => row.pass)) process.exitCode = 1;
