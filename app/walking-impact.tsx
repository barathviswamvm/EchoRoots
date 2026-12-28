"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Footprints,
  HeartPulse,
  Volume2,
  Moon,
  Minus,
} from "lucide-react";
import copy from "../lib/impact-copy.json";
import prompts from "../lib/motivation-copy.json";
import { homeActions } from "../lib/home-options";
import {
  walkImpact,
  impactExample,
  motivationExample,
  motivationKey,
  motivationStart,
  motivationWeek,
} from "../lib/walking-impact.mjs";
import type { Days } from "./use-walk";
import { useCopy } from "./ui";
import SummaryVoice from "./summary-voice";
import s from "./walking-impact.module.css";

export function impactWords(language: string) {
  return copy[language as keyof typeof copy] || copy.en;
}

const weekWords = (language: string) =>
  prompts[language as keyof typeof prompts] || prompts.en;
type View = "local" | "example" | "sample";
type Week = NonNullable<ReturnType<typeof motivationWeek>>;

function insight(week: Week, language: string) {
  const t = weekWords(language);
  const { heard, quiet, enough } = week.result;
  if (!week.finished)
    return t[
      week.next as "pending" | "ask" | "finish" | "solo" | "done" | "rest"
    ];
  if (!enough) return t.short;
  return t.finding
    .replace("{h}", String(heard.finished))
    .replace("{a}", String(heard.count))
    .replace("{q}", String(quiet.finished))
    .replace("{b}", String(quiet.count));
}

function WeekStrip({ week, language }: { week: Week; language: string }) {
  const labels = impactWords(language);
  const ui = useCopy();
  const date = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString(language + "-IN", {
      day: "numeric",
      month: "short",
    });
  return (
    <>
      <div className={s.period}>
        <span>
          {date(week.slots[0].date)} – {date(week.slots[6].date)}
        </span>
        {!week.pending && <b>{Math.min(7, week.completed + 1)} / 7</b>}
      </div>
      <ol className={s.strip}>
        {week.slots.map(({ date: day, state }, i) => {
          const label =
            state === "heard"
              ? labels.heard
              : state === "quiet"
                ? labels.quiet
                : state === "skip"
                  ? weekWords(language).skip
                  : state === "today"
                    ? ui("Today")
                    : "";
          const Icon =
            state === "heard"
              ? Volume2
              : state === "quiet"
                ? Moon
                : state === "skip"
                  ? Minus
                  : state === "today"
                    ? Footprints
                    : null;
          return (
            <li
              key={day}
              data-day={state}
              aria-current={state === "today" ? "date" : undefined}
              aria-label={[date(day), label].filter(Boolean).join(" · ")}
              title={label}
            >
              {Icon ? <Icon size={16} aria-hidden /> : i + 1}
            </li>
          );
        })}
      </ol>
    </>
  );
}

