// The panorama is an interpretation. The voice track always comes from the source.
export const markers = Object.freeze([0, 100, 250, 400, 500]);
export const motifs = {
  temple: ["Temple street", "Imagine the first bells of the morning."],
  river: ["By the river", "Watch the sunlight break into little pieces."],
  jasmine: ["The jasmine path", "Which scent takes you back home?"],
  banyan: [
    "Under the banyan",
    "Imagine two small hands measuring a great tree.",
  ],
  rain: ["Monsoon clouds", "Listen for the first drops on a tiled roof."],
  tea: ["A cup of tea", "Who would you share a warm cup with?"],
  village: [
    "The village lane",
    "Imagine a familiar face just around the bend.",
  ],
  hills: ["Beyond the hills", "What would you see from the top?"],
  garland: ["A string of flowers", "Who taught you to make something by hand?"],
};
const words = {
  temple: /temple|bell|shrine|mandir|கோவி|கோயி|मंदिर/iu,
  river: /river|boat|stream|lake|pond|sea\b|ocean|beach|water|ஆறு|ஆற்ற|ஆத்தங்|नदी/iu,
  jasmine: /flower|jasmine|blossom|bloom|மல்லி|பூவ|चमेली|फूल/iu,
  banyan: /banyan|tree|forest|shade|ஆலமர|மரத்த|पेड़|बरगद/iu,
  rain: /\brain|monsoon|drizzle|storm|மழ|बारिश/iu,
  tea: /\btea\b|coffee|chai|cup|bakery|lunchbox|தேநீர்|டீ|காபி|चाय/iu,
  village: /village|cycle|playground|field|wicket|town|home|street|lane|road|shop|வீட்ட|ஊர|घर|गाँव/iu,
  hills: /hill|kite|terrace|mountain|climb|peak|மலை|पहाड़/iu,
  garland: /garland|weave|birthday|மாலை|माला/iu,
};
export function textForJourney(m) {
  return (
    (m.locale === "en-IN" ? m.transcript : m.translated) ||
    m.transcript ||
    m.title ||
    ""
  )
    .trim()
    .slice(0, 1200);
}
export function illustratedRoute(m) {
  const text = textForJourney(m);
  const found = Object.entries(words)
    .map(([motif, rx]) => ({ motif, index: text.search(rx) }))
    .filter((x) => x.index >= 0)
    .sort((a, b) => a.index - b.index)
    .map((x) => x.motif);
  // Every route has three scenes, even for a sparse or unrecognised transcript.
  const extras = [
    "temple",
    "village",
    "hills",
    "banyan",
    "river",
  ].filter((k) => !found.includes(k));
  if (!found.length) {
    const seed =
      Array.from(text).reduce((n, k) => (n * 31 + k.charCodeAt(0)) >>> 0, 0) %
      extras.length;
    extras.push(...extras.splice(0, seed));
  }
  const keys = [
    ...extras.slice(0, Math.max(0, 3 - found.length)),
    ...found,
  ].slice(0, 3);
  return keys.map((motif) => ({
    motif,
    title: motifs[motif][0],
    cue: motifs[motif][1],
  }));
}
export function journeyProgress(n) {
  const steps = Number.isFinite(n)
    ? Math.max(0, Math.min(500, Math.floor(n)))
    : 0;
  const index = markers.findLastIndex((k) => k <= steps);
  return {
    steps,
    index,
    remaining: (markers[index + 1] || 500) - steps,
    complete: steps === 500,
  };
}
export function isDemoStory(m) {
  return /^(?:amma[0-2]|home-(?:hi|ta|te|kn|ml|mr|gu|pa|or|bn|en)(?:-[23])?)$/.test(m?.id);
}
export function journeyChoices(stories, preview) {
  return stories.filter((m) => isDemoStory(m) || (!preview && m.clip?.size));
}
export function checkStoryboard(data) {
  return (
    Array.isArray(data) &&
    data.length === 3 &&
    new Set(data.map((x) => x?.motif)).size === 3 &&
    data.every(
      (x) =>
        x &&
        typeof x.motif === "string" &&
        Object.hasOwn(motifs, x.motif) &&
        typeof x.cue === "string" &&
        x.cue.trim().length > 0 &&
        x.cue.length <= 112 &&
        !/[<>\n\r]|https?:/i.test(x.cue),
    )
  );
}

// AI proposes the order and questions. Never present model-made narration
// as a recollection. The source recording is the only voice in the walk.
export function curateScenes(scenes, text) {
  if (!Array.isArray(scenes) || scenes.length !== 3) return null;
  const used = new Set();
  const alternatives = [
    ...illustratedRoute({ translated: text }).map((x) => x.motif),
    ...Object.keys(motifs),
  ];
  const result = scenes.map((x) => {
    const original = x?.motif;
    if (!Object.hasOwn(motifs, original) || typeof original !== "string")
      return null;
    const motif = used.has(original)
      ? alternatives.find((m) => !used.has(m))
      : original;
    used.add(motif);
    const q = typeof x.cue === "string" ? x.cue.trim() : "";
    const safe =
      original === motif &&
      /^(what|which|how|where|when|who|can you|do you|would you)\b[^.!?<>\r\n]{5,86}\?$/iu.test(
        q,
      ) &&
      !/\b(I|we|my|our|me|us|https?)\b/i.test(q);
    return { motif, cue: safe ? q : motifs[motif][1] };
  });
  return checkStoryboard(result) ? result : null;
}
