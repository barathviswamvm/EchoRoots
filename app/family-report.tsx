"use client";
import { useState } from "react";
import {
  AudioLines,
  Heart,
  Download,
  Footprints,
  ArrowRight,
  Check,
} from "lucide-react";
import type { Days } from "./use-walk";
import { useLanguage } from "./ui";
import SummaryVoice from "./summary-voice";
import { postcardFacts, reportFacts } from "../lib/family-report.mjs";
import { weekReport } from "../lib/family-week.mjs";
import labels from "../lib/family-report-copy.json";
import words from "../lib/family-week-copy.json";
import s from "./family-report.module.css";

type Week = ReturnType<typeof weekReport>;
const tr = (lang: string) => labels[lang as keyof typeof labels] || labels.en;
const copy = (lang: string) => words[lang as keyof typeof words] || words.en;
const fmt = (n: number, l: string) => n.toLocaleString(l + "-IN");
function lines(facts: ReturnType<typeof postcardFacts>, lang: string) {
  const c = copy(lang);
  const list = [
    [c.mine, fmt(facts.mine, lang) + " / " + fmt(facts.planned, lang)],
  ];
  if (facts.shared !== null)
    list.unshift([
      c.shared,
      fmt(facts.shared, lang) + " / " + fmt(facts.available, lang),
    ]);
  return list;
}
// Canvas receives only the public card fields. No DOM capture, dates,
// speech, partner identity, timing or exact step data.
async function postcard(facts: ReturnType<typeof postcardFacts>, lang: string) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error();
  ctx.fillStyle = "#123f38";
  ctx.fillRect(0, 0, 1080, 1200);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f5d7a0";
  ctx.font = "bold 45px sans-serif";
  ctx.fillText("Walk with Amma", 540, 104);
  const c = copy(lang);
  ctx.fillStyle = "#fff9e7";
  ctx.font = "bold 66px sans-serif";
  ctx.fillText(c.title, 540, 235, 960);
  ctx.fillStyle = "#ffcd83";
  ctx.beginPath();
  ctx.arc(778, 402, 87, 0, 2 * Math.PI);
  ctx.fill();
  for (const [i, fill] of ["#51816a", "#a9caa1", "#f8f2df"].entries()) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 378 + 40 * i);
    ctx.bezierCurveTo(
      300,
      230 + 150 * i,
      615,
      590 - 103 * i,
      1080,
      313 + 90 * i,
    );
    ctx.lineTo(1080, 1200);
    ctx.lineTo(0, 1200);
    ctx.fill();
  }
  const list = lines(facts, lang);
  for (const [i, [caption, value]] of list.entries()) {
    const y = 625 + 232 * i + (list.length === 1 ? 95 : 0);
    ctx.fillStyle = "#163f38";
    ctx.font = "44px sans-serif";
    ctx.fillText(caption, 540, y, 940);
    ctx.fillStyle = "#a33e1f";
    ctx.font = "bold 105px serif";
    ctx.fillText(value, 540, y + 125, 910);
  }
  ctx.fillStyle = "#164d3f";
  ctx.font = "bold 35px sans-serif";
  ctx.fillText(
    facts.sample ? c.sample : "walk-with-amma.vercel.app",
    540,
    1110,
    930,
  );
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "walk-with-amma-week.png";
  link.click();
}

export default function FamilyReport({
  view,
  days,
  demo,
}: {
  view: Week;
  days: Days;
  demo: boolean;
}) {
  const { language, copy: ui } = useLanguage(),
    c = copy(language),
    t = tr(language),
    num = (n: number) => fmt(n, language);
  const facts = postcardFacts(view, demo),
    details = reportFacts(view, days, demo);
  const [question, pick] = useState(0),
    [error, warn] = useState(false),
    [star, favourite] = useState<number | null>(null);
  const questions = [t.same, t.shorter, t.again];
  const peak = Math.max(1, ...details.points.map((p) => p ?? 0));
  const row = star === null ? undefined : view.rows[star];
  const date = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString(language + "-IN", {
      day: "numeric",
      month: "short",
    });
  const caption = (lang: string) =>
    [
      demo ? copy(lang).sample : null,
      copy(lang).title,
      ...lines(facts, lang).map(([label, n]) => label + " " + n),
      details.after === null
        ? null
        : tr(lang).after + " " + fmt(details.after, lang),
      tr(lang).ask,
      [tr(lang).same, tr(lang).shorter, tr(lang).again][question],
    ]
      .filter(Boolean)
      .join(". ");
  return (
    <section data-family-report="" className={s.report} lang={language}>
      <div className={s.hero}>
        <svg
          viewBox="0 0 360 58"
          preserveAspectRatio="none"
          className={s.hills}
          aria-hidden
        >
          <circle cx="283" cy="28" r="25" fill="#ffc97e" />
          <path d="M0 25Q85 9 185 37T360 6V58H0" fill="#689483" />
          <path d="M0 49Q119 16 185 39T360 24V58H0" fill="#86b480" />
          <path d="M0 45Q92 64 168 44T360 49V58H0" fill="#f8f1e0" />
        </svg>
        {lines(facts, language).map(([label, n]) => (
          <div key={label} className={s.row}>
            <span>{label}</span>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className={s.chart}>
        <div className={s.bars}>
          {details.points.map((value, i) => (
            <button
              key={i}
              aria-pressed={star === i}
              disabled={!value}
              aria-label={
                date(view.rows[i].date) +
                " · " +
                (value === null ? "—" : num(value) + " " + ui("steps"))
              }
              onClick={() => favourite(star === i ? null : i)}
            >
              <i
                style={{
                  height:
                    (value ? Math.max(6, Math.round((41 * value) / peak)) : 3) +
                    "px",
                }}
              />
              {num(+view.rows[i].date.slice(-2))}
            </button>
          ))}
        </div>
        {details.best && (
          <div className={s.detail}>
            {row ? (
              <Heart size={17} fill="#ae4524" />
            ) : (
              <Footprints size={17} />
            )}
            <span>
              {row ? ui("You") : t.longest} ·{" "}
              {date(row?.date ?? details.best.date)}
            </span>
            <b>{num(row?.steps ?? details.best.steps)}</b>
          </div>
        )}
        <div className={s.detail}>
          <AudioLines size={17} />
          <span>{t.after}</span>
          <b>{details.after === null ? "—" : num(details.after)}</b>
        </div>
      </div>
      <SummaryVoice
        key={[language, question, demo].join("-")}
        steps={0}
        metres={0}
        language={language}
        narration={caption}
      />
      <div className={s.ask}>
        <b>{t.ask}</b>
        <div>
          {questions.map((q, i) => (
            <button
              key={i}
              aria-pressed={i === question}
              onClick={() => pick(i)}
            >
              {i === question ? <Check size={18} /> : <ArrowRight size={18} />}
              {q}
            </button>
          ))}
        </div>
      </div>
      <button
        className={s.save}
        data-save-report=""
        onClick={() => {
          warn(false);
          void postcard(facts, language).catch(() => warn(true));
        }}
      >
        <Download size={17} />
        {t.export}
      </button>
      {error && <span role="alert">{ui("Couldn’t download. Try again.")}</span>}
    </section>
  );
}
