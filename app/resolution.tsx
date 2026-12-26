"use client";
import { displayLocale, useCopy } from "./ui";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  CalendarDays,
  ChartNoAxesColumn,
  Download,
  Leaf,
  Heart,
  Footprints,
  X,
} from "lucide-react";
import type { Days } from "./use-walk";
import { stepLengthKey, stepLength } from "../lib/fitness.mjs";
import {
  bases,
  resolutionKey,
  readResolution,
  stagesFor,
  resolution,
  storeProgress,
  weeklyReport,
  exampleReport,
} from "../lib/resolution.mjs";
import "./resolution.css";

type Partner = { id?: string; steps: number[]; name: string; goal: number };
type Props = {
  days: Days;
  today: string;
  partner?: Partner;
  goal: number;
  resting: boolean;
  onClose: () => void;
  onWorkout: () => void;
};
type Report = NonNullable<ReturnType<typeof weeklyReport>>;
type Stats = Report["current"];
const num = (n: number) => n.toLocaleString("en-IN");
const date = (key: string) =>
  new Date(key + "T12:00:00").toLocaleDateString(displayLocale(), {
    day: "numeric",
    month: "short",
  });
const weekDay = (key: string) =>
  new Date(key + "T12:00:00").toLocaleDateString(displayLocale(), {
    weekday: "short",
  });
const distance = (m: number) =>
  m < 1000 ? m + " m" : (m / 1000).toFixed(2) + " km";
