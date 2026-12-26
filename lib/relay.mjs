import { z } from "zod";
import { supported } from "./locales.mjs";
const packet = z
  .object({
    format: z.literal("amma-walk-1"),
    id: z.string().uuid(),
    speaker: z.string().trim().min(1).max(36),
    title: z.string().trim().min(1).max(85),
    transcript: z.string().trim().min(1).max(1500),
    locale: z.enum([
      "ta-IN",
      "mixed",
      "en-IN",
      "hi-IN",
      "te-IN",
      "ml-IN",
      "kn-IN",
      "bn-IN",
      "or-IN",
      "gu-IN",
      "pa-IN",
      "mr-IN",
      "other",
    ]),
    translated: z.string().trim().max(3000),
    translationLocale: z
      .string()
      .refine((locale) => locale !== "mixed" && supported(locale))
      .optional(),
    question: z.string().trim().min(1).max(1000),
    words: z
      .array(
        z.object({
          text: z.string().max(150),
          start: z.number().min(0).max(25),
          end: z.number().min(0).max(25.1),
        }),
      )
      .max(200),
    audio: z.string().max(1066728),
  })
  .strict();
export async function pack(m) {
  const bytes = new Uint8Array(await m.clip.arrayBuffer());
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const {
    id,
    speaker,
    title,
    transcript,
    locale,
    translated,
    translationLocale,
    question,
    words,
  } = m;
  const data = packet.parse({
    format: "amma-walk-1",
    id,
    speaker,
    title,
    transcript,
    locale,
    translated,
    translationLocale,
    question,
    words,
    audio: btoa(raw),
  });
  return new File([JSON.stringify(data)], "walk-with-amma.json", {
    type: "application/json",
  });
}
export async function unpack(file, total) {
  if (file.size > 1200000) throw Error();
  const { audio, format, id, ...rest } = packet.parse(
    JSON.parse(await file.text()),
  );
  const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)),
    v = new DataView(bytes.buffer);
  if (
    bytes.length < 16044 ||
    bytes.length > 800044 ||
    bytes.length % 2 ||
    v.getUint32(0) !== 0x52494646 ||
    v.getUint32(4, true) !== bytes.length - 8 ||
    v.getUint32(8) !== 0x57415645 ||
    v.getUint32(12) !== 0x666d7420 ||
    v.getUint32(16, true) !== 16 ||
    v.getUint32(20, true) !== 65537 ||
    v.getUint32(24, true) !== 16000 ||
    v.getUint32(28, true) !== 32000 ||
    v.getUint16(32, true) !== 2 ||
    v.getUint16(34, true) !== 16 ||
    v.getUint32(36) !== 0x64617461 ||
    v.getUint32(40, true) !== bytes.length - 44
  )
    throw Error();
  return {
    ...rest,
    id: "relay-" + id,
    created: Date.now(),
    relayStart: total,
    clip: new Blob([bytes], { type: "audio/wav" }),
  };
}
