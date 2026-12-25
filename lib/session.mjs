import { Problem } from "./sarvam.mjs";
import { mira, miraPath } from "./mira.mjs";
export async function issueSession() {
  const key = process.env.SARVAM_VOICE_KEY?.trim();
  if (!key) throw new Problem("Voice Agents needs a separate key.", 503);
  const response = await fetch(
    "https://apps.sarvam.ai/api/app-runtime/" +
      miraPath +
      "?interaction_type=call&version=" +
      mira.version,
    {
      headers: { "X-API-Key": key },
      signal: AbortSignal.timeout(14000),
      cache: "no-store",
      redirect: "error",
    },
  );
  if (!response.ok)
    throw new Problem(
      "Voice Agents returned " + response.status + ". Please try later.",
      502,
    );
  const data = await response.json();
  const endpoint = new URL(data.url);
  if (
    endpoint.protocol !== "wss:" ||
    !endpoint.hostname.endsWith(".sarvam.ai") ||
    !data.reference_id
  )
    throw new Problem("Invalid voice session.", 502);
  return { url: data.url, reference_id: data.reference_id };
}
