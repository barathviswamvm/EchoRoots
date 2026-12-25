import { guard, failure, bulbul, Problem } from "../../../lib/sarvam.mjs";
import { guides } from "../../../lib/guides";
export const maxDuration = 20;
const cache = new Map<string, Promise<Uint8Array>>();
export async function POST(req: Request) {
  try {
    guard(req, 256);
    const { language, cue } = await req.json().catch(() => ({}));
    if (
      typeof language !== "string" ||
      !Object.hasOwn(guides, language) ||
      typeof cue !== "string"
    )
      throw new Problem("Unknown language or cue.");
    const g = guides[language];
    const text =
      cue === "start"
        ? g.intro
        : cue === "again"
          ? g.unlocked
          : cue === "goal"
            ? g.goal
            : /^day[0-6]$/.test(cue)
              ? g.prompts[Number(cue[3])]
              : cue === "500" || cue === "1000"
                ? cue + " " + g.steps + ". " + g.unlocked
                : "";
    if (!text) throw new Problem("Unknown cue.");
    const id = language + ":" + cue;
    let task = cache.get(id);
    if (!task) {
      task = bulbul(language, text).catch((e) => {
        cache.delete(id);
        throw e;
      });
      cache.set(id, task);
    }
    return new Response(new Uint8Array(await task), {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (e) {
    return failure(e);
  }
}
