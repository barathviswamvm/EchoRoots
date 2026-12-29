"use client";
import { useEffect, useRef, useState } from "react";
import { Clapperboard, Download, Heart } from "lucide-react";
import { createMovie } from "../lib/create-movie";
import { storyFor } from "../lib/family-stories";
import { formatFor } from "../lib/reel.mjs";
import { isDemoStory } from "../lib/journey.mjs";
import { weekStory, excerpt } from "../lib/week-story.mjs";
import type { Memory } from "../lib/archive";
import type { weekReport } from "../lib/family-week.mjs";
import type { Days } from "./use-walk";
import words from "../lib/week-film.json";
import week from "../lib/family-week-copy.json";
import report from "../lib/family-report-copy.json";
import { useLanguage } from "./ui";
import s from "./week-film.module.css";

type Code = keyof typeof words;
export const filmCopy = (lang: string) => words[lang as Code] ?? words.en;
type Week = ReturnType<typeof weekReport>;
type Word = Memory["words"][number];
export function Chapter({ index, onGo }: { index: number; onGo?: () => void }) {
  const { language, copy } = useLanguage();
  return (
    <div className={s.chapter} data-week-chapter="">
      <strong>
        <Heart size={17} aria-hidden /> {index + 1} / 7
      </strong>
      <span>{filmCopy(language)[index + 2]}</span>
      {onGo && (
        <button onClick={onGo}>
          {copy(index === 6 ? "Weekly report" : "Walk with someone")} →
        </button>
      )}
    </div>
  );
}

