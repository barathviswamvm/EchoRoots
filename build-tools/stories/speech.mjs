import fs from "node:fs";
const data = JSON.parse(
  fs.readFileSync(new URL("./episodes.json", import.meta.url)),
);
const voices = {
  en: "aparna_en_companion",
  hi: "roopa_hi_companion",
  ta: "meenakshi_ta_narration",
  te: "sravani_te_companion",
  kn: "chaitra_kn_narration",
  ml: "anagha_ml_companion",
  mr: "neha_mr_narration",
  bn: "roopa_bn_conversational",
  gu: "pooja_gu_conversational",
  pa: "harpreet_pa_narration",
  or: "rashmita_or_companion",
};
let key = process.env.SARVAM_API_KEY?.trim();
if (!key) throw Error("Key missing");
const sleep = (n) => new Promise((r) => setTimeout(r, n));
async function api(url, p) {
  const file = p instanceof FormData;
  for (let i = 0; i < 3; i++) {
    const r = await fetch("https://api.sarvam.ai/" + url, {
      method: "POST",
      headers: {
        "api-subscription-key": key,
        ...(file ? {} : { "Content-Type": "application/json" }),
      },
      body: file ? p : JSON.stringify(p),
      signal: AbortSignal.timeout(42000),
      redirect: "error",
    });
    if (r.ok) return r.json();
    if (r.status < 429) throw Error("status " + r.status);
    await sleep(3000 * (i + 1));
  }
  throw Error("Too busy");
}
const results = {};
async function build(l) {
  const a = data[l],
    code = l.split("-")[0],
    language_code = (code === "or" ? "od" : code) + "-IN",
    pack = (results[l] = {});
  for (let [k, text] of [
    ["q1", a[3]],
    ["q2", a[5]],
    ["a1", a[4]],
    ["a2", a[6]],
  ]) {
    try {
      const x = await api("text-to-speech", {
        model: "bulbul:v4-flash",
        language_code,
        speaker: voices[code],
        text,
        speech_sample_rate: 16000,
        output_audio_codec: "wav",
      });
      const wav = Buffer.from(x.audios[0], "base64");
      if (
        wav.toString("ascii", 0, 4) !== "RIFF" ||
        wav.readInt32LE(24) !== 16000 ||
        wav.toString("ascii", 36, 40) !== "data"
      )
        throw Error("WAV");
      pack[k] = x.audios[0];
      if (k[0] === "a") {
        let form = new FormData();
        form.append(
          "file",
          new Blob([wav], { type: "audio/wav" }),
          "story.wav",
        );
        form.append("model", "saaras:v4");
        form.append("mode", "transcribe");
        form.append("language_code", language_code);
        form.append("timestamp_granularity", "word");
        let trans = await api("speech-to-text", form);
        pack[k + "words"] =
          trans.words?.map(({ text, start, end }) => ({ text, start, end })) ??
          [];
      }
      console.log(
        l,
        k,
        Math.round((wav.length - 44) / 32),
        pack[k + "words"]?.length || 0,
      );
    } catch (e) {
      console.log(l, k, e.message.slice(0, 57));
    }
    await sleep(500);
  }
}

let langs = Object.keys(data);
await Promise.all(
  [1, 2, 3].map(async () => {
    while (langs.length) await build(langs.shift());
  }),
);
if (
  Object.values(results).some(
    (x) => !x.a1words?.length || !x.a2words?.length || !x.q1 || !x.q2,
  )
)
  throw Error("Speech pack incomplete");
export default results;
