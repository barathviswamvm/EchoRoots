// Parse one complete English cardinal. Reject extra tokens, ranges and
// repeated scales instead of guessing which part of a sentence is the goal.
const small =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const tens = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

function belowHundred(words) {
  if (words.length === 1 && small.includes(words[0]))
    return small.indexOf(words[0]);
  const decade = tens.indexOf(words[0]);
  if (decade < 2) return null;
  if (words.length === 1) return decade * 10;
  const unit = small.indexOf(words[1]);
  return words.length === 2 && unit > 0 && unit < 10
    ? decade * 10 + unit
    : null;
}
function belowThousand(words) {
  if (words[1] !== "hundred") return belowHundred(words);
  const digit = words[0] === "a" ? 1 : small.indexOf(words[0]);
  if (digit < 1 || digit > 9) return null;
  if (words.length === 2) return digit * 100;
  const rest = belowHundred(words.slice(words[2] === "and" ? 3 : 2));
  return rest > 0 ? digit * 100 + rest : null;
}
export function spokenCardinal(text) {
  if (typeof text !== "string" || text.length > 160) return null;
  const words = text
    .toLowerCase()
    .trim()
    .replace(/([a-z])-([a-z])/g, "$1 $2")
    .split(/\s+/);
  const k = words.indexOf("thousand");
  if (k === -1) return belowThousand(words);
  const thousands =
    k === 1 && words[0] === "a" ? 1 : belowHundred(words.slice(0, k));
  if (!thousands) return null;
  if (k + 1 === words.length) return thousands * 1000;
  const rest = belowThousand(words.slice(k + (words[k + 1] === "and" ? 2 : 1)));
  return rest > 0 ? thousands * 1000 + rest : null;
}
