// Owner-only build step for the bundled sample recordings.
import fs from "node:fs";
import { createHash } from "node:crypto";
import inputs from "./episodes.json" with { type: "json" };
const root = "./",
  out = root + "public/family/",
  families = {};

const cache =
  ".next/cache/walk-" +
  createHash("sha256")
    .update(JSON.stringify(inputs))
    .digest("hex")
    .slice(0, 16) +
  ".json";
const data = process.argv[2]
  ? JSON.parse(fs.readFileSync(process.argv[2]))
  : fs.existsSync(cache)
    ? JSON.parse(fs.readFileSync(cache))
    : (await import("./speech.mjs")).default;
if (Object.keys(data).length !== 23) throw Error("missing");
for (const [code, v] of Object.entries(data)) {
  const [mom, brand, title, q1, a1, q2, a2, translated, notice, question] =
      inputs[code],
    buf = (s) => Buffer.from(v[s], "base64"),
    duration = (b) => (b.length - 44) / 32000;
  const clip = Buffer.concat([
    buf("a1"),
    Buffer.alloc(6400),
    buf("a2").subarray(44),
  ]);
  clip.writeUInt32LE(clip.length - 8, 4);
  clip.writeUInt32LE(clip.length - 44, 40);
  const write = (suffix, b) => {
    let file = code + suffix + ".wav";
    fs.writeFileSync(out + file, b);
    return "/family/" + file;
  };
  const row = (a, t, shift) => {
    let tokens = t.split(/\s+/);
    if (!a?.length) throw Error("Empty alignment for " + code);
    return a.map((w, i) => ({
      text: tokens.length === a.length ? tokens[i] : w.text,
      start: +(w.start + shift).toFixed(5),
      end: +(w.end + shift).toFixed(5),
    }));
  };
  let words = [
    ...row(v.a1words, a1, 0),
    ...row(v.a2words, a2, duration(buf("a1")) + 0.2),
  ];
  let peaks = Array.from({ length: 112 }, (_, i) => {
    let max = 0,
      size = (clip.length - 44) / 2;
    for (
      let j = Math.floor((size * i) / 112);
      j < Math.floor((size * (i + 1)) / 112);
      j++
    )
      max = Math.max(max, Math.abs(clip.readInt16LE(44 + 2 * j)));
    return +Math.sqrt(max / 32768).toFixed(3);
  });
  families[code] = {
    code: code.split("-")[0],
    id: "home-" + (code === "en-1" ? "en" : code),
    brand,
    mom,
    title,
    notice,
    question,
    translated,
    q1,
    q2,
    audio: write("", clip),
    ask1: write("-q1", buf("q1")),
    ask2: write("-q2", buf("q2")),
    seconds: duration(clip),
    ask1Seconds: duration(buf("q1")),
    ask2Seconds: duration(buf("q2")),
    firstEnd: v.a1words.length - 1,
    words,
    peaks,
  };
}
fs.mkdirSync(".next/cache", { recursive: true });
fs.writeFileSync(cache, JSON.stringify(data));
fs.writeFileSync(
  root + "lib/family-extras.json",
  JSON.stringify(families, null, 2) + "\n",
);