function frame(
  canvas: HTMLCanvasElement,
  lang: Code,
  view: Week,
  stats: ReturnType<typeof weekStory>,
  captions: Word[],
  title: string,
  steps: string,
  voice: string,
) {
  const c = canvas.getContext("2d")!;
  const labels = week[lang],
    r = report[lang],
    t = filmCopy(lang);
  const fmt = (n: number) => n.toLocaleString(lang + "-IN");
  const date = (i: number) =>
    new Date(view.rows[i].date + "T12:00:00").toLocaleDateString(lang + "-IN", {
      month: "short",
      day: "numeric",
    });
  const green = "#103e37",
    cream = "#fff7df",
    gold = "#ffc581",
    terra = "#993616";
  const text = (v: string, y: number, size: number, color = cream, x = 360) => {
    c.fillStyle = color;
    c.font = "600 " + size + "px sans-serif";
    c.textAlign = "center";
    c.fillText(v, x, y, 636);
  };
  function circle(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function ring(x: number, n: number, d: number, p: number) {
    c.lineWidth = 16;
    c.lineCap = "round";
    for (const [a, b] of [
      [1, "#dfd5bf"],
      [(n / Math.max(1, d)) * p, terra],
    ] as const) {
      c.strokeStyle = b;
      c.beginPath();
      c.arc(x, 875, 105, -Math.PI / 2, Math.PI * 2 * a - Math.PI / 2);
      c.stroke();
    }
    text(fmt(n) + " / " + fmt(d), 895, 46, green, x);
  }
  const cards = [
    [title, date(0) + " – " + date(6)],
    [labels.mine, fmt(stats.total) + " " + steps],
    [
      captions.length ? voice : r.longest,
      captions.length || stats.peak === null ? labels.title : date(stats.peak),
    ],
    [
      stats.after === null ? labels.title : r.after,
      stats.after === null ? labels.mine : fmt(stats.after) + " " + steps,
    ],
    [r.ask, r.again],
  ];
  return (time: number) => {
    const i = time < 4 ? 0 : time < 9 ? 1 : time < 20 ? 2 : time < 25 ? 3 : 4;
    const u = time - [0, 4, 9, 20, 25][i],
      p = 1 - Math.pow(1 - Math.min(1, u / 1.2), 3);
    const g = c.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, "#072f31");
    g.addColorStop(1, "#367667");
    c.fillStyle = g;
    c.fillRect(0, 0, 720, 1280);
    for (let j = 0; j < 26; j++)
      circle((j * 119 + 2 * time) % 720, 100 + j * 15, 2, "#ffebbb55");
    circle(
      130 + time * 15,
      520 - 76 * Math.sin((time * Math.PI) / 30),
      82,
      gold,
    );
    ["#65907d", "#acc499", cream].forEach((col, j) => {
      c.fillStyle = col;
      c.beginPath();
      const y = 530 + 65 * j;
      c.moveTo(-5, y);
      c.bezierCurveTo(
        180 + time * 4,
        y - 175 + j * 128,
        495,
        y + 175 - j * 114,
        725,
        y + 35,
      );
      c.lineTo(725, 1280);
      c.lineTo(-5, 1280);
      c.fill();
    });
    text(stats.sample ? labels.sample : labels.title, 100, 31, gold);
    c.save();
    c.globalAlpha = 0.2 + 0.8 * p;
    text(cards[i][0], 245 + 12 * (1 - p), 45);
    text(cards[i][1], 345 + 12 * (1 - p), i === 4 ? 44 : 61, gold);
    if (i === 1) {
      ring(stats.shared !== null ? 210 : 360, stats.mine, stats.planned, p);
      if (stats.shared !== null) ring(510, stats.shared, stats.available, p);
      if (stats.shared !== null) text("↗ " + labels.shared, 1050, 36, green);
    } else if (i === 2 && captions.length) {
      const now = time - 9.4;
      const k = captions.findLastIndex((w) => w.start <= now);
      const slice = Math.floor(Math.max(0, k) / 6) * 6;
      [0, 3].forEach((offset, h) =>
        text(
          captions
            .slice(slice + offset, slice + offset + 3)
            .map((w) => w.text)
            .join(" "),
          850 + h * 88,
          49,
          green,
        ),
      );
    } else if (i === 4) {
      text(t[0], 924, 48, green);
    } else {
      const peak = Math.max(1, ...stats.points.map((n) => n || 0));
      stats.points.forEach((v, k) => {
        const h = Math.max(9, (((v || 0) * 175) / peak) * p),
          x = 117 + k * 81;
        c.fillStyle =
          k === stats.peak ? terra : v === null ? "#c3c5b6" : "#497665";
        c.beginPath();
        c.roundRect(x - 20, 970 - h, 40, h, 10);
        c.fill();
        text(fmt(+view.rows[k].date.slice(-2)), 1024, 29, green, x);
      });
      if (i === 2 && stats.peak !== null)
        text(fmt(stats.points[stats.peak]) + " " + steps, 761, 36, terra);
    }
    c.restore();
    text(storyFor(lang)?.brand || "Walk with Amma", 1184, 34, green);
    c.fillStyle = terra;
    c.fillRect(0, 1267, Math.min(720, time * 24), 13);
  };
}

