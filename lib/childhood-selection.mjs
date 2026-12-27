// Give the model a finite choice for each part of the recording. Disjoint
// sections keep the three choices chronological even when excerpts repeat.
import { motifs } from "./journey.mjs";
import { validStops } from "./childhood.mjs";

function groups(length) {
  if (!Number.isSafeInteger(length) || length < 1 || length > 24) return [];
  const count = Math.min(3, length);
  return Array.from({ length: count }, (_, i) => {
    const start = Math.round((i * length) / count);
    const end = Math.round(((i + 1) * length) / count);
    return {
      slot: ["first", "second", "third"][i],
      ids: Array.from({ length: end - start }, (_, j) => "p" + (start + j)),
    };
  });
}

export function selectionPlan(lines) {
  const slots = groups(lines.length);
  if (!slots.length) throw new RangeError("Choose 1 to 24 excerpts.");
  const properties = {};
  const sections = {};
  for (const { slot, ids } of slots) {
    properties[slot] = { type: "string", enum: ids };
    properties[slot + "Art"] = { type: "string", enum: Object.keys(motifs) };
    sections[slot] = ids.map((id) => ({ id, text: lines[Number(id.slice(1))] }));
  }
  return {
    schema: {
      type: "object",
      properties,
      required: Object.keys(properties),
      additionalProperties: false,
    },
    sections,
  };
}

export function readSelection(data, n) {
  const slots = groups(n);
  if (!slots.length || !data || typeof data !== "object") return null;
  const choices = [];
  for (const { slot, ids } of slots) {
    const id = data[slot];
    if (!ids.includes(id)) return null;
    choices.push({ index: Number(id.slice(1)), motif: data[slot + "Art"] });
  }
  return validStops(choices, n);
}
