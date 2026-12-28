import { outdoor } from "./outdoor-copy.mjs";

// Full-utterance matching prevents a story about slowing down or a negated
// request from changing the pace. Recognize the spoken examples in any edition.
function normalize(value) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[.,?!।\u200c\u200d]/gu, " ")
    .trim()
    .replace(/\s+/gu, " ")
    .replace(
      /(?:^| )(?:let us do|लेट अस डू|लेट्स डू|लेट्स डु|லெட் அஸ் டூ|லெட்ஸ் டூ)(?= )/gu,
      " lets do",
    )
    .trim()
    .replace(
      /^(?:hey )?(?:amma|mom|maa|ma|माँ|मां|अम्मा|அம்மா|आई|అమ్మా|ಅಮ್ಮಾ|അമ്മേ|মা|મા|ਮਾਂ|ମା) /u,
      "",
    );
}
const fatigue = new Set(
  [
    ...Object.values(outdoor).map((row) => row.example.split(/let’s/i)[0]),
    "i am tired today",
    "i am tired",
    "im tired",
    "இன்னைக்கு கொஞ்சம் டயர்ட்டா இருக்கேன்",
    "இன்னிக்கு கொஞ்சம் டயர்ட்டா இருக்கேன்",
    "இன்னைக்கு கொஞ்சம் டயர்ட்டா இருக்கிறேன்",
    "இன்னைக்கு கொஞ்சம் tiredா இருக்கேன்",
    "आज थोड़ा टायर्ड हूं",
    "आज थोड़ी टायर्ड हूँ",
    "आज थोड़ी टायर्ड हूं",
    "आज थोड़ा टायर्ड हूँ",
    "inniku konjam tired ah irukken",
    "innaiku konjam tired ah iruken",
    "inniku konjam tired ah iruken",
    "inniku tired ah irukken",
    "konjam tired ah irukku",
    "இன்னிக்கு கொஞ்சம் டயர்டா இருக்கேன்",
    "இன்னைக்கு கொஞ்சம் tired ஆ இருக்கேன்",
    "இன்னிக்கு கொஞ்சம் tiredா இருக்கேன்",
    "இன்னிக்கு கொஞ்சம் டயர்டு ஆ இருக்கேன்",
    "இன்னைக்கு கொஞ்சம் டயர்டா இருக்கேன்",
    "aaj thoda tired hoon",
    "aaj thodi tired hoon",
    "aaj thoda tired hun",
    "main tired hoon",
    "आज थोड़ी tired हूँ",
    "आज थोड़ा tired हूं",
    "thoda break chahiye",
    "break venum",
    "pause pannunga",
    "pause karo",
    "ब्रेक चाहिए",
    "ब्रेक लेना है",
  ].map(normalize),
);
const actions = {
  slow: [
    "konjam slow ah",
    "konjam slow ah polam",
    "slow ah nadakkalam",
    "கொஞ்சம் slow ஆ",
    "கொஞ்சம் ஸ்லோவா",
    "thoda slow chalo",
    "थोड़ा slow चलो",
    "थोड़ा स्लो चलो",
  ],
  progress: [
    "evlo time irukku",
    "innum evlo time",
    "இன்னும் எவ்வளவு time",
    "kitna time baaki hai",
    "कितना time बाकी है",
    "कितना टाइम बाकी है",
  ],
  story: ["story podunga", "story सुनाओ", "story sunao", "கதை play பண்ணு"],
};
const shortCommands = new Map(
  Object.entries(actions).flatMap(([key, rows]) =>
    rows.map((row) => [normalize(row), key]),
  ),
);
const ask =
  /^(.*?)(?:\s+|^)(?:lets do|lets walk) (\p{Nd}+) (?:steps?|ஸ்டெப்ஸ்|स्टेप्स|स्टेप|காலடிகள்|அடிகள்|कदम)$/u;

// Normalize the digit alphabet and grouping in directGoal before calling this.
// A single count is accepted only with a known goal request and no stray words.
export function mixedGoal(clean) {
  const match = normalize(clean)
    .replace(/ (?:five hundred|ஐநூறு|ஐந்நூறு|पाँच सौ|पांच सौ) /u, " 500 ")
    .replace(/ (?:one thousand|ஆயிரம்|एक हजार|एक हज़ार) /u, " 1000 ")
    .match(ask);
  if (!match || (match[1] && !fatigue.has(match[1]))) return null;
  return Number(match[2]);
}

export function mixedIntent(text) {
  if (typeof text !== "string" || text.length > 240) return "";
  const command = normalize(text);
  if (fatigue.has(command)) return "rest";
  for (const prefix of fatigue) {
    if (
      command.startsWith(prefix + " ") &&
      /^lets (?:do|walk) /u.test(command.slice(prefix.length + 1))
    )
      return "rest";
  }
  return shortCommands.get(command) || "";
}
