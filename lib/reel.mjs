import { isDemoStory } from "./journey.mjs";
import { interval } from "./walk.mjs";

// The sample week belongs only to the film. Nothing feeds back into the step log.
export const sampleDays = [500, 700, 0, 600, 0, 900, 700];
export const intro = 3.2;
export const ending = 5.2;
export function reelWeek(steps, partner) {
  const clean = (a) =>
    Array.from({ length: 7 }, (_, i) =>
      Number.isSafeInteger(a?.[i]) && a[i] >= 0 ? a[i] : 0,
    );
  const mine = clean(steps),
    theirs = clean(partner);
  const sum = (days) => days.reduce((a, b) => a + b, 0);
  const flowers = mine.map(
    (x, i) => x >= interval && (!partner || theirs[i] >= interval),
  );
  return {
    mine: sum(mine),
    theirs: sum(theirs),
    paired: !!partner,
    total: sum(mine) + sum(theirs),
    flowers,
  };
}

// Only recording and approved caption text cross into the encoder. No diary, dub or names.
export function voiceTrack(memory, translated) {
  if (!memory?.clip?.size || isDemoStory(memory))
    throw Error("Select a saved voice note first.");
  const caption = (translated ? memory.translated : memory.transcript)?.trim();
  if (!caption) throw Error("Choose a recording with a caption.");
  return { clip: memory.clip, caption };
}

export function chapters(durations) {
  if (
    !durations.length ||
    durations.length > 2 ||
    durations.some((d) => !Number.isFinite(d) || d <= 0 || d > 25.1)
  )
    throw Error("Choose one or two clips of up to 25 seconds.");
  let cursor = intro;
  const scenes = durations.map((duration) => {
    const start = cursor;
    cursor += duration;
    return { start, duration };
  });
  return { scenes, outro: cursor, total: cursor + ending };
}

export function formatFor(supports) {
  return [
    "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
    "video/webm;codecs=vp8,opus",
    "video/mp4",
    "video/webm",
  ].find(supports);
}

const green = "#103e36",
  cream = "#fff5d9",
  orange = "#ffb471",
  rust = "#a43a19";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;
const count = (n) => Math.round(n).toLocaleString("en-IN");

function flower(g, x, y, r, turn, lit) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.ellipse(0, -r * 0.53, r * 0.303, r * 0.51, 0, 0, 2 * Math.PI);
    g.fillStyle = lit ? cream : "#537065";
    g.fill();
  }
  g.beginPath();
  g.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  g.fillStyle = lit ? "#ffab49" : "#224b40";
  g.fill();
  g.restore();
}

export function wrap(text, width, measure) {
  const result = [];
  let line = "";
  const split =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
      : null;
  for (let word of text.trim().split(/\s+/)) {
    const added = line ? line + " " + word : word;
    if (measure(added) <= width) {
      line = added;
      continue;
    }
    if (line) result.push(line);
    line = "";
    if (measure(word) <= width) {
      line = word;
      continue;
    }
    const units = split
      ? Array.from(split.segment(word), (part) => part.segment)
      : Array.from(word);
    for (const letter of units) {
      if (line && measure(line + letter) > width) {
        result.push(line);
        line = "";
      }
      line += letter;
    }
  }
  if (line) result.push(line);
  return result;
}

// Normalize quiet notes gently and leave raw recordings untouched.
export function playbackGain(buffer) {
  let peak = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const pcm = buffer.getChannelData(channel);
    for (let n = 0; n < pcm.length; n++)
      peak = Math.max(peak, Math.abs(pcm[n]));
  }
  return peak ? Math.min(3, 0.84 / peak) : 1;
}
export function amplitude(buffer) {
  const pcm = buffer.getChannelData(0),
    amplitudes = [];
  for (let i = 0; i < 80; i++) {
    let peak = 0;
    for (
      let j = Math.floor((i * pcm.length) / 80);
      j < Math.floor(((i + 1) * pcm.length) / 80);
      j += 3
    )
      peak = Math.max(peak, Math.abs(pcm[j]));
    amplitudes.push(Math.sqrt(peak));
  }
  return amplitudes;
}

const textFace = '"DM Sans","Noto Sans Tamil",sans-serif',
  serif = "Fraunces,Georgia,serif";

