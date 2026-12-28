import { z } from "zod";
import { tomorrowQuestion } from "./tomorrow.mjs";
import { familyWeek, sharedWeek } from "./family-week.mjs";
const secret = z.string().regex(/^[0-9a-f]{48}$/);
const key = z.string().regex(/^[0-9a-f]{64}$/);
export const familyQuestion = z.strictObject({
  id: secret,
  text: z.string().trim().min(2).max(240),
});
export const device = z.strictObject({
  room: secret,
  token: secret,
  invite: secret.optional(),
  key,
  role: z.enum(["owner", "guest"]),
  name: z.string().trim().min(1).max(24),
  since: z.iso.date(),
  outgoing: familyQuestion.optional(),
  tomorrow: tomorrowQuestion.optional(),
  answeredTomorrow: secret.optional(),
  week: familyWeek.optional(),
  dismissed: secret.optional(),
  playbackDay: z.iso.date().optional(),
});
export const profile = z.strictObject({
  name: z.string().trim().min(1).max(24),
  question: familyQuestion.optional(),
  tomorrow: tomorrowQuestion.optional(),
  week: sharedWeek.optional(),
  playbackDay: z.iso.date().optional(),
  goal: z.number().int().min(1).max(50000),
  days: z
    .array(z.tuple([z.iso.date(), z.number().int().min(0).max(1000000)]))
    .max(7),
});
export const random = (n = 24) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (i) =>
    i.toString(16).padStart(2, "0"),
  ).join("");
export function parseLink(hash) {
  const [room, invite, k, ...extra] = hash.replace(/^#pair=/, "").split(".");
  if (
    !hash.startsWith("#pair=") ||
    extra.length ||
    !secret.safeParse(room).success ||
    !secret.safeParse(invite).success ||
    !key.safeParse(k).success
  )
    return null;
  return { room, invite, key: k };
}
const utf = new TextEncoder();
function parameters(session, context, iv) {
  return {
    name: "AES-GCM",
    iv,
    additionalData: utf.encode(session.room + ":" + context),
  };
}
function importKey(session) {
  const bytes = Uint8Array.from(key.parse(session.key).match(/../g), (h) =>
    parseInt(h, 16),
  );
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
export async function seal(session, context, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new Uint8Array(
    await crypto.subtle.encrypt(
      parameters(session, context, iv),
      await importKey(session),
      utf.encode(text),
    ),
  );
  let binary = String.fromCharCode(...iv);
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export async function unseal(session, context, encoded) {
  const data = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt(
    parameters(session, context, data.slice(0, 12)),
    await importKey(session),
    data.slice(12),
  );
  return new TextDecoder().decode(plain);
}
