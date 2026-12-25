import { parentCopy } from "../../../lib/parent";
import { measure } from "../../../lib/measurement.mjs";
import { guard, failure, bulbul, Problem } from "../../../lib/sarvam.mjs";
import { guides } from "../../../lib/guides";
export const maxDuration = 20;
const cache = new Map<string, Promise<Uint8Array>>();
async function handle(req: Request) {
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
      cue === "parent" && Object.hasOwn(parentCopy, language)
        ? parentCopy[language as keyof typeof parentCopy].talk
        : cue === "start"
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
    const cached = !!task;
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
        ...(cached
          ? {
              "X-Walk-Operations": JSON.stringify([
                { service: "Bulbul", ms: 0, cached: true },
              ]),
            }
          : {}),
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (e) {
    return failure(e);
  }
}

export function POST(req: Request): Promise<Response> {
  return measure(() => handle(req), "");
}