export default function WalkingImpact({
  days,
  today,
  language,
}: {
  days: Days;
  today: string;
  language: string;
}) {
  const [view, setView] = useState<View>("local");
  const [start, setStart] = useState<string | null>(null);
  const [historyMode, historyOnly] = useState(false);
  const [confirm, ask] = useState(false);
  const [error, warn] = useState(false);
  const ui = useCopy();
  const example = view !== "local";
  const t = impactWords(language);
  const text = weekWords(language);
  const actions = homeActions(language);
  const real = motivationWeek(days, today, start);
  const week =
    view === "sample"
      ? motivationExample(today)
      : example || historyMode
        ? null
        : real;
  const result =
    week?.result ?? (example ? impactExample(today) : walkImpact(days, today));
  const { heard, quiet, enough } = result;
  const state = !week
    ? "ready"
    : example
      ? "sample"
      : week.pending
        ? "pending"
        : week.finished
          ? "complete"
          : "active";

  function select(mode: View) {
    ask(false);
    historyOnly(false);
    setView(mode);
    const url = new URL(location.href);
    if (url.searchParams.get("experiment") === "example" && mode !== "sample") {
      url.searchParams.delete("experiment");
      history.replaceState(history.state, "", url);
    }
  }

  function save(value: string | null) {
    try {
      if (value) localStorage.setItem(motivationKey, value);
      else localStorage.removeItem(motivationKey);
      setStart(value);
      warn(false);
      select("local");
    } catch {
      warn(true);
    }
  }
  useEffect(() => {
    const sync = () => {
      try {
        setStart(localStorage.getItem(motivationKey));
      } catch {
        warn(true);
      }
    };
    sync();
    if (
      new URLSearchParams(location.search).get("experiment") === "example" &&
      location.hash === "#impact"
    )
      setView("sample");
    const update = (event: StorageEvent) => {
      if (!event.key || event.key === motivationKey) {
        sync();
        ask(false);
        historyOnly(false);
      }
    };
    const open = () => {
      if (location.hash === "#impact")
        document
          .getElementById("impact")
          ?.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const id = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    window.addEventListener("storage", update);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("hashchange", open);
      window.removeEventListener("storage", update);
    };
  }, []);
  return (
    <section
      id="impact"
      data-impact={example ? "example" : "local"}
      className={s.panel}
      lang={language}
    >
      <div className={s.title}>
        <HeartPulse size={27} />
        <h2>{t.title}</h2>
      </div>
      <div className={s.options}>
        {[t.mine, t.sample].map((label, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={example === (i === 1)}
            onClick={() => select(i ? "example" : "local")}
          >
            {label}
          </button>
        ))}
      </div>
      {(!example || week) && (
        <div className={s.week} data-motivation={state}>
          <h3>
            <CalendarDays size={20} />
            {example ? t.sample + " · " : ""}
            {text.name}
          </h3>
          {week ? (
            <>
              <WeekStrip week={week} language={language} />
              {week.finished && (
                <div className={s.end}>
                  <Check size={16} />
                  {text.complete}
                </div>
              )}
              <p data-week-insight="" role="status">
                {insight(week, language)}
              </p>
              {["ask", "solo", "finish"].includes(week.next) && (
                <a
                  className={s.primary}
                  data-week-next={week.next}
                  href={week.next === "ask" ? "#beside" : "#walk"}
                >
                  {week.next === "ask" ? actions.together : ui("Today’s walk")}{" "}
                  <ArrowRight size={17} />
                </a>
              )}
              <SummaryVoice
                key={view + week.next + language}
                language={language}
                steps={0}
                metres={0}
                narration={(lang) => {
                  const w = impactWords(lang);
                  return [
                    example && w.sample,
                    weekWords(lang).name,
                    insight(week, lang),
                    enough
                      ? w.after + " " + result.after
                      : !week.finished && w.waiting,
                    w.caution,
                  ]
                    .filter(Boolean)
                    .join(". ");
                }}
              />
            </>
          ) : real ? (
            <button
              type="button"
              className={s.primary}
              onClick={() => historyOnly(false)}
            >
              {text.name} <ArrowRight size={17} />
            </button>
          ) : (
            <>
              <p>{text.intro}</p>
              <button
                type="button"
                className={s.primary}
                data-week-start=""
                onClick={() => save(motivationStart(days, today))}
              >
                {text.start} <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className={s.textButton}
                data-week-example=""
                onClick={() => select("sample")}
              >
                {t.sample} <ArrowRight size={16} />
              </button>
            </>
          )}
          {error && (
            <p role="alert">
              {ui(
                "Couldn’t save your plan. Check storage on this device and try again.",
              )}
            </p>
          )}
        </div>
      )}
      <div aria-live="polite">
        {!week && (
          <p className={s.window}>
            {example && <strong>{t.sample} · </strong>}
            {t.window}
          </p>
        )}
        {!enough && !week?.finished && (
          <div className={s.collect}>
            <Footprints size={18} />
            {t.waiting}
          </div>
        )}
        {[heard, quiet].map((row, i) => {
          const Icon = i ? Moon : Volume2;
          return (
            <div key={i} className={s.row}>
              <div className={s.read}>
                <span>
                  <Icon size={17} />
                  {i ? t.quiet : t.heard}
                </span>
                <b>
                  {enough
                    ? row.rate + "%"
                    : row.count >= 3
                      ? "✓ " + row.count
                      : row.count + " / 3"}
                </b>
              </div>
              <div className={s.track}>
                <div
                  style={{
                    width:
                      (enough
                        ? row.rate
                        : Math.min(100, (row.count * 100) / 3)) + "%",
                  }}
                />
              </div>
              {enough && (
                <div className={s.stats}>
                  <span>
                    {t.goals} · {row.finished} / {row.count}
                  </span>
                  <span>
                    {t.back} ·{" "}
                    {row.eligible ? row.back + " / " + row.eligible : "—"}
                  </span>
                </div>
              )}
            </div>
          );
        })}
        {enough && (
          <div className={s.after}>
            <Footprints size={21} />
            <span>{t.after}</span>
            <b>{result.after}</b>
          </div>
        )}
      </div>
      <details>
        <summary>{t.how}</summary>
        {week && <p>{text.intro}</p>}
        <p>{t.detail}</p>
      </details>
      <p className={s.caution}>{t.caution}</p>
      {example &&
        (week ? (
          <button
            type="button"
            className={s.textButton}
            data-week-mine=""
            onClick={() => select("local")}
          >
            {t.mine} <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className={s.textButton}
            data-week-example=""
            onClick={() => select("sample")}
          >
            {text.name} <ArrowRight size={16} />
          </button>
        ))}
      {week &&
        !example &&
        (confirm ? (
          <div className={s.controls}>
            <p>{text.confirm}</p>
            <button
              type="button"
              className={s.textButton}
              data-week-confirm=""
              onClick={() => save(null)}
            >
              {text.stop}
            </button>
            <button
              type="button"
              className={s.textButton}
              onClick={() => ask(false)}
            >
              {ui("Cancel")}
            </button>
          </div>
        ) : (
          <div className={s.controls}>
            <button
              type="button"
              className={s.textButton}
              data-week-history=""
              onClick={() => historyOnly(true)}
            >
              {t.window} <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className={s.textButton}
              data-week-stop=""
              onClick={() => ask(true)}
            >
              {text.stop}
            </button>
          </div>
        ))}
    </section>
  );
}
