import { useCopy } from "./ui";
import { ChevronDown, Waypoints } from "lucide-react";
import "./proof.css";

export type ProofItem = { service: string; ms: number; cached?: boolean };

const roles = new Map([
  ["Sarvam Cowork","Two fictional stories become a walking cue and a question."],
  ["Saaras", "Transcribes speech and locates the words in the recording."],
  ["Mayura", "Translates the words for a listener in another language."],
  ["Sarvam 105B", "Interprets stories and questions using context."],
  ["Sarvam Prism", "Checks whether a passage answers the question."],
  ["Dictate", "Turns a spoken reflection into an editable diary note."],
  ["Bulbul", "Reads the walking guide and its prompts aloud."],
  ["Document AI", "Finds the words on a photographed page."],
  ["Token Factory", "Uses Gemma 4 to turn a memory into a walking challenge."],
  [
    "Voice Agents",
    "Sets up a live rehearsal with Mira. Time covers setup only.",
  ],
  ["Content Studio", "Creates a separate listening track in another language."],
  [
    "Cowork",
    "Turns a week of selected memories into a letter in Cowork. The reply comes back by hand.",
  ],
]);

function timing({ service, ms, cached }: ProofItem) {
  if (cached) return "Cached";
  if (service === "Cowork" && ms === 0) return "Manual";
  if (ms < 1) return "<1 ms";
  return ms >= 1000 ? (ms / 1000).toFixed(2) + " s" : Math.round(ms) + " ms";
}

export default function Proof({ items }: { items: ProofItem[] }) {
  const ui = useCopy();

  const visible = items.filter(
    (item) =>
      item &&
      roles.has(item.service) &&
      Number.isFinite(item.ms) &&
      item.ms >= 0,
  );
  if (!visible.length) return null;
  return (
    <details className="serviceProof">
      <summary>
        <Waypoints size={17} aria-hidden="true" />
        {ui("How this worked")}
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <ol>
        {visible.map((item, i) => (
          <li key={item.service + "-" + i}>
            <b>{item.service}</b>
            <span>{timing(item)}</span>
            <div>{ui(roles.get(item.service) || "")}</div>
          </li>
        ))}
      </ol>
      {visible.some((item) => item.ms > 0 && !item.cached) && (
        <div className="proofTiming">
          {ui("Measured per operation. Some run at the same time.")}
        </div>
      )}
    </details>
  );
}

export function operations(response: Response): ProofItem[] {
  try {
    const items = JSON.parse(response.headers.get("X-Walk-Operations") || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}
