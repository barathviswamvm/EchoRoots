// Server-only index. Never cache a family's questions, audio or transcripts.
// Entire ordered word lists and locale must match our bundled fictional scripts.
import first from "./family-stories.json" with { type: "json" };
import extras from "./family-extras.json" with { type: "json" };

function key(locale, words) {
  return JSON.stringify([locale, words]);
}

// Where the story summary joins clauses or adds context, keep only what the
// individual timed sentence says. Captions are for retrieval and display.
const perSentence = {
  "home-ta-3": [
    "We both walked to the market.",
    "We stood outside the shop and ate crisp dosa.",
  ],
  "home-mr": [
    "I made a paper boat.",
    "I floated it on the water in the courtyard.",
  ],
  "home-kn-3": [
    "I put a clay lamp on the doorstep.",
    "I protected the light with both hands.",
  ],
  "home-ml-3": [
    "We stood outside a small tea shop.",
    "We shared a hot banana fritter.",
  ],
  "home-hi-3": [
    "We could hear the kulfi seller’s bell at the corner of the lane.",
    "The two of us shared a saffron kulfi.",
  ],
};
const index = new Map();
for (const story of [...Object.values(first), ...Object.values(extras)]) {
  const captions =
    perSentence[story.id] ?? story.translated.split(/(?<=\.)\s+/u);
  if (captions.length !== 2) continue;
  const words = story.words.map((w) => w.text);
  const lines = [
    [0, story.firstEnd, story.q1],
    [story.firstEnd + 1, words.length - 1, story.q2],
  ].map(([first, last, prompt], i) => ({
    first,
    last,
    prompt,
    caption: story.code === "en" ? "" : captions[i],
    before: i === 1 ? words.slice(0, story.firstEnd + 1).join(" ") : undefined,
  }));
  index.set(key(story.code + "-IN", words), lines);
}

export function indexedTranscript(locale, words) {
  return index.get(key(locale, words));
}

// Normalise a question's surface punctuation only. Adding a single word,
// negation, number or second question routes it to open-ended search.
function questionKey(text) {
  return text
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[.?!।]+$/u, "")
    .replace(/\s+/gu, " ")
    .trim();
}
export function indexedCandidate(lines, spoken) {
  const asked = questionKey(spoken);
  const candidates = lines.filter(
    (l) => l.prompt && questionKey(l.prompt) === asked,
  );
  return candidates.length === 1 ? candidates[0] : null;
}