export default function WeekFilm({
  view,
  days,
  demo,
  stories,
}: {
  view: Week;
  days: Days;
  demo: boolean;
  stories: Memory[];
}) {
  const { language, copy: ui } = useLanguage(),
    lang = language as Code,
    t = filmCopy(language);
  const sample = demo ? storyFor(lang) : null;
  const choices = demo
    ? []
    : stories.filter(
        (m) => !isDemoStory(m) && m.clip?.size && excerpt(m).length,
      );
  const [selected, pick] = useState(""),
    [consent, allow] = useState(false);
  const chosen = choices.find((m) => m.id === selected);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [progress, set] = useState<number | null>(null),
    [error, warn] = useState(false);
  const [url, ready] = useState("");
  const [type] = useState(() =>
    typeof MediaRecorder !== "undefined" &&
    typeof AudioContext !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function"
      ? formatFor((mime: string) => MediaRecorder.isTypeSupported(mime))
      : "",
  );
  const busy = progress !== null;
  const stats = weekStory(view, days, demo);
  const voice = ui(demo ? "Fictional voice" : "Original voice");
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  useEffect(() => {
    function hidden() {
      if (document.hidden && controller.current) {
        controller.current.abort();
        set(null);
        warn(true);
      }
    }
    document.addEventListener("visibilitychange", hidden);
    return () => {
      controller.current?.abort();
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  async function make() {
    const el = canvas.current;
    if (!el || !type || busy || (chosen && !consent)) return;
    const job = (controller.current = new AbortController());
    set(0);
    warn(false);
    const tracks: MediaStreamTrack[] = [];
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      await ctx.resume();
      const audio = sample
        ? await fetch(sample.audio, { signal: job.signal }).then((r) =>
            r.blob(),
          )
        : chosen?.clip;
      const buffer = audio
        ? await ctx.decodeAudioData(await audio.arrayBuffer())
        : null;
      await document.fonts.ready;
      job.signal.throwIfAborted();
      const sink = ctx.createMediaStreamDestination();
      tracks.push(
        ...sink.stream.getAudioTracks(),
        ...el.captureStream(24).getVideoTracks(),
      );
      const draw = frame(
        el,
        lang,
        view,
        stats,
        excerpt(sample || chosen),
        t[1],
        ui("steps"),
        voice,
      );
      const base = ctx.currentTime + 0.1;
      const silence = ctx.createConstantSource();
      silence.offset.value = 0;
      silence.connect(sink);
      silence.start();
      silence.stop(base + 30);
      if (buffer) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(sink);
        source.start(base + 9.4, 0, Math.min(10, buffer.duration));
      }
      const blob = await createMovie(
        el,
        ctx,
        new MediaStream(tracks),
        type,
        job.signal,
        draw,
        set,
        30,
        base,
      );
      if (!job.signal.aborted) ready(URL.createObjectURL(blob));
    } catch {
      if (!job.signal.aborted) warn(true);
    } finally {
      tracks.forEach((tr) => tr.stop());
      void ctx?.close().catch(() => {});
      if (controller.current === job) {
        controller.current = null;
        if (!job.signal.aborted) set(null);
      }
    }
  }
  return (
    <section className={s.film} data-week-film="">
      <strong>
        <Clapperboard aria-hidden size={19} />
        {t[1]} · 0:30
      </strong>
      <small>{ui("Portrait video · Created locally · No uploads")}</small>
      <canvas
        width={720}
        height={1280}
        ref={canvas}
        hidden={!busy}
        aria-label={t[1]}
      />
      {url ? (
        <>
          <video controls playsInline src={url} aria-label={t[1]} />
          <a
            href={url}
            download={
              "Walk-with-Amma-" +
              (demo ? "sample" : "week") +
              (type?.includes("mp4") ? ".mp4" : ".webm")
            }
          >
            <Download size={18} />
            {ui("Download")}
          </a>
          <button onClick={() => ready("")}>{ui("Back")}</button>
        </>
      ) : busy ? (
        <>
          <progress
            value={progress}
            max={100}
            aria-label={ui("Video progress")}
          />
          <button
            onClick={() => {
              controller.current?.abort();
              set(null);
            }}
          >
            {ui("Cancel video")} · {progress}%
          </button>
        </>
      ) : !type ? (
        <small>
          {ui(
            "Video recording is unavailable here. Try a recent Safari or Chrome on your phone or computer.",
          )}
        </small>
      ) : (
        <>
          {sample ? (
            <small>
              {voice} · {sample.title}
            </small>
          ) : choices.length ? (
            <>
              <label>
                {voice} · {t[10]}
                <select
                  value={selected}
                  onChange={(e) => {
                    pick(e.target.value);
                    allow(false);
                  }}
                >
                  <option value="">{t[9]}</option>
                  {choices.map((m) => (
                    <option value={m.id} key={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </label>
              {chosen && (
                <label>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => allow(e.target.checked)}
                  />{" "}
                  {ui(
                    "I have permission to include these voices, captions, question and step totals.",
                  )}
                </label>
              )}
            </>
          ) : (
            <small>{t[9]}</small>
          )}
          <button
            data-make-week=""
            onClick={make}
            disabled={!!chosen && !consent}
          >
            {ui("Create video")}
          </button>
        </>
      )}
      {error && (
        <small role="alert">
          {ui(
            "This reel couldn’t be made. Check your connection, keep this tab visible or try a recent version of Chrome or Safari.",
          )}
        </small>
      )}
    </section>
  );
}