const time = (s: number | null) =>
  s === null
    ? "—"
    : s < 60
      ? s + " sec"
      : Math.floor(s / 60) + "m " + (s % 60) + "s";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(resolutionKey, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(resolutionKey, notify);
  };
}
function read() {
  try {
    return localStorage.getItem(resolutionKey);
  } catch {
    return null;
  }
}
function write(raw: string | null) {
  if (raw === null) localStorage.removeItem(resolutionKey);
  else localStorage.setItem(resolutionKey, raw);
  window.dispatchEvent(new Event(resolutionKey));
}
function usePlan(
  days: Days,
  today: string,
  partner?: Partner,
  resting = false,
) {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const plan = readResolution(raw);
  const [hash, setHash] = useState({ room: "", code: "" });
  const room = partner?.id;
  useEffect(() => {
    if (!room || !window.crypto?.subtle) return;
    let active = true;
    crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(room))
      .then((buffer) => {
        const code = Array.from(new Uint8Array(buffer), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join("");
        if (active) setHash({ room, code });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [room]);
  const code = hash.room === room ? hash.code : "";
  const view = resolution(plan, days, today, resting, code, partner?.steps);
  const next =
    plan && view ? JSON.stringify(storeProgress(plan, view, code)) : null;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (next && next !== raw && read() === raw) {
      try {
        write(next);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }
  }, [raw, next]);
  return { plan, view, failed };
}

export function useResolution(
  days: Days,
  today: string,
  partner?: Partner,
  resting = false,
) {
  const { view } = usePlan(days, today, partner, resting);
  if (!view) return null;
  const { day, complete, target, shared, finished, walks } = view;
  return { day, complete, target, shared, finished, walks };
}

function Dialog({
  onClose,
  children,
  report = false,
}: {
  onClose: () => void;
  children: ReactNode;
  report?: boolean;
}) {
  const ui = useCopy();

  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      className="resSheet"
      ref={ref}
      aria-labelledby="resTitle"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="resBar">
        <span>
          {report ? (
            <ChartNoAxesColumn size={18} />
          ) : (
            <CalendarDays size={18} />
          )}
          {report ? ui("Weekly fitness report") : ui("Family resolution")}
        </span>
        <button
          onClick={onClose}
          className="round"
          aria-label={
            report ? ui("Close weekly report") : ui("Close resolution")
          }
        >
          <X />
        </button>
      </div>
      <div className="resBody">{children}</div>
    </dialog>
  );
}

export function Resolution({
  days,
  today,
  partner,
  goal,
  resting,
  onClose,
  onWorkout,
}: Props) {
  const ui = useCopy();

  const { plan, view, failed } = usePlan(days, today, partner, resting);
  const [base, setBase] = useState(goal < 500 ? 250 : 500);
  const [choice, select] = useState(0);
  const [error, setError] = useState(false);
  const [end, confirmEnd] = useState(false);
  function save(enabled: boolean) {
    try {
      write(
        enabled
          ? JSON.stringify({
              start: today,
              base,
              rests: [],
              pair: "",
              shared: [],
            })
          : null,
      );
      setError(false);
      confirmEnd(false);
      select(0);
    } catch {
      setError(true);
    }
  }
  const current = view?.calendar[view.day - 1];
  const selected = view?.calendar[(choice || view.day || 1) - 1];
  const name = partner?.name || ui("Your partner");
  return (
    <Dialog onClose={onClose}>
      {!plan || !view ? (
        <>
          <div className="resHero resStart">
            <span>{ui("30 days · 22 walks · 8 rests")}</span>
            <h2 id="resTitle">{ui("Find your rhythm")}</h2>
            <p>
              {ui("Start with one easy walk. Each week adds a few more steps.")}
            </p>
            <div className="resStairs">
              {stagesFor(base).map((value, i) => (
                <div key={i}>
                  <b>{num(value)}</b>
                  <i style={{ height: 14 + i * 8 }} />
                  <span>{i === 4 ? ui("Final 2") : ui("Wk ") + (i + 1)}</span>
                </div>
              ))}
            </div>
          </div>
          <h3>{ui("Steps per walk in week one")}</h3>
          <div className="resTabs">
            {bases.map((n) => (
              <button
                key={n}
                aria-pressed={base === n}
                onClick={() => setBase(n)}
              >
                {num(n)}
              </button>
            ))}
          </div>
          <p>
            {ui(
              "Walk at your own pace. Rest on days four and seven each week. Your usual daily goal stays the same.",
            )}
          </p>
          <button className="ink" disabled={!today} onClick={() => save(true)}>
            {ui("Start my 30 days")} <ArrowRight />
          </button>
          <div className="resNote">
            <Heart size={18} />
            <span>
              {partner
                ? ui("Start on the same day with ") +
                  name +
                  ui(" and pick the same steps to match your calendars.")
                : ui(
                    "Pair in Together and choose the same start day and steps on both phones.",
                  )}{" "}
              {ui("Earn a heart when you both reach this plan’s target.")}
            </span>
          </div>
          <small>
            {ui(
              "Each device stores its own plan and the dates you both reached the target. Sync weekly to keep shared walks.",
            )}
          </small>
        </>
      ) : (
        <>
          <div className="resHero">
            <span>
              {view.finished
                ? ui("30-day resolution")
                : date(plan.start) + " – " + date(view.calendar[29].date)}
            </span>
            <h2 id="resTitle">
              {view.finished
                ? ui("Your month in steps")
                : view.day
                  ? ui("Day ") + view.day + ui(" of 30")
                  : ui("Starting soon")}
            </h2>
            <div className="resTotals">
              <span>
                <Footprints size={17} /> {view.complete} / {view.walks}{" "}
                {ui("walks")}
              </span>
              {partner && (
                <span>
                  <Heart size={17} /> {view.shared} {ui("together")}
                </span>
              )}
            </div>
            <progress
              value={view.complete}
              max={view.walks || 1}
              aria-label={ui("Completed walking days")}
            />
            {view.finished ? (
              <p>
                {ui("You walked")}{" "}
                {num(view.calendar.reduce((n, d) => n + d.own, 0))}{" "}
                {ui("steps over 30 days.")}
              </p>
            ) : current?.rest ? (
              <p>{ui("Rest today. Your progress stays with you.")}</p>
            ) : current ? (
              <p>
                {current.done
                  ? ui("Today’s walk is complete.")
                  : num(current.target - current.own) +
                    ui(" more to reach ") +
                    num(current.target) +
                    ui(" steps.")}
                {partner &&
                  !current.together &&
                  " " + name + " · " + num(current.other || 0) + ui(" synced.")}
                {current.together && ui(" You both made it!")}
              </p>
            ) : null}
          </div>
          {current && !current.rest && !view.finished && (
            <button className="ink resGo" onClick={onWorkout}>
              {ui("Open guided walk")} <ArrowRight />
            </button>
          )}
          <div
            className="resGrid"
            role="group"
            aria-label={ui("Explore your 30-day plan")}
          >
            {view.calendar.map((d) => (
              <button
                key={d.date}
                className={
                  d.together
                    ? "resDuo"
                    : d.done
                      ? "resDone"
                      : d.rest
                        ? "resOff"
                        : d.date < today
                          ? "resPast"
                          : ""
                }
                aria-label={
                  ui("Day ") +
                  d.number +
                  ", " +
                  date(d.date) +
                  ", " +
                  (d.rest ? ui("rest") : num(d.target) + ui(" steps")) +
                  (d.together ? ui(", together") : d.done ? ui(", done") : "")
                }
                aria-pressed={d.number === selected?.number}
                aria-current={d.date === today ? "date" : undefined}
                onClick={() => select(d.number)}
              >
                {d.together ? (
                  <Heart size={16} fill="currentColor" />
                ) : d.done ? (
                  <Check size={17} />
                ) : d.rest ? (
                  <Leaf size={15} />
                ) : (
                  d.number
                )}
              </button>
            ))}
          </div>
          {selected && (
            <div className="resDay" aria-live="polite">
              <b>
                {ui("Day")} {selected.number} · {date(selected.date)}
              </b>
              <span>
                {selected.rest
                  ? ui("Recovery day")
                  : selected.date > today
                    ? num(selected.target) + ui(" steps")
                    : num(selected.own) +
                      " / " +
                      num(selected.target) +
                      ui(" steps")}
              </span>
              {selected.together && (
                <span>
                  {ui("With")} {name}
                </span>
              )}
            </div>
          )}
          <div className="resLegend">
            <span>
              <Check /> {ui("Walk")}
            </span>
            <span>
              <Leaf /> {ui("Rest")}
            </span>
            <span>
              <Heart /> {ui("Together")}
            </span>
          </div>
          <small>
            {partner
              ? ui(
                  "Sync at least weekly. Hearts show days you both reached your target on this device.",
                )
              : ui(
                  "Pair in Together to earn hearts for reaching the same target.",
                )}{" "}
            {ui("Resting in Insights can add a recovery day.")}
          </small>
          {end ? (
            <div className="resEnd">
              <p>
                {ui(
                  "Clear this calendar and its shared hearts? Daily step records will stay.",
                )}
              </p>
              <button onClick={() => confirmEnd(false)}>
                {ui("Keep plan")}
              </button>
              <button onClick={() => save(false)}>{ui("Clear plan")}</button>
            </div>
          ) : (
            <button className="resReset" onClick={() => confirmEnd(true)}>
              {view.finished ? ui("Start another month") : ui("End this plan")}
            </button>
          )}
        </>
      )}
      {(error || failed) && (
        <small role="alert">
          {ui(
            "Couldn’t save your plan. Check storage on this device and try again.",
          )}
        </small>
      )}
    </Dialog>
  );
}

type Copy = (s: string) => string;
function progress(report: Report, ui: Copy) {
  const { change, percent } = report;
  if (change === null) return ui("No earlier steps recorded for comparison");
  if (change === 0) return ui("Level with the previous 7 days");
  return (
    num(Math.abs(change)) +
    " " +
    (change > 0 ? ui("more") : ui("fewer")) +
    ui(" steps") +
    (percent ? " (" + Math.abs(percent) + "%)" : "")
  );
}
function periodLabel(s: Stats) {
  return date(s.entries[0].date) + " – " + date(s.entries[6].date);
}
function measures(s: Stats) {
  return [
    s.active + " / 7",
    distance(s.metres),
    time(s.seconds),
    s.cadence === null ? "—" : num(s.cadence),
    s.flowers + " / 7",
  ];
}
const labels = [
  "Active days",
  "Est. distance",
  "Moving time",
  "Steps / min",
  "500-step days",
];
function takeaway(s: Stats, ui: Copy) {
  return s.total
    ? weekDay(s.best.date) +
        ui(" was your biggest walk day with ") +
        num(s.best.steps) +
        ui(" steps. ") +
        (s.active < 5
          ? ui("Build on that with a short walk when you’re ready.")
          : ui("Keep your rhythm and make space for rest."))
    : ui("Start with a short walk. Each day you walk adds to this report.");
}

// Render a private, self-contained image. No partner data, fonts or other
// resources are fetched or transmitted for the export.
function download(report: Report, sample: boolean, cm: number, ui: Copy) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d")!;
  const { current, prior } = report;
  const green = "#133f37",
    cream = "#fffbef",
    lime = "#d6ed96",
    orange = "#ffac66";
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = green,
    align: CanvasTextAlign = "left",
    serif = false,
  ) {
    c.fillStyle = color;
    c.font = serif
      ? "500 " + size + "px Fraunces,serif"
      : "700 " + size + "px 'DM Sans', sans-serif";
    c.textAlign = align;
    c.fillText(
      value,
      x,
      y,
      y < 100
        ? x === 70
          ? 565
          : 345
        : y === 342 || (y > 700 && y < 1250)
          ? x === 70
            ? 423
            : 291
          : 930,
    );
  }
  c.fillStyle = cream;
  c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = green;
  c.fillRect(0, 0, 1080, 685);
  text(
    "WALK WITH AMMA     /     " +
      (sample ? ui("SAMPLE WEEK") : ui("WEEKLY REPORT")),
    70,
    87,
    28,
    lime,
  );
  text(periodLabel(current), 1008, 88, 29, cream, "right");
  text(num(current.total) + ui(" steps"), 70, 212, 97, cream, "left", true);
  text(progress(report, ui), 70, 282, 38, lime);
  text(ui("Prior 7 days  ·  ") + num(prior.total), 70, 342, 27, "#a8d2c9");
  text(
    ui("Last 7 days  ·  ") + num(current.total),
    1008,
    342,
    27,
    orange,
    "right",
  );
  const max = Math.max(
    1,
    ...[...current.entries, ...prior.entries].map((d) => d.steps),
  );
  current.entries.forEach((d, i) => {
    [prior.entries[i], d].forEach((v, j) => {
      const h = Math.max(5, (185 * v.steps) / max);
      c.fillStyle = j ? orange : "#81aaa1";
      c.beginPath();
      c.roundRect(90 + 135 * i + j * 44, 560 - h, 36, h, 9);
      c.fill();
    });
    text(weekDay(d.date), 130 + 135 * i, 616, 28, cream, "center");
  });
  text(ui("METRIC"), 70, 779, 25);
  text(periodLabel(prior), 680, 780, 28, green, "right");
  text(periodLabel(current), 1008, 780, 28, "#a33b17", "right");
  labels.forEach((label, i) => {
    const y = 860 + i * 79;
    c.fillStyle = "#dedfd5";
    c.fillRect(70, y - 55, 940, 2);
    text(ui(label), 70, y, 32);
    text(measures(prior)[i], 680, y, 35, "#557269", "right");
    text(measures(current)[i], 1008, y, 35, "#a33b17", "right");
  });
  text(
    ui("Estimated at ") +
      cm +
      ui(" cm per step. Time and pace use measured intervals."),
    70,
    1283,
    27,
  );
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download =
    "walk-with-amma-" +
    (sample ? "sample-" : "week-") +
    current.entries[6].date +
    ".png";
  link.click();
}

