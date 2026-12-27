import { z } from "zod";
import { dayKey } from "./walk.mjs";
import { seal, unseal } from "./pair-client.mjs";

const goal = z.number().int().min(1).max(50000);
export const marker = z
  .strictObject({
    from: z.iso.date(),
    count: goal,
    goal,
    reply: z.string().regex(/^[a-f0-9]{48}$/).optional(),
  })
  .refine((row) => row.count <= row.goal);
export function placeMarker(today, steps, target, tomorrow) {
  const date = new Date(today + "T12:00:00");
  if (tomorrow) date.setDate(date.getDate() + 1);
  return marker.parse({
    from: dayKey(date),
    count: Math.min(steps, target),
    goal: target,
  });
}
export function progress(steps, target) {
  return Math.min(1, Math.max(0, steps / target));
}
export function threshold(point, target) {
  // Keep the ratio exact until the final step, even for unequal odd targets.
  return Math.ceil((point.count * target) / point.goal);
}
export function available(point, today, steps, target) {
  return today >= point.from && steps >= threshold(point, target);
}
export async function packMarker(session, message, point, clip) {
  const context = "beside:" + session.role + ":" + message;
  const profile = await seal(
    session,
    context + ":at",
    JSON.stringify(marker.parse(point)),
  );
  const voice = await seal(session, context + ":wav", clip);
  return { message, profile, voice };
}
function sender(session, message) {
  return (
    "beside:" + (session.role === "owner" ? "guest" : "owner") + ":" + message
  );
}
export async function readMarker(session, row) {
  const encoded = await unseal(
    session,
    sender(session, row.message) + ":at",
    row.profile,
  );
  return {
    ...marker.parse(JSON.parse(encoded)),
    id: row.message,
    expires: row.expires,
  };
}
export async function readClip(session, message, voice) {
  const clip = await unseal(session, sender(session, message) + ":wav", voice);
  if (!clip.startsWith("UklGR") || !/^[A-Za-z0-9+/]+=*$/.test(clip))
    throw Error();
  return clip;
}
