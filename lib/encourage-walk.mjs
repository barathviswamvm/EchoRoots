import { eligible } from "./evidence.mjs";
import { isDemoStory } from "./journey.mjs";
import { restWords } from "./encourage-copy.mjs";

function phrase(text) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/['’]/gu, "")
    .replace(/[.!?।॥…]+$/u, "")
    .trim()
    .replace(/\s+/gu, " ");
}

// Input is the workout's already unlocked archive. Match a complete short
// message, never an isolated word, a translation, or part of a negation.
export function earnedCheer(unlocked, lang, preview) {
  if (preview) return null;
  const allowed = restWords(lang).match.split("|").map(phrase);
  return (
    unlocked.find(
      (note) =>
        note.locale === lang + "-IN" &&
        !isDemoStory(note) &&
        eligible(note) &&
        note.clip.size <= 44 + 32000 * 12 &&
        allowed.includes(phrase(note.transcript.trim())),
    ) ?? null
  );
}

// Integrate each cadence only for the seconds when it actually applied.
// An easy finish must never retroactively subtract already earned steps.
/** @param {number} total @param {number} elapsed @param {number|null} easySince */
export function simulatedPace(total, elapsed, easySince = null) {
  const warm = total / 5;
  const brisk = Math.max(0, Math.min(elapsed, 4 * warm) - warm);
  const fast =
    easySince === null ? brisk : Math.max(0, Math.min(brisk, easySince - warm));
  const cool = Math.max(0, elapsed - 4 * warm);
  return {
    steps: Math.floor(
      (Math.min(warm, elapsed) * 80 + fast * 96 + (brisk - fast + cool) * 72) /
        60,
    ),
    cadence:
      elapsed < warm
        ? 80
        : elapsed >= 4 * warm || (easySince !== null && elapsed >= easySince)
          ? 72
          : 96,
  };
}
