import { spokenCardinal } from "./spoken-cardinal.mjs";
import { mixedGoal } from "./mixed-walk.mjs";
import copy from "./voice-goal-copy.json" with { type: "json" };
import { validGoal } from "./fitness.mjs";

export function goalSpeech(language, goal) {
  if (
    typeof language !== "string" ||
    !Object.hasOwn(copy, language) ||
    !validGoal(goal)
  )
    return null;
  return copy[language].voice
    .replace("{goal}", String(goal))
    .replace("{half}", String(Math.ceil(goal / 2)));
}

const zeroes = [..."०০੦૦୦௦౦೦൦"].map((d) => d.charCodeAt(0));
// Preserve the spoken phrase for review. Use Latin digits only for candidate matching.
export function canonicalCommand(text) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\p{Nd}/gu, (d) => {
      const code = d.charCodeAt(0);
      const zero = zeroes.find((n) => code >= n && code < n + 10);
      return zero ? String(code - zero) : d;
    })
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/[.।!?]+$/u, "")
    .trim();
}

// Simple count + unit utterances stay deterministic even when the language
// model is down. Longer sentences with number words are interpreted separately.
const units = {
  en: ["steps", "step"],
  ta: ["அடி", "அடிகள்"],
  hi: ["कदम", "क़दम"],
  te: ["అడుగులు"],
  kn: ["ಹೆಜ್ಜೆ", "ಹೆಜ್ಜೆಗಳು"],
  ml: ["ചുവട്", "ചുവടുകൾ"],
  bn: ["পা", "কদম"],
  mr: ["पावले", "पावलं"],
  gu: ["પગલાં", "ડગલાં"],
  pa: ["ਕਦਮ"],
  or: ["ପାଦ"],
};
const thousand = {
  en: ["a thousand", "one thousand"],
  ta: ["ஆயிரம்", "ஒரு ஆயிரம்", "ஓராயிரம்"],
  hi: ["एक हजार", "एक हज़ार"],
  te: ["వెయ్యి"],
  kn: ["ಸಾವಿರ"],
  ml: ["ആയിരം"],
  bn: ["এক হাজার"],
  mr: ["एक हजार"],
  gu: ["એક હજાર"],
  pa: ["ਇੱਕ ਹਜ਼ਾਰ", "ਇਕ ਹਜ਼ਾਰ"],
  or: ["ଏକ ହଜାର"],
};

// A local result is either an exact candidate, an invalid command (null),
// or a spoken number that still needs interpretation (undefined).
export function directGoal(language, text) {
  if (
    typeof language !== "string" ||
    !Object.hasOwn(copy, language) ||
    typeof text !== "string" ||
    text.length > 240
  )
    return null;
  const t = canonicalCommand(text);
  if (!t) return null;
  if (t === canonicalCommand(copy[language].phrase)) return 1000;
  const unit = units[language].find((word) => t.endsWith(" " + word));
  const quantity = unit ? t.slice(0, -unit.length).trim() : t;
  if (thousand[language].some((v) => canonicalCommand(v) === quantity))
    return 1000;
  if (
    /[−+-]\s*\d|\d[.\/:]\d|\d\s*(?:km|mi|minutes?|hours?|mins?|miles?|kilomet(?:er|re)s?)\b/iu.test(
      t,
    )
  )
    return null;
  const clean = t.replace(/(?<![\d,])(\d{1,2}),(\d{3})(?![\d,])/gu, "$1$2");
  const nums = clean.match(/\d+/g) || [];
  if (nums.length > 1 || /\d,\d/u.test(clean)) return null;
  if (language === "en") {
    const goalPhrase = clean.match(
      /^(?:(?:set (?:my )?goal to|my goal is|i want to walk|i will walk|let's (?:do|walk)) )?([a-z0-9-]+(?: [a-z0-9-]+)*) steps?(?: today)?$/u,
    );
    if (goalPhrase) {
      const raw = goalPhrase[1];
      const count = /^\d+$/.test(raw) ? Number(raw) : spokenCardinal(raw);
      if (count !== null) return validGoal(count) ? count : null;
    }
  }
  const mixed = mixedGoal(clean);
  if (validGoal(mixed)) return mixed;
  if (nums.length === 1) {
    const n = Number(nums[0]);
    if (!validGoal(n)) return null;
    if (unit && clean === nums[0] + " " + unit) return n;
    if (language === "hi" && /^(?:आज )?मेरा लक्ष्य \d+\s*कदम है$/u.test(clean))
      return n;
    if (
      /^(?:[0-9]+|(?:i (?:want to|will) walk |(?:set )?(?:my )?(?:goal (?:to )?)?)?\d+\s*steps?(?: today)?|(?:आज )?मैं \d+\s*कदम चलना चाह(?:ती|ता) हूँ|(?:आज )?(?:मुझे )?\d+\s*कदम(?: चलना है)?|(?:இன்று )?\d+\s*அடிகள்(?: நடக்க வேண்டும்)?)$/u.test(
        clean,
      )
    )
      return n;
  }
  if (!/\p{L}/u.test(clean)) return null;
  return undefined;
}
