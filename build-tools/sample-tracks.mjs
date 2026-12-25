// Usage: node build-tools/sample-tracks.mjs <folder with amma0-en.wav ... amma2-en.wav>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compactWave } from "../lib/studio.mjs";
const dir = process.argv[2];
if (!dir) throw Error("Supply the folder of Content Studio exports.");
const peaks = {};
for (const n of [0, 1, 2]) {
  const id = "amma" + n,
    en = id + "-en";
  const original = readFileSync("public/" + id + ".wav");
  const dub = compactWave(readFileSync(join(dir, en + ".wav")));
  writeFileSync("public/" + en + ".wav", dub);
  for (const [key, w] of [
    [id, original],
    [en, dub],
  ]) {
    const len = (w.length - 44) / 2;
    let max = 1;
    const values = Array.from({ length: 76 }, (_, i) => {
      let level = 0;
      for (
        let j = Math.floor((i * len) / 76);
        j < Math.floor(((i + 1) * len) / 76);
        j++
      )
        level += Math.abs(w.readInt16LE(44 + j * 2));
      max = Math.max(max, level);
      return level;
    });
    peaks[key] = values.map((x) =>
      Math.max(3, Math.round(40 * Math.sqrt(x / max))),
    );
  }
}
writeFileSync("lib/peaks.json", JSON.stringify(peaks) + "\n");
