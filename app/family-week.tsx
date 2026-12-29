"use client";
import { useEffect, useRef, useState } from "react";
import {
  CalendarHeart,
  Check,
  CircleDashed,
  Footprints,
  HeartHandshake,
  Leaf,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Family } from "./family";
import type { Days } from "./use-walk";
import { useLanguage, useCopy } from "./ui";
import words from "../lib/family-week-copy.json";
import {
  changeRest,
  exampleWeek,
  optionsFor,
  startWeek,
  weekDate,
  weekReport,
} from "../lib/family-week.mjs";
import "./family-week.css";
import FamilyReport from "./family-report";
import WeekFilm,{Chapter,filmCopy} from "./week-film";
import type { Memory } from "../lib/archive";

const labels = (code: string) => ({ ...(words[code as keyof typeof words] ?? words.en),title:filmCopy(code)[0] });
export const familyWeekTitle = (language: string) => labels(language).title;
const routes = ["#family-week", "#family-week-demo", "#family-report", "#family-report-demo"];

type Props = { stories?: Memory[]; family: Family; days: Days; today: string; goal: number };
export default function FamilyWeek({ stories=[], family, days, today, goal }: Props) {
  const { language } = useLanguage(),
    ui = useCopy(),
    t = labels(language);
  const [demo, preview] = useState(false),
    [leaving, confirm] = useState(false);
  const [error, warn] = useState(false),
    [selected, select] = useState(""),
    [choice, choose] = useState(0);
  const [report, read] = useState(false);
  const [showing, show] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);

  function open(example = false, summary = false) {
    read(summary);
    select("");
    confirm(false);
    warn(false);
    preview(example);
    show(true);
    sheet.current?.scrollTo(0, 0);
  }
  function close() {
    sheet.current?.close();
    show(false);
    if (routes.includes(location.hash))
      history.replaceState(null, "", location.pathname + location.search);
  }
  useEffect(() => {
    function visit() {
      if (routes.includes(location.hash)) open(location.hash.endsWith("-demo"), location.hash.startsWith("#family-report"));
      else {
        sheet.current?.close();
        show(false);
      }
    }
    if (today) visit();
    window.addEventListener("hashchange", visit);
    return () => window.removeEventListener("hashchange", visit);
  }, [today]);
  useEffect(() => {
    if (showing && sheet.current && !sheet.current.open)
      sheet.current.showModal();
  }, [showing]);
  if (!today) return null;
  const choices = optionsFor(goal),
    target = choices.includes(choice) ? choice : Math.min(choices.at(-1)!, 500);
  const peer = family.partner?.week;
  const invited = peer && startWeek(peer.start, today, target);
  const stored = family.session?.week;
  const launch = (
    <button className="fwLaunch" onClick={() => open()}>
      <CalendarHeart size={18} aria-hidden />
      {invited && !stored ? t.join : t.title}
    </button>
  );
  // Keep the date formatter, comparison and DOM off the pedometer render path.
  if (!showing) return <>{launch}</>;
  const sample = demo ? exampleWeek(today) : null;
  const plan =
    sample?.plan ?? stored ?? invited ?? startWeek(today, today, target)!;
  const view = sample?.report ?? weekReport(plan, days, today, peer);
  const active = family.status?.status === "active";
  const started = !!stored || demo;
  const conflict = !!(stored && invited && peer?.start !== stored.start);
  const row =
    view.rows.find((d) => d.date === selected) ??
    view.rows.find((d) => d.date === today) ??
    view.rows[view.finished ? 6 : 0];
  const fmt = (date: string) =>
    new Date(date + "T12:00:00").toLocaleDateString(language + "-IN", {
      day: "numeric",
      month: "short",
    });
  const num = (n: number) => n.toLocaleString(language + "-IN");
  function update(next?: NonNullable<Family["session"]>["week"]) {
    if (!family.changeWeek(next)) {
      warn(true);
      return;
    }
    warn(false);
    confirm(false);
    select("");
  }
  function toggleSample() {
    read(false);
    preview(!demo);
    select("");
    confirm(false);
    warn(false);
    if (routes.includes(location.hash))
      history.replaceState(
        null,
        "",
        location.pathname + location.search + (demo ? routes[0] : routes[1]),
      );
  }
  return (
    <>
      {launch}
      <dialog
        ref={sheet}
        aria-labelledby="fw-title"
        className="fwSheet"
        onCancel={close}
      >
        <div className="fwBar">
          <span>
            <CalendarHeart size={19} aria-hidden />
            {demo
              ? t.sample
              : ui(view.finished ? "Weekly report" : "Your family")}
          </span>
          <button aria-label={ui("Close")} onClick={close}>
            <X size={21} />
          </button>
        </div>
        <div className="fwBody">
          <h2 id="fw-title">{started && report ? ui("Weekly report") : t.title}</h2>
          {(!started || !report) && <p>{t.intro}</p>}
          <div className="fwDates">
            <span>
              {fmt(plan.start)} – {fmt(weekDate(plan.start, 6))}
            </span>
            <button onClick={toggleSample} aria-pressed={demo}>
              {demo ? ui("Back") : t.demo}
            </button>
          </div>
          {started && !report && <button className="fwMain" data-toggle-report="" onClick={() => read(true)}><CalendarHeart size={18}/>{ui("Weekly report")}</button>}
          {started && report ? (
            <>
              <WeekFilm view={view} days={days} stories={stories} demo={demo} key={"film"+plan.start+String(demo)+language} />
              <FamilyReport view={view} days={days} demo={demo} key={plan.start+String(demo)} />
              <button className="fwMain" data-toggle-report="" onClick={() => read(false)}><CalendarHeart size={18}/>{t.title}</button>
            </>
          ) : <>
          <div className="fwPanel">
            {started ? (
              <div className="fwTotal" role="status">
                <HeartHandshake size={28} aria-hidden />
                <span>{view.partner ? t.shared : t.mine}</span>
                <b>
                  {view.partner
                    ? num(view.shared) + " / " + num(view.available)
                    : num(view.mine) + " / " + num(view.planned)}
                </b>
              </div>
            ) : (
              <div className="fwGoal">
                <b id="fw-goal">
                  {t.target} · {ui("Steps")}
                </b>
                <div role="group" aria-labelledby="fw-goal">
                  {choices.map((n) => (
                    <button
                      key={n}
                      aria-pressed={target === n}
                      onClick={() => choose(n)}
                    >
                      {num(n)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="fwStrip">
              {view.rows.map((d) => {
                const rest =
                  d.scheduled ||
                  (d.joined && !d.active) ||
                  (d.partnerJoined && !d.partnerActive);
                const won = started && (d.shared || (!view.partner && d.done));
                const Glyph = rest
                  ? Leaf
                  : won
                    ? Check
                    : !d.joined
                      ? CircleDashed
                      : Footprints;
                return (
                  <button
                    key={d.date}
                    onClick={() => select(d.date)}
                    aria-pressed={row.date === d.date}
                    aria-label={[
                      fmt(d.date),
                      d.date === today ? ui("Today") : "",
                      rest
                        ? ui("Rest day")
                        : won
                          ? view.partner
                            ? t.shared
                            : ui("Done")
                          : ui("Steps"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    data-state={rest ? "rest" : won ? "won" : "walk"}
                  >
                    {num(+d.date.slice(-2))}
                    <Glyph size={16} aria-hidden />
                  </button>
                );
              })}
            </div>
            <div className="fwDetail" aria-live="polite">
              <b>
                {fmt(row.date)} {row.date === today ? " · " + ui("Today") : ""}
              </b>
              {row.scheduled ? (
                <span>
                  <Leaf size={17} aria-hidden />
                  {ui("Recovery day")}
                </span>
              ) : (
                <>
                  <span>
                    {ui("You")}
                    <b>
                      {!row.joined
                        ? "—"
                        : !row.active
                          ? ui("Rest day")
                          : (!row.future && started
                              ? num(row.steps) + " / "
                              : "") +
                            num(plan.goal) +
                            " " +
                            ui("Steps")}
                    </b>
                    {started && row.done && (
                      <Check size={18} aria-label={ui("Done")} />
                    )}
                  </span>
                  {view.partner && (
                    <span>
                      {demo ? (
                        ui("Your partner")
                      ) : (
                        <bdi>{family.partner?.name}</bdi>
                      )}
                      <b>
                        {!row.partnerJoined
                          ? "—"
                          : !row.partnerActive
                            ? ui("Rest day")
                            : ui("Goal ·") +
                              " " +
                              num(view.partner.goal) +
                              " " +
                              ui("Steps")}
                      </b>
                      {row.other && <Check size={18} aria-label={ui("Done")} />}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
          {row.joined && <Chapter index={row.i} onGo={row.i===6&&started?()=>{read(true);sheet.current?.scrollTo(0,0)}:!demo&&started&&!row.future&&row.active?()=>{close();location.hash="together"}:undefined}/>}
          {started && (
            <section className="fwCompare">
              <h3>{t.compare}</h3>
              {view.compared > 0 && view.prior !== null ? (
                [
                  [ui("Last week"), view.prior],
                  [ui("This week"), view.current],
                ].map(([name, value]) => (
                  <div className="fwMeter" key={name}>
                    <span>{name}</span>
                    <progress
                      aria-label={String(name)}
                      value={Number(value)}
                      max={view.compared}
                    />
                    <b>
                      {num(Number(value))} / {num(view.compared)}
                    </b>
                  </div>
                ))
              ) : view.compared > 0 ? (
                <p>{t.empty}</p>
              ) : null}
              <small>{t.compareNote}</small>
            </section>
          )}
          </>}
          {!demo && (
            <>
              {!started && (
                <small className="fwPrivacy">
                  <ShieldCheck aria-hidden size={19} />
                  {t.privacy}
                </small>
              )}
              {!active ? (
                <button
                  className="fwMain"
                  onClick={() => {
                    close();
                    family.open();
                  }}
                >
                  <HeartHandshake size={19} />
                  {ui("Pair with family")}
                </button>
              ) : !stored ? (
                <button
                  className="fwMain"
                  disabled={family.busy}
                  onClick={() => update(plan)}
                >
                  <HeartHandshake size={19} />
                  {invited ? t.join : t.start}
                </button>
              ) : (
                <>
                  {!view.partner && !view.finished && (
                    <p role="status">{conflict ? t.conflict : t.waiting}</p>
                  )}
                  {row.date === today && !row.scheduled && row.joined && (
                    <button
                      className="fwMain"
                      disabled={family.busy}
                      onClick={() => update(changeRest(stored, today))}
                    >
                      <Leaf size={17} />
                      {row.active ? ui("Rest today") : t.resume}
                    </button>
                  )}
                  {leaving ? (
                    <div className="fwLeave">
                      <p>{t.confirm}</p>
                      <button onClick={() => confirm(false)}>
                        {ui("Cancel")}
                      </button>
                      <button disabled={family.busy} onClick={() => update()}>
                        {t.leave}
                      </button>
                    </div>
                  ) : (
                    <div className="fwManage">
                      <button
                        disabled={family.busy}
                        onClick={() => void family.sync()}
                      >
                        <RefreshCw size={15} />
                        {ui(family.busy ? "Syncing…" : "Sync now")}
                      </button>
                      <button onClick={() => confirm(true)}>{t.leave}</button>
                    </div>
                  )}
                </>
              )}
              {error && (
                <p role="alert">
                  {ui("Preferences couldn’t be saved on this device.")}
                </p>
              )}
              {family.error && <p role="alert">{ui(family.error)}</p>}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
