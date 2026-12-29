import { z } from "zod";
import { readQuestion } from "./answer-request.mjs";
const language = z.enum([
  "en",
  "hi",
  "ta",
  "te",
  "ml",
  "kn",
  "mr",
  "bn",
  "gu",
  "pa",
  "or",
]);
const choices = z
  .object({ from: language, to: language })
  .refine((x) => x.from !== x.to);
export const pairedCaption = z
  .strictObject({
    from: language,
    to: language,
    translated: z.string().trim().min(1).max(650),
  })
  .refine((x) => x.from !== x.to);

// The sender opts in for a single outgoing note. Nothing from the room,
// recipient's device or the walking log is passed to either endpoint.
export async function translateDraft({ draft, consent, from, to, signal }) {
  if (
    consent !== true ||
    !choices.safeParse({ from, to }).success ||
    !draft?.startsWith("UklGR")
  )
    throw Error("Check choices");
  const bytes = Uint8Array.from(atob(draft), (c) => c.charCodeAt(0));
  if (bytes.length > 205000) throw Error("Clip too large");
  const first = await readQuestion(
    "/api/transcribe?locale=" + from + "-IN",
    bytes,
    "audio/wav",
    signal,
    30000,
  );
  signal.throwIfAborted();
  const transcript = first.data?.transcript;
  if (!first.response.ok || !transcript) throw Error("No transcript");
  const next = await readQuestion(
    "/api/conversation",
    JSON.stringify({ consent, from, to, transcript }),
    "application/json",
    signal,
    26000,
  );
  signal.throwIfAborted();
  if (!next.response.ok) throw Error("No translation");
  return {
    transcript,
    caption: pairedCaption.parse({
      from,
      to,
      translated: next.data?.translated,
    }),
  };
}
