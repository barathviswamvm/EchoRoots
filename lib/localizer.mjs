// Only call on interface strings. Recordings, transcripts, user text and Cowork
// exports are rendered separately and must retain their original wording.
export function localizer(labels) {
  return function copy(value) {
    if (typeof value !== "string") return value;
    const key = value.trim().replace(/\s+/g, " ");
    if (!Object.hasOwn(labels, key)) return value;
    return (
      value.slice(0, value.length - value.trimStart().length) +
      labels[key] +
      value.slice(value.trimEnd().length)
    );
  };
}