export function WeeklyReport({ days, today, onClose }: Props) {
  const ui = useCopy();

  const [sample, setSample] = useState(false);
  const [error, setError] = useState(false);
  const [day, pick] = useState(6);
  const [length, setLength] = useState(70);
  useEffect(() => {
    try {
      setLength(stepLength(localStorage.getItem(stepLengthKey)));
    } catch {}
  }, []);
  const cm = sample ? 70 : length;
  const report = sample ? exampleReport(today) : weeklyReport(days, today, cm);
  if (!report) return null;
  const { current, prior } = report;
  const peak = Math.max(
    1,
    ...[...current.entries, ...prior.entries].map((d) => d.steps),
  );
  return (
    <Dialog report onClose={onClose}>
      <div className="resTabs">
        <button aria-pressed={!sample} onClick={() => setSample(false)}>
          {ui("My week")}
        </button>
        <button aria-pressed={sample} onClick={() => setSample(true)}>
          {ui("Sample week")}
        </button>
      </div>
      <div className="resHero resReport">
        <span>
          {sample ? ui("Sample · ") : ""}
          {periodLabel(current)} {ui("· including today")}
        </span>
        <h2 id="resTitle">
          {num(current.total)} {ui("steps")}
        </h2>
        <p>{progress(report, ui)}</p>
        <div
          className="resChart"
          role="group"
          aria-label={ui("Explore steps by weekday")}
        >
          {current.entries.map((d, i) => (
            <button
              key={d.date}
              aria-pressed={day === i}
              onClick={() => pick(i)}
              aria-label={
                date(d.date) +
                ", " +
                num(d.steps) +
                ui(" steps, previously ") +
                num(prior.entries[i].steps)
              }
            >
              <span>
                <i
                  style={{
                    height:
                      Math.max(3, (prior.entries[i].steps / peak) * 100) + "%",
                  }}
                />
                <i
                  style={{ height: Math.max(3, (d.steps / peak) * 100) + "%" }}
                />
              </span>
              {weekDay(d.date)}
            </button>
          ))}
        </div>
        <div className="resKey" aria-live="polite">
          <span>
            {date(prior.entries[day].date)} · {num(prior.entries[day].steps)}
          </span>
          <span>
            {date(current.entries[day].date)} ·{" "}
            {num(current.entries[day].steps)}
          </span>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>{ui("Activity")}</th>
            <th>{ui("Prior 7")}</th>
            <th>{ui("Last 7")}</th>
          </tr>
        </thead>
        <tbody>
          {["Steps", ...labels].map((label, i) => (
            <tr key={label}>
              <th scope="row">{ui(label)}</th>
              <td>{i ? measures(prior)[i - 1] : num(prior.total)}</td>
              <td>{i ? measures(current)[i - 1] : num(current.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="resNote">
        <Footprints size={19} />
        <span>{takeaway(current, ui)}</span>
      </div>
      <button
        className="ink"
        onClick={() => {
          try {
            download(report, sample, cm, ui);
            setError(false);
          } catch {
            setError(true);
          }
        }}
      >
        <Download /> {ui("Download")} {sample ? ui("sample") : ui("report")}{" "}
        {ui("· PNG")}
      </button>
      {error && (
        <small role="alert">
          {ui(
            "This browser couldn’t save the image. Try a screenshot instead.",
          )}
        </small>
      )}
      <small>
        {sample
          ? ui("Fictional example.")
          : ui(
              "Only steps recorded here count. Untracked days show zero.",
            )}{" "}
        {ui("Estimate uses")} {cm} {ui("cm per step. Timing covers")}{" "}
        {current.measured} {ui("of")} {current.active}{" "}
        {ui("active days this week and")} {prior.measured} {ui("of")}{" "}
        {prior.active} {ui("previously. A dash means no measured intervals.")}
      </small>
    </Dialog>
  );
}
