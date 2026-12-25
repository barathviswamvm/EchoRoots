import { createHmac, timingSafeEqual } from "node:crypto";
import { validWave, Problem } from "./sarvam.mjs";
import { supported } from "./locales.mjs";

const base = "https://api.sarvam.ai/dubbing/jobs";
const key = () => process.env.SARVAM_API_KEY.trim();
const unavailable = () =>
  new Problem(
    "Content Studio could not finish this translation. Your original is unchanged.",
    502,
  );
const signature = (text) =>
  createHmac("sha256", key())
    .update("walk-dub-v1:" + text)
    .digest("base64url");
const validID = /^[a-zA-Z0-9_-]{5,150}$/;
function ticket(id, target) {
  const text = [id, target, Date.now() + 3600000].join(".");
  return text + "." + signature(text);
}
function verify(token) {
  const [id, target, expires, mac, ...extra] = token.split(".");
  const expected = signature([id, target, expires].join("."));
  if (
    extra.length ||
    !validID.test(id) ||
    !supported(target) ||
    !(Number(expires) > Date.now()) ||
    !mac ||
    Buffer.byteLength(mac) !== expected.length ||
    !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
  )
    throw new Problem(
      "Translation expired. Start again from the original.",
      403,
    );
  return { id, target };
}
async function request(path, method = "GET", json = undefined) {
  const r = await fetch(base + path, {
    method,
    headers: {
      "api-subscription-key": key(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(json),
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
    redirect: "error",
  });
  if (!r.ok)
    throw new Problem(
      "Content Studio returned " + r.status + ". Please try later.",
      502,
    );
  return (await r.json()).data;
}
async function storage(link, body) {
  const url = new URL(link);
  if (
    url.protocol !== "https:" ||
    ![
      ".blob.core.windows.net",
      ".sarvam.ai",
      ".amazonaws.com",
      ".googleapis.com",
    ].some((s) => url.hostname.endsWith(s))
  )
    throw new Problem("Unexpected Content Studio storage location.", 502);
  const r = await fetch(url, {
    method: body ? "PUT" : "GET",
    body,
    headers: body
      ? { "Content-Type": "audio/wav", "x-ms-blob-type": "BlockBlob" }
      : {},
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(18000),
  });
  if (!r.ok)
    throw new Problem(
      "Content Studio transfer failed (" + r.status + "). Please try later.",
      502,
    );
  return r;
}
export async function createDub(audio, source, target, consent) {
  if (
    !consent ||
    !validWave(audio) ||
    audio.length < 32044 ||
    !supported(source) ||
    !supported(target) ||
    target === "mixed" ||
    source === "mixed" ||
    source === target
  )
    throw new Problem(
      "Confirm permission and choose a different language for a 1–25 second story.",
    );
  const data = await request("", "POST", {
    src_lang: source,
    target_langs: [target],
    export_options: ["audio"],
    num_speakers: 1,
    voice_cloning: false,
    voice_id: "ishita",
    pace_preset: "normal",
    editor_flow: false,
    job_name: "Walk with Amma",
  });
  if (!validID.test(data?.job_id || "") || !data?.upload_url)
    throw unavailable();
  await storage(data.upload_url, audio);
  await request("/" + data.job_id + "/start", "POST");
  return { ticket: ticket(data.job_id, target) };
}
export async function checkDub(token) {
  const { id, target } = verify(token);
  const info = await request("/" + id + "/live-status");
  if (["failed", "deleted"].includes(info?.status)) throw unavailable();
  if (["queued", "not_started", "in_progress"].includes(info?.status))
    return {
      progress: Math.min(
        98,
        Math.max(0, Math.floor(Number(info.progress) || 0)),
      ),
    };
  if (!["completed", "partial_failure"].includes(info?.status))
    throw unavailable();
  const result = await request("/" + id + "/export-status?limit=10");
  const out = result?.exports?.find(
    (e) =>
      e.export_type === "audio" && e.target_language === target && !e.is_stale,
  );
  if (out?.status === "failed" || (!out && info.status === "partial_failure"))
    throw unavailable();
  if (out?.status !== "completed" || !out.download_url) return { progress: 99 };
  const response = await storage(out.download_url);
  if (Number(response.headers.get("content-length")) > 9000000)
    throw unavailable();
  return compactWave(Buffer.from(await response.arrayBuffer()));
}
// Studio currently exports 44.1 kHz stereo PCM24. At 25s this exceeds
// the function response limit. Downmix speech and remove container metadata.
export function compactWave(w) {
  if (
    w.length < 44 ||
    w.length > 9000000 ||
    w.toString("ascii", 0, 4) !== "RIFF" ||
    w.toString("ascii", 8, 12) !== "WAVE"
  )
    throw unavailable();
  let fmt, data;
  for (let pos = 12; pos + 8 <= w.length;) {
    const size = w.readUInt32LE(pos + 4),
      id = w.toString("ascii", pos, pos + 4);
    pos += 8;
    if (pos + size > w.length) throw unavailable();
    if (id === "fmt ") fmt = w.subarray(pos, pos + size);
    if (id === "data") data = w.subarray(pos, pos + size);
    pos += size + (size % 2);
  }
  if (!fmt || fmt.length < 16 || !data?.length) throw unavailable();
  const type = fmt.readUInt16LE(0),
    channels = fmt.readUInt16LE(2),
    rate = fmt.readUInt32LE(4),
    width = fmt.readUInt16LE(14) / 8;
  if (
    !(
      type === 1 ||
      (type === 65534 && fmt.length >= 40 && fmt.readUInt32LE(24) === 1)
    ) ||
    ![1, 2].includes(channels) ||
    ![2, 3].includes(width) ||
    rate < 8000 ||
    rate > 48000
  )
    throw unavailable();
  const frames = data.length / (width * channels);
  if (!Number.isInteger(frames) || frames > rate * 30) throw unavailable();
  const out = Buffer.alloc(44 + frames * 2);
  out.write("RIFF");
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt32LE(65537, 20);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(frames * 2, 40);
  for (let i = 0, j = width - 2; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++, j += width) sum += data.readInt16LE(j);
    out.writeInt16LE(Math.trunc(sum / channels), 44 + i * 2);
  }
  return out;
}
