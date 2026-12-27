"use client";
import { useEffect, useState } from "react";
import type { z } from "zod";
import { Heart, Users, Check, Leaf, Play } from "lucide-react";
import { useLanguage } from "./ui";
import SummaryVoice from "./summary-voice";
import { coastCopy } from "../lib/generations-copy.mjs";
import {
  coast,
  fraction,
  journey,
  sampleDay,
  weekOf,
} from "../lib/generations.mjs";
import "./generations.css";

export type Trail = z.infer<typeof journey> | null;
export type Action = "join" | "leave" | "heart";

function Shore({ percent: p }: { percent: number }) {
  return (
    <svg className="gnShore" viewBox="0 0 320 115" aria-hidden>
      <rect width="320" height="115" fill={p === 100 ? "#264757" : "#ffdfae"} />
      <circle cx="65" cy="42" r="23" fill="#fff4d1" />
      <path
        d="M0 52 Q40 37 102 64 T219 57 Q282 30 320 44 V90 H0Z"
        fill="#8fb9a0"
      />
      <path d="M0 69 H320 V115 H0Z" fill="#438981" />
      <path d="M0 84 Q55 72 102 85 T190 82 T320 89 V115 H0Z" fill="#17655f" />
      <path d="M220 83 Q263 76 269 57 L320 55 V85Z" fill="#163d36" />
      <g transform="translate(274 4)">
        {p === 100 && (
          <path
            d="M12 19 L-237 3 L-244 58 Z M19 19 L80 5 L70 25Z"
            fill="#fff2a4"
            opacity=".67"
          />
        )}
        <path d="M9 25 H21 L28 62 H2Z" fill="#fff8db" />
        <path
          d="M7 34 H23 L25 45 H5Z M2 56 H27 L28 62 H2Z M3 14 L15 5 L27 14Z"
          fill="#c2512d"
        />
        <path
          d="M8 14 H22 V24 H8Z"
          fill={p === 100 ? "#ffde6e" : "#1e5652"}
          stroke="#153f38"
          strokeWidth="2"
        />
        <path d="M3 25 H27" stroke="#153f38" strokeWidth="3" />
      </g>
      <path
        d="M15 98 H270"
        stroke="#ffedbe"
        strokeWidth="1.5"
        strokeDasharray="2 5"
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle
          key={i}
          cx={66 + 51 * i}
          cy={98}
          r={4}
          fill={p >= (i + 1) * 20 ? "#ffc56a" : "#165951"}
          stroke="#fff3bd"
        />
      ))}
      <g style={{ transform: "translate(" + (15 + p * 2.55) + "px,94px)" }}>
        <path d="M-13 -6 H13 L8 0 H-9Z" fill="#ffeac9" />
        <path d="M0 -35 V-6" stroke="#533122" strokeWidth="2" />
        <path d="M-1 -33 V-9 H-17Z" fill="#fff6d6" />
        <path d="M1 -28 V-9 H13Z" fill="#eb7137" />
      </g>
    </svg>
  );
}
export default function Generations({
  today,
  people,
  trails,
  mine,
  busy,
  action,
  rest,
  start,
  session,
}: {
  today: string;
  people: { name: string }[];
  trails: Trail[];
  mine: number;
  busy: boolean;
  action: (a: Action) => void;
  rest: () => void;
  start: () => void;
  session: boolean;
}) {
  const { language, copy: ui } = useLanguage();
  const [
    label,
    title,
    info,
    join,
    permission,
    leave,
    cheer,
    grandma,
    summary,
    done,
  ] = coastCopy(language);
  const [demo, show] = useState(false),
    [finish, complete] = useState(false),
    [pause, sit] = useState(false),
    [heart, send] = useState(false);
  useEffect(() => {
    if (!today) return;
    let frame = 0;
    const reveal = () => {
      cancelAnimationFrame(frame);
      if (location.hash !== "#generations") return;
      frame = requestAnimationFrame(() => {
        document
          .getElementById("generations")
          ?.scrollIntoView({ block: "start", behavior: "instant" });
      });
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", reveal);
    };
  }, [today]);
  if (!today) return null;
  const sample = sampleDay(today, finish, pause, heart);
  const day = demo ? sample.friday : today;
  const { index, monday, dates } = weekOf(day);
  const list: Trail[] = demo ? sample.trails : trails;
  const me = demo ? 2 : mine;
  const active = !!list[me];
  const { percent, averages } = coast(list, day);
  const num = (n: number) => n.toLocaleString(language + "-IN");
  const narration = (lang: string) =>
    coastCopy(lang)[percent === 100 ? 9 : 8].replace("{p}", String(percent));
  const slot = (t: Trail) => (t?.monday === monday ? t.entries[index] : null);
  const self = slot(list[me]);
  const preview = () => {
    show(!demo);
    complete(false);
    sit(false);
    send(false);
  };
  return (
    <section id="generations" className="gn" data-generations>
      <div className="ttLabel">
        <Users />
        {label}
      </div>
      <h2>{title}</h2>
      <p>{info}</p>
      {demo && <b className="gnTag">{ui("Simulated steps · Nothing saved")}</b>}
      <Shore percent={percent} />
      {(demo || list.some(Boolean)) && (
        <>
          <div className="gnWeek">
            {dates.map((date: string, i: number) => (
              <span key={date} aria-current={i === index ? "date" : undefined}>
                {new Date(date + "T12:00:00").toLocaleDateString(
                  language + "-IN",
                  { weekday: "short" },
                )}
                <i
                  style={{
                    background:
                      "linear-gradient(to right,#aa431e " +
                      averages[i] * 100 +
                      "%,#d7e2d7 0)",
                  }}
                />
              </span>
            ))}
          </div>
          {list.map((trail, i) => {
            if (!trail) return null;
            const entry = slot(trail);
            const name = demo
              ? [grandma, ui("Amma"), ui("You")][i]
              : people[i]?.name;
            return (
              <div className="gnRow" key={i}>
                <span>
                  {name}{" "}
                  {entry?.heart && (
                    <Heart
                      size={16}
                      fill="#a94227"
                      color="#a94227"
                      aria-label={ui("A little encouragement")}
                    />
                  )}
                </span>
                {entry ? (
                  <>
                    <b>
                      {entry.rest
                        ? ui("Rest")
                        : num(entry.steps) + " / " + num(entry.goal)}
                    </b>
                    <span className="gnPercent">
                      {entry.rest ? (
                        <Leaf size={17} />
                      ) : (
                        num(Math.floor(fraction(entry) * 100)) + "%"
                      )}
                    </span>
                  </>
                ) : (
                  <b>—</b>
                )}
              </div>
            );
          })}
          <div className="ttRow">
            {demo && !pause && !finish && (
              <button
                className="ttMain"
                data-generations-finish
                onClick={() => complete(true)}
              >
                <Check />
                {ui("Finish")} · {num(750)} {ui("steps")}
              </button>
            )}
            {active && (
              <>
                <button
                  className="ttQuiet"
                  data-generations-heart
                  disabled={busy || !!self?.heart}
                  onClick={() => (demo ? send(true) : action("heart"))}
                >
                  <Heart fill={self?.heart ? "currentColor" : "none"} />
                  {cheer}
                </button>
                <button
                  className="ttQuiet"
                  data-generations-rest
                  aria-pressed={!!self?.rest}
                  disabled={busy}
                  onClick={() => (demo ? sit(!pause) : rest())}
                >
                  <Leaf />
                  {ui(self?.rest ? "End rest day" : "Rest today")}
                </button>
              </>
            )}
          </div>
          <div className="gnLetter">
            <b>
              {ui("Sunday")} · {ui("Our week")}
            </b>
            <p aria-live="polite">
              {percent === 100 ? done : summary.replace("{p}", num(percent))}
            </p>
            <SummaryVoice
              key={day + percent + language}
              language={language}
              steps={0}
              metres={0}
              narration={narration}
            />
          </div>
        </>
      )}
      {session && !active && !demo && <p>{permission}</p>}
      <div className="ttRow">
        <button
          className={session || demo ? "ttQuiet" : "ttMain"}
          data-generations-demo
          onClick={preview}
        >
          {!demo && <Play />}
          {ui(demo ? "End preview" : "Try demo")}
          {!demo && (
            <>
              {" "}
              · {num(3)} <Users />
            </>
          )}
        </button>
        {!demo &&
          (session ? (
            <button
              className={active ? "ttQuiet" : "ttMain"}
              data-generations-membership={active ? "leave" : "join"}
              disabled={busy || mine < 0}
              onClick={() => action(active ? "leave" : "join")}
            >
              {active ? leave : join}
            </button>
          ) : (
            <button className="ttQuiet" onClick={start}>
              {ui("Walk with family")}
            </button>
          ))}
      </div>
    </section>
  );
}