// Render at fixed export dimensions, regardless of the size of the phone's preview.
export function renderer(
  canvas,
  art,
  week,
  tracks,
  plan,
  question,
  sample,
  weekEnd,
) {
  const g = canvas.getContext("2d", { alpha: false });
  if (!g) throw Error("This browser cannot draw a video.");
  const rect = (x, y, w, h, r, color) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = color;
    g.fill();
  };
  const txt = (
    s,
    y,
    size,
    color = cream,
    face = textFace,
    bold = false,
    x = 360,
    w = 620,
  ) => {
    g.font = (bold ? "700 " : "500 ") + size + "px " + face;
    g.textAlign = "center";
    g.fillStyle = color;
    g.fillText(s, x, y, w);
  };
  const wrapWith = (s, size, face) => {
    g.font = "500 " + size + "px " + face;
    return wrap(s, 605, (v) => g.measureText(v).width);
  };
  const letterFace = 'Caveat,"Noto Sans Tamil",serif';
  const quote = wrapWith(question, 46, letterFace);
  const texts = tracks.map((track) => {
    const chunks = track.split || [track.caption];
    return chunks.map((s) => {
      const lines = wrapWith(s, 39, textFace);
      return Array.from({ length: Math.ceil(lines.length / 4) }, (_, i) =>
        lines.slice(i * 4, i * 4 + 4),
      );
    });
  });
  const fade = g.createLinearGradient(0, 398, 0, 721);
  fade.addColorStop(0, "#103e3600");
  fade.addColorStop(1, green);
  const seal = sample
    ? "FICTIONAL WEEK    /    AI VOICE"
    : "FAMILY MEMORY    /    ORIGINAL VOICE";
  const label = weekEnd
    ? new Date(weekEnd + "T12:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "This week";
  return (t) => {
    const lead = t < intro,
      last = t >= plan.outro;
    const i = plan.scenes.findLastIndex((s) => s.start <= t);
    const scene = plan.scenes[i];
    const fraction = scene ? clamp((t - scene.start) / scene.duration) : 0;
    // Four seasonal plates are drawn from the same vector scenes seen in the app.
    const phase = clamp((t - intro) / (plan.outro - intro));
    const paint = (pic, blend, x, progress) => {
      const height = 724 + 42 * progress,
        width = (height * pic.width) / pic.height;
      g.save();
      g.globalAlpha = clamp(blend);
      g.drawImage(pic, -(width - 720) * clamp(x), 721 - height, width, height);
      g.restore();
    };
    rect(0, 0, 720, 1280, 0, green);
    if (lead) {
      paint(art[2], 1, 0.58, t / intro);
      paint(art[3], ease((t - 0.55) / 1.95), 0.58, t / intro);
    } else if (last) {
      paint(art[3], 1, 0.58, 1 - ease((t - plan.outro) / ending));
    } else {
      const position = phase * 3,
        at = Math.min(2, Math.floor(position));
      paint(art[at === 0 ? 3 : 3 + at], 1, 0.5, 1);
      paint(
        art[4 + at],
        ease((position - at) * 6),
        0.35 + (position - at) * 0.15,
        position - at,
      );
    }
    for (let j = 0; j < 17; j++) {
      const x = 32 + ((j * 149 + t * 8) % 670),
        y = (j * 97 + t * (12 + (j % 5))) % 580;
      g.save();
      g.globalAlpha = 0.4 + 0.23 * Math.sin(t * 2 + j);
      flower(g, x, y, 3 + (j % 6), 0.4 * t + j, true);
      g.restore();
    }
    rect(0, 396, 720, 326, 0, fade);
    if (lead || last) {
      rect(127, 58, 466, 55, 28, green);
      txt(seal, 94, 20, cream, textFace, true, 360, 414);
    }
    if (lead) {
      const n = ease((t - 0.12) / 1.65);
      txt("Our week on foot", 671, 68, cream, serif);
      txt(count(week.total * n) + " steps", 799, 94, orange, serif);
      txt(
        (week.paired ? "Together    ·    " : "") + "Week ending " + label,
        860,
        30,
      );
      for (let j = 0; j < 7; j++)
        flower(
          g,
          108 + j * 84,
          965,
          31 * ease((t - 0.22 - j * 0.2) / 0.48),
          0.3 * t + j,
          week.flowers[j],
        );
      const earned = week.flowers.filter(Boolean).length;
      txt(
        (week.paired ? "Both walked " : "Walked ") +
          "500+ steps on " +
          earned +
          " of 7 days",
        1063,
        31,
      );
    } else if (!last) {
      const track = tracks[i],
        lines = texts[i];
      const chunk = track.cue && t - scene.start >= track.cue ? 1 : 0;
      const cards = lines[chunk];
      const offset = chunk ? track.cue : 0;
      const span = chunk
        ? scene.duration - offset
        : track.cue || scene.duration;
      const progress = clamp((t - scene.start - offset) / span);
      const page =
        cards[
          Math.min(cards.length - 1, Math.floor(progress * cards.length))
        ] || [];
      txt(
        tracks.length > 1
          ? "VOICE NOTE    /    0" + (i + 1)
          : sample
            ? "AMMA    /    FICTIONAL AI VOICE"
            : "FROM OUR WALK",
        673,
        24,
        orange,
        textFace,
        true,
      );
      for (let k = 0; k < 80; k++) {
        const height = 6 + track.peaks[k] * 68;
        rect(
          82 + 7 * k,
          762 - height * 0.5,
          4,
          height,
          2,
          k < 80 * fraction ? orange : "#739385",
        );
      }
      page.forEach((line, n) =>
        txt(line, 967 + (n - (page.length - 1) / 2) * 60, 39),
      );
    } else {
      const f = ease((t - plan.outro) / 0.5);
      g.save();
      g.translate(0, (1 - f) * 32);
      rect(31, 573, 658, 535, 24, cream);
      for (let j = 0; j < 6; j++) rect(63, 772 + j * 55, 594, 1, 0, "#ead8bb");
      rect(331, 610, 58, 4, 2, rust);
      flower(g, 621, 640, 34, t * 0.28, true);
      txt("On our next walk", 693, 53, green, serif);
      const spacing = Math.min(52, 314 / Math.max(1, quote.length));
      quote.forEach((line, n) =>
        txt(
          line,
          890 + (n - (quote.length - 1) / 2) * spacing,
          Math.min(46, spacing * 0.89),
          green,
          letterFace,
        ),
      );
      g.restore();
    }
    flower(g, 230, 1177, 20, t * 0.4, true);
    txt("Walk with Amma", 1189, 32, cream, serif, false, 391, 263);
    rect(71, 1226, 578, 5, 3, "#507267");
    rect(71, 1226, 578 * clamp(t / plan.total), 5, 3, orange);
  };
}
