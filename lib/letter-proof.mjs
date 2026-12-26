import { brief, packet, readLetter } from "./sunday.mjs";

// Reuse the production exporter and importer. The only inputs at the call site
// are the two public sample files, never a draft, recording or saved letter.
export function inspectSample(sample, response) {
  const input = packet(sample);
  const request = brief(input);
  const letter = readLetter(JSON.stringify(response), input);
  const { steps, flowers, language, ...reply } = letter;
  return {
    format: "amma-cowork-example-1",
    kind: "Fictional week with a saved Sarvam Cowork reply",
    skill: "amma-sunday-letter",
    skillSource:
      "https://github.com/barathviswamvm/EchoRoots/blob/walk-with-amma/cowork/amma-sunday-letter/SKILL.md",
    skillDownload: "https://walk-with-amma.vercel.app/amma-sunday-letter.zip",
    input,
    request,
    reply,
    localTotals: { steps, flowers, language },
    challenge: {
      newSteps: 500,
      whileWalking: letter.notice,
      reflection: letter.question,
    },
    reproduce: [
      "Unzip the skill and upload SKILL.md in https://indus.sarvam.ai/indus/skills.",
      "Paste the request field into a new Cowork chat. Enable the skill if prompted. Wording may vary.",
      "At https://walk-with-amma.vercel.app/#sunday choose Try the sample in Cowork, paste the returned JSON and preview the letter.",
      "To check the saved reply instead, paste just the reply object. The app checks the week and shape, then supplies the original totals.",
    ],
  };
}
