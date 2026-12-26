import { inspectSample } from "../../lib/letter-proof.mjs";
import sample from "../../lib/sample-week.json";
import response from "../../lib/sample-letter.json";

// This is the same intentionally public fixture and importer that power
// "View Cowork run". No browser storage, user input or account is involved.
export const example = inspectSample(sample, response);
