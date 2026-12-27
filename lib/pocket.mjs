import { parseSteps } from "./step-file.mjs";

// Treat fragments as user-provided totals. A valid link still requires a
// separate review action before it can affect daily or shared progress.
export function pocketFile(hash, today) {
  const match = /^#pocket=(\d{4}-\d{2}-\d{2})\.([1-9]\d{0,5})$/.exec(hash);
  if (!match || match[0] !== hash) throw Error("Choose a valid step file.");
  const raw = JSON.stringify({
    format: "amma-steps-1",
    date: match[1],
    steps: Number(match[2]),
  });
  parseSteps(raw, today);
  return raw;
}
