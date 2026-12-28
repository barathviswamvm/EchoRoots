"use client";
import { Footprints, AudioLines } from "lucide-react";
import copy from "../lib/after-note.json";
import t from "../lib/impact-copy.json";
import { walkImpact, afterNote } from "../lib/walking-impact.mjs";
import { afterLine } from "../lib/pace-recap.mjs";
import { dateAt } from "../lib/seven-days.mjs";
import s from "./after-note.module.css";
type Code = keyof typeof copy;
type Day = {
  steps: number;
  walkMark?: { target: number; playedAt: number | null } | null;
};
export function AfterNote({
  language,
  days,
  today,
  goal,
  rest = false,
  sample = false,
}: {
  language: Code;
  days: Record<string, Day>;
  today: string;
  goal: number;
  rest?: boolean;
  sample?: boolean;
}) {
  const w = copy[language],
    label = t[language],
    day = days[today],
    n = afterNote(day, goal, rest);
  if (!day?.steps || rest) return null;
  const fmt = (num: number) => num.toLocaleString(language + "-IN"),
    icon = n === null ? <Footprints size={20} /> : <AudioLines size={20} />;
  const when = (offset: number) =>
    new Date(dateAt(today, offset) + "T12:00:00").toLocaleDateString(
      language + "-IN",
      { day: "numeric", month: "short" },
    );
  const result = walkImpact(days, today);
  return (
    <section className={s.note} lang={language} data-after-note={n ?? "none"}>
      <header>
        {icon}
        {sample && label.sample + " · "}
        {n === null ? w[2] : w[0]}
      </header>
      <div className={s.num}>
        {n === null
          ? fmt(day.steps) + " / " + fmt(goal)
          : afterLine(language, n)}
      </div>
      <div className={s.meter} aria-hidden>
        <i
          style={{
            width:
              Math.min(
                100,
                (100 * (n === null ? day.steps : day.steps - n)) / goal,
              ) + "%",
          }}
        />
        {n !== null && (
          <em style={{ width: Math.min(100, (n / goal) * 100) + "%" }} />
        )}
      </div>
      {n !== null && (
        <div className={s.row}>
          <span>
            {label.playStep} · {fmt(day.steps - n)}
          </span>
          <strong>
            {fmt(day.steps)} / {fmt(goal)}
          </strong>
        </div>
      )}
      <details>
        <summary>{label.how}</summary>
        {n !== null && (
          <strong>
            {fmt(day.steps)} − {fmt(day.steps - n)} = {fmt(n)}
          </strong>
        )}
        {!sample && (
          <>
            <div>{label.window}</div>
            <div>
              {when(-28)} – {when(-1)}
            </div>
            {[result.heard, result.quiet].map((r, i) => (
              <div key={i} className={s.row}>
                <span>{i ? label.quiet : label.heard}</span>
                <b>
                  {fmt(r.finished)} / {fmt(r.count)}
                </b>
              </div>
            ))}
            <div>
              {result.enough && result.after !== null
                ? label.after + " · " + fmt(result.after)
                : label.waiting}
            </div>
          </>
        )}
        <p>{label.detail}</p>
        <p>{label.caution}</p>
      </details>
    </section>
  );
}
