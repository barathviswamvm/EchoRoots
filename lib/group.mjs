import { z } from "zod";
import { parseLink } from "./pair-client.mjs";
const id = z.string().regex(/^[0-9a-f]{48}$/);
export const member = z.strictObject({
  name: z.string().trim().min(1).max(24),
  steps: z.number().int().min(0).max(31000000),
});
export const runner = z.strictObject({
  room: id,
  token: id,
  key: z.string().regex(/^[0-9a-f]{64}$/),
  owner: z.boolean(),
  start: z.number().int().nonnegative(),
  name: member.shape.name,
  expires: z.number().int().positive(),
});
export function circleLink(hash) {
  return hash.startsWith("#circle=")
    ? parseLink("#pair=" + hash.slice(8))
    : null;
}
export const stops = ["Marina", "Besant Nagar", "ECR", "Kovalam"];
export function marathon(people) {
  const steps = people.reduce((n, p) => n + member.parse(p).steps, 0);
  // Virtual 42.195 km course. One standard stride per step, no GPS or health data.
  const km = steps * 0.0007,
    progress = Math.min(1, km / 42.195);
  return { steps, km, progress, stop: Math.min(3, Math.floor(progress * 3)) };
}
export function meeting(steps, peer) {
  return [steps, peer].map((v) => Math.max(0, Math.min(1, v / 500)));
}
