"use client";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ArrowRight,
  Leaf,
  X,
  Footprints,
  Sparkles,
  Check,
  RefreshCcw,
  Mic,
  Mail,
} from "lucide-react";
import type { Days } from "./use-walk";
import { useCopy, useLanguage } from "./ui";
import { weekCopy } from "../lib/week-copy";
import { queueFor } from "../lib/family-stories";
import {
  bases,
  schedule,
  planStore,
  weekSchema,
  restoreWeek,
} from "../lib/seven-days.mjs";
import type { z } from "zod";
import Proof, { operations, type ProofItem } from "./proof";
import "./seven.css";

type Plan = z.infer<typeof weekSchema>;
type Props = {
  days: Days;
  today: string;
  goal: number;
  resting: boolean;
  partner?: { steps: number[]; goal: number };
  start: (n: number) => void;
  record: (lang: string, prompt: string) => void;
};
export default function Seven({
  days,
  today,
  goal,
  resting,
  partner,
  start,
  record,
}: Props) {
  const { language: lang } = useLanguage(),
    ui = useCopy(),
    copy = weekCopy(lang);
  const stories = queueFor(lang),
    values = bases(days, today, goal, partner);
  const [stored, setStored] = useState<Plan | null>(null);
  const [sample, trySample] = useState(false),
    [picked, pick] = useState(today),
    [anchor, choose] = useState(0);
  const [cards, saveCards] = useState<Plan["cards"]>(null),
    [proof, trace] = useState<ProofItem[]>([]);
  const [pending, wait] = useState(false),
    [error, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    controller = useRef<AbortController | null>(null);
  const key = planStore + ":" + lang;
  const plan = sample
    ? { lang, mine: 1500, active: 5, restFirst: false, start: today, cards }
    : (stored ?? {
        lang,
        mine: values.mine,
        active: values.active,
        start: today,
        restFirst: resting,
        cards,
      });
  const rows = schedule(
      plan,
      sample ? 350 : values.other,
      sample ? 1500 : goal,
    ),
    index = Math.max(
      0,
      rows.findIndex((row) => row.date === picked),
    ),
    row = rows[index];
  const card =
    row.slot === null
      ? null
      : plan.cards?.[row.slot % 2] ||
        stories[(row.slot + (stored?.offset ?? anchor)) % 3];
  function open() {
    pick(today);
    warn("");
    dialog.current?.showModal();
  }
  function close() {
    controller.current?.abort();
    wait(false);
    dialog.current?.close();
    if (location.hash === "#week")
      history.replaceState(null, "", location.pathname + location.search);
  }
  useEffect(() => {
    function visit() {
      if (location.hash === "#week") open();
    }
    try {
      setStored(restoreWeek(localStorage.getItem(key), today, lang));
    } catch {
      setStored(null);
    }
    pick(today);
    trySample(false);
    saveCards(null);
    trace([]);
    choose(0);
    visit();
    window.addEventListener("hashchange", visit);
    return () => {
      window.removeEventListener("hashchange", visit);
      controller.current?.abort();
    };
  }, [today, lang]);
  function toggle() {
    const next = stored ? null : { ...plan, offset: anchor };
    try {
      if (next)
        localStorage.setItem(key, JSON.stringify(weekSchema.parse(next)));
      else localStorage.removeItem(key);
      setStored(next);
      warn("");
      if (!next) {
        saveCards(null);
        trace([]);
        choose(0);
        pick(today);
      }
    } catch {
      warn(ui("Preferences couldn’t be saved on this device."));
    }
  }
  async function generate() {
    const ctrl = (controller.current = new AbortController());
    wait(true);
    warn("");
    try {
      const result = await Promise.all(
        [0, 1].map(async (i) => {
          const ids = [
            stories[(anchor + i) % 3].id,
            stories[(anchor + 2 + i) % 3].id,
          ];
          const response = await fetch("/api/cowork", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-echo-request": "story",
            },
            body: JSON.stringify({ stories: ids, activeDays: plan.active }),
            signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(60000)]),
          });
          if (!response.ok) throw Error();
          const json = await response.json();
          if (json.language !== lang || json.stories?.join() !== ids.join())
            throw Error();
          return { card: json.card, ops: operations(response) };
        }),
      );
      if (ctrl.signal.aborted) return;
      const valid = weekSchema.parse({
        ...plan,
        cards: result.map((r) => r.card),
      });
      trace(result.flatMap((r) => r.ops));
      saveCards(valid.cards);
      pick(rows.find((r) => r.slot === 0)!.date);
    } catch {
      if (!ctrl.signal.aborted) warn(ui("Please try again."));
    } finally {
      if (!ctrl.signal.aborted) wait(false);
    }
  }
  const minutes = row.minutes,
    liveDay = !sample && picked === today;
  const fmt = (day: string, month = false) =>
    new Date(day + "T12:00:00").toLocaleDateString(
      lang + "-IN",
      month ? { day: "numeric", month: "short" } : { weekday: "short" },
    );
  return (
    <>
      <button className="sevenLaunch" onClick={open}>
        <CalendarDays size={21} />
        <span>
          {copy.title}
          <small>
            {stored
              ? ui("Saved on this device.")
              : "Cowork · " + ui("Family plan")}
          </small>
        </span>
        <ArrowRight size={18} />
      </button>
      <dialog
        ref={dialog}
        className="seven"
        aria-labelledby="week-title"
        onCancel={close}
      >
        <div className="sevenTop">
          <b>
            <CalendarDays size={16} /> {ui("Family plan")}
          </b>
          <button className="round" aria-label={ui("Close")} onClick={close}>
            <X />
          </button>
        </div>
        <div className="sevenBody">
          <h2 id="week-title">{copy.title}</h2>
          <div className="sevenSub">
            {fmt(plan.start, true)} – {fmt(rows[6].date, true)} ·{" "}
            {ui("Prior 7 days ·")} {plan.active}/7 {ui("Active days")}
          </div>
          {!stored && (
            <label className="sevenSample">
              <input
                type="checkbox"
                checked={sample}
                disabled={pending}
                onChange={(e) => {
                  trySample(e.target.checked);
                  saveCards(null);
                  trace([]);
                  pick(today);
                  warn("");
                }}
              />
              {sample ? copy.trial : copy.sample}
            </label>
          )}
          <div className="sevenStrip">
            {rows.map((d) => (
              <button
                key={d.date}
                onClick={() => pick(d.date)}
                aria-pressed={d.date === row.date}
                aria-label={
                  fmt(d.date, true) +
                  " · " +
                  (d.mine ? d.mine + " " + ui("Steps") : ui("Recovery day"))
                }
              >
                <small>{fmt(d.date)}</small>
                <b>{+d.date.slice(-2)}</b>
                {d.mine ? (
                  !sample && days[d.date]?.steps >= d.mine ? (
                    <Check />
                  ) : (
                    <Footprints />
                  )
                ) : (
                  <Leaf />
                )}
              </button>
            ))}
          </div>
          <div className="sevenPanel" aria-live="polite">
            <span>
              {row.date === today ? ui("Today") : fmt(row.date, true)} ·{" "}
              {minutes ? minutes + " " + ui("min") : ui("Recovery day")}
              {plan.cards && card ? " · Cowork" : ""}
            </span>
            <h3>{card?.title || ui("A day to rest")}</h3>
            {card ? (
              <>
                <div className="sevenNumbers">
                  {[
                    [ui("You"), row.mine],
                    [ui("Your partner"), row.other],
                  ]
                    .filter((v) => v[1] != null)
                    .map(([who, n], i) => (
                      <div key={i}>
                        {who}
                        <b>
                          {Number(n).toLocaleString(lang + "-IN")}{" "}
                          <small>{ui("Steps")}</small>
                        </b>
                      </div>
                    ))}
                </div>
                <p>{card.notice}</p>
                <p>{card.question}</p>
                {liveDay && (
                  <div className="sevenActions">
                    <button
                      disabled={resting}
                      onClick={() => {
                        close();
                        start(minutes);
                      }}
                    >
                      <Footprints size={16} />
                      {ui(resting ? "Rest day" : "Start workout")}
                    </button>
                    {(days[today]?.steps || 0) >= row.mine && (
                      <button
                        onClick={() => {
                          close();
                          record(lang, card.question);
                        }}
                      >
                        <Mic size={15} />
                        {copy.reply}
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <Leaf aria-hidden="true" size={28} />
            )}
          </div>
          <small>{copy.tip}</small>
          {!stored && (
            <>
              <label className="sevenSelect">
                {copy.select}
                <select
                  disabled={pending}
                  value={anchor}
                  onChange={(e) => {
                    choose(Number(e.target.value));
                    saveCards(null);
                    trace([]);
                  }}
                >
                  {stories.map((s, i) => (
                    <option key={s.id} value={i}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <small>{copy.privacy}</small>
              <button
                disabled={pending}
                onClick={generate}
                className="sevenGen"
              >
                {pending ? <RefreshCcw size={17} /> : <Sparkles size={17} />}
                {pending
                  ? ui("Planning your walk…")
                  : cards
                    ? ui("Try again")
                    : copy.build}
              </button>
            </>
          )}
          <Proof items={proof} />
          {error && <p role="alert">{error}</p>}
          {!sample && (
            <button disabled={pending} className="sevenSave" onClick={toggle}>
              {stored ? <X size={16} /> : <Check size={16} />}
              {ui(stored ? "Clear plan" : "Save on this device")}
            </button>
          )}
          <button
            className="sevenLetter"
            onClick={() => {
              close();
              location.hash = "sunday";
            }}
          >
            <Mail size={16} />
            {ui("Amma’s Sunday Letter")}
            <ArrowRight size={16} />
          </button>
        </div>
      </dialog>
    </>
  );
}
