"use client";
import { displayLocale, useCopy, useLanguage } from "./ui";

import { useState, useEffect, useRef, type RefObject } from "react";
import { type z } from "zod";
import {
  CloudSun,
  Copy,
  Download,
  Footprints,
  Goal,
  Heart,
  LockKeyhole,
  MapPin,
  Mic,
  Pause,
  RefreshCw,
  Send,
  Square,
  Users,
  X,
} from "lucide-react";
import { type Family, PairCard } from "./family";
import { random, seal, unseal } from "../lib/pair-client.mjs";
import {
  member,
  runner,
  meeting,
  marathon,
  stops,
  circleLink,
} from "../lib/group.mjs";
import { wave } from "../lib/audio";
import "./together.css";
import Generations, { type Trail, type Action } from "./generations";
import { journey, recordDay } from "../lib/generations.mjs";
import { GoalSheet, useTraining } from "./fitness";
import type { Days } from "./use-walk";
import { Presence, usePartnerMotion } from "./presence";
import { guides } from "../lib/guides";
import { CaptionEditor, type Caption } from "./paired-caption";
import { useBeside, VoicePath } from "./beside";
import Tomorrow, { tomorrowCopy } from "./tomorrow";
import { tomorrowPoint } from "../lib/tomorrow.mjs";
import { storyFor } from "../lib/family-stories";
import {
  packMarker,
  placeMarker,
  progress,
  threshold,
} from "../lib/beside.mjs";

type Runner = z.infer<typeof runner>;
type Person = z.infer<typeof member>;
type Props = {
  family: Family;
  today: string;
  days: Days;
  onGoal: (n: number) => void;
  active: boolean;
  onWalk: () => void;
  notice?: string;
};
const storage = "amma:marathon:v1";
const fmt = (n: number) => n.toLocaleString("en-IN");
async function api(op: string, fields: object) {
  const r = await fetch("/api/group", {
    method: "POST",
    headers: { "x-echo-request": "family", "content-type": "application/json" },
    body: JSON.stringify({ op, ...fields }),
    signal: AbortSignal.timeout(18000),
  });
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
  return data;
}

function Walker({ reverse, moving }: { reverse?: boolean; moving: boolean }) {
  return (
    <g transform={reverse ? "scale(-1 1)" : ""}>
      <g className={moving ? "ttWalk" : ""}>
        <path
          d="M-3 -26L-7 -13L-15 -5M2 -26L11 -3"
          fill="none"
          stroke="#4d3530"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M-5 -46Q-15 -42 -17 -25M2 -47L8 -33L18 -39"
          fill="none"
          stroke="#7d462f"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M-6 -47Q1 -55 7 -46L8 -34L11 -16Q2 -11 -14 -18L-8 -36Z"
          fill={reverse ? "#116c65" : "#bc371e"}
        />
        <path
          d="M-7 -44L8 -35L12 -25L-8 -39Z"
          fill={reverse ? "#99d2bd" : "#ffba51"}
        />
        <circle cy="-55" r="8" fill="#88432b" />
        <path d="M-7 -49Q-13 -67 5 -63L9 -58Q0 -59 -4 -49" fill="#2f2926" />
        <circle cx="-9" cy="-55" r="5" fill="#2f2926" />
        <circle cx="-7" cy="-51" r="2.8" fill="#fff5ce" />
      </g>
    </g>
  );
}
function Landscape({
  steps,
  other,
  active,
  moving,
  refArt,
}: {
  steps: number;
  other: number;
  active: boolean;
  moving: boolean;
  refArt: RefObject<SVGSVGElement | null>;
}) {
  const ui = useCopy();

  const [a, b] = meeting(steps, other);
  const met = a === 1 && b === 1;
  return (
    <svg
      ref={refArt}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 640 300"
      width="640"
      height="300"
      role="img"
      aria-label={ui(
        "Two walkers approach a banyan tree on a riverside trail.",
      )}
      className="ttArt"
    >
      <defs>
        <linearGradient id="ttSky" x2="0" y2="1">
          <stop stopColor="#edb879" />
          <stop offset=".57" stopColor="#ffe6ab" />
          <stop offset="1" stopColor="#fff6d5" />
        </linearGradient>
        <linearGradient id="ttRiver" x2="0" y2="1">
          <stop stopColor="#fdc679" />
          <stop offset="1" stopColor="#619488" />
        </linearGradient>
        <linearGradient id="ttTree" x2=".4" y2="1">
          <stop stopColor="#70995a" />
          <stop offset="1" stopColor="#164a3e" />
        </linearGradient>
      </defs>
      <path d="M0 0H640V300H0Z" fill="url(#ttSky)" />
      <circle cx="464" cy="86" r="55" fill="#fff6b8" opacity=".3" />
      <circle cx="464" cy="86" r="40" fill="#fff5cc" />
      <path
        d="M0 104Q107 64 195 144Q261 99 351 140Q422 156 521 122Q610 86 640 102V183H0"
        fill="#d49963"
      />
      <path
        d="M0 123Q91 91 197 165Q292 162 438 174Q512 108 640 117V180H0"
        fill="#76926d"
      />
      <path d="M0 175H640V235H0Z" fill="url(#ttRiver)" />
      {Array.from({ length: 31 }, (_, i) => (
        <path
          key={i}
          d={
            "M" +
            ((i * 79) % 620) +
            " " +
            (178 + ((i * 13) % 46)) +
            "h" +
            ((i % 4) * 12 + 10)
          }
          stroke="#fff1ba"
          strokeWidth="2"
          opacity=".65"
        />
      ))}
      <g className="ttBird" fill="none" stroke="#75432d" strokeWidth="2">
        <path d="M122 66q8 -3 12 3q4 -9 14 -8M152 80q6 -3 10 3q3 -8 12 -8M94 47q5 -3 9 3q3 -7 11 -7" />
      </g>
      <g fill="#31594b">
        <path d="M0 146L55 158L82 152L115 167L158 173L0 175ZM482 175L559 154L640 145V175Z" />
        {[18, 65, 563, 607].map((x, i) => (
          <g
            key={x}
            transform={
              "translate(" +
              x +
              " " +
              (169 - (i % 2) * 5) +
              ") scale(" +
              (i % 2 ? 0.72 : 1) +
              ")"
            }
          >
            <path d="M-5 0 Q6 -44 0 -90Q11 -60 4 0" />
            <path d="M0 -85Q-31 -116 -48 -76Q-24 -94 0 -85Q-31 -87 -33 -53Q-13 -78 0 -85Q-14 -125 16 -126Q4 -103 0 -85Q32 -123 47 -82Q27 -101 0 -85Q35 -94 31 -58Q17 -78 0 -85" />
          </g>
        ))}
      </g>
      <path d="M0 190Q180 217 305 198T640 194V300H0Z" fill="#7d9a4e" />
      <path
        d="M0 225Q265 204 316 213Q480 224 640 219L640 278Q438 247 337 253Q65 260 0 271Z"
        fill="#edbf7b"
      />
      <path
        d="M0 258Q251 221 640 244"
        fill="none"
        strokeWidth="5"
        stroke="#ffdc93"
        strokeDasharray="26 9 83 4"
      />
      <g fill="#62402e">
        <path d="M287 216Q320 199 304 127L247 88L269 85L317 122L330 72L332 119L385 90L381 105Q329 126 329 161Q331 211 355 215Q324 209 287 216" />
        {[218, 238, 249, 277, 293, 348, 369, 382, 409].map((x, i) => (
          <path
            key={x}
            d={"M" + x + " 80v" + (67 + (i % 4) * 13)}
            stroke="#664930"
            strokeWidth={i % 2 ? 4 : 2}
          />
        ))}
      </g>
      <g fill="url(#ttTree)">
        {[
          [225, 91, 58, 33],
          [274, 72, 58, 52],
          [362, 69, 65, 45],
          [409, 90, 54, 38],
          [329, 47, 60, 35],
          [315, 90, 79, 47],
          [259, 105, 47, 28],
          [375, 101, 50, 33],
        ].map(([x, y, w, h], i) => (
          <ellipse key={i} cx={x} cy={y} rx={w} ry={h} />
        ))}
      </g>
      {Array.from({ length: 62 }, (_, i) => (
        <ellipse
          key={i}
          cx={194 + ((i * 113) % 250)}
          cy={
            91 -
            ((i * 19) %
              Math.max(15, 66 - Math.abs(((i * 113) % 250) - 125) * 0.4))
          }
          rx="4"
          ry="2"
          fill="#d6c565"
          opacity=".51"
        />
      ))}
      {[
        [a, 0],
        [b, 1],
      ].map(([p, i]) => (
        <g
          key={i}
          className="ttPosition"
          transform={
            "translate(" +
            (i ? 590 - 245 * p : 50 + 245 * p) +
            " " +
            (247 - p * 11) +
            ")"
          }
        >
          <ellipse rx="21" ry="4" fill="#654023" opacity=".27" />
          <Walker reverse={!!i} moving={(i ? moving : active) && p < 1} />
        </g>
      ))}
      <path
        fill="#315c43"
        d="M0 256Q43 231 89 274Q142 255 163 294Q213 274 259 300H0ZM640 241Q569 234 549 277Q482 251 446 300H640Z"
      />
      {Array.from({ length: 32 }, (_, i) => (
        <circle
          key={i}
          cx={i % 2 ? 635 - i * 4 : i * 4}
          cy={265 + ((i * 13) % 18) + i * 0.55}
          r={(i % 3) + 2}
          fill={i % 3 ? "#ffdf98" : "#ef743d"}
        />
      ))}
      {met && (
        <g className="ttMet">
          <circle cx="320" cy="156" r="22" fill="#fff6dc" />
          <path
            d="M320 169C291 149 316 139 320 151C327 137 345 153 320 169"
            fill="#c84728"
          />
        </g>
      )}
    </svg>
  );
}
async function postcard(svg: SVGSVGElement, caption: string, steps: string) {
  const art = new Image();
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    }),
  );
  try {
    art.src = url;
    await art.decode();
    const c = document.createElement("canvas");
    c.width = 1440;
    c.height = 1040;
    const g = c.getContext("2d")!;
    g.scale(2, 2);
    g.fillStyle = "#fff6df";
    g.fillRect(0, 0, 720, 520);
    g.drawImage(art, 40, 40, 640, 300);
    g.fillStyle = "#153f38";
    g.font = "500 34px Fraunces, Georgia";
    g.fillText(caption, 40, 397, 640);
    g.font = "18px sans-serif";
    g.fillText(steps, 40, 438, 640);
    g.fillStyle = "#a64321";
    g.font = "bold 14px sans-serif";
    g.fillText(
      "WALK WITH AMMA     •     " +
        new Date().toLocaleDateString("en-IN", { dateStyle: "long" }),
      40,
      481,
    );
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = "our-banyan-walk.png";
    a.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Cheers({
  workout,
  reply,
  otherEditing,
  onAnswer,
  onEditing,
  session,
  name,
  beside,
}: {
  reply?: { question: NonNullable<Family["tomorrow"]>; delivered: () => void };
  otherEditing?: boolean;
  onAnswer?: (id: string) => void;
  onEditing?: (editing: boolean) => void;
  workout?: { onPlaying: (v: boolean) => void; onDraft: (v: boolean) => void };
  beside?: {
    daily: number;
    target: number;
    today: string;
    active: boolean;
    otherGoal: number;
  };
  session: NonNullable<Family["session"]>;
  name: string;
}) {
  const ui = useCopy();

  const text = useBeside();
  const { language } = useLanguage();
  const tomorrow = tomorrowCopy(language);
  const [later, delay] = useState(false);
  const [point, mark] = useState<ReturnType<typeof placeMarker> | null>(null);
  const [draft, setDraft] = useState(""),
    [received, setReceived] = useState(""),
    [recording, record] = useState(false),
    [loading, busy] = useState(false),
    [notice, tell] = useState(""),
    [stamp, seen] = useState(0);
  const own = useRef<MediaRecorder | null>(null),
    timer = useRef(0),
    alive = useRef(true);
  const auth = { room: session.room, token: session.token };
  const [caption, updateCaption] = useState<Caption | null>(null);
  const [latestCaption, rememberCaption] = useState<Caption | null>(null);
  const [translating, translate] = useState(false);
  const editing = recording || loading || !!draft;
  function clearDraft() {
    setDraft("");
    updateCaption(null);
    translate(false);
  }
  const setEditing = workout?.onDraft ?? onEditing;
  useEffect(() => () => onEditing?.(false), [onEditing]);
  useEffect(() => {
    setEditing?.(editing);
  }, [editing, setEditing]);
  useEffect(() => {
    alive.current = true;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const data = await api("live", auth);
        if (alive.current) seen(data.created);
      } catch {
        /* the paired walk shows connectivity errors */
      }
    };
    if (!beside) void refresh();
    const t = beside ? undefined : setInterval(refresh, 10000);
    const stop = () => {
      if (document.hidden && own.current?.state === "recording")
        own.current.stop();
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      alive.current = false;
      clearInterval(t);
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", stop);
      own.current?.stream.getTracks().forEach((x) => x.stop());
    };
  }, [session.room]);
  useEffect(() => setReceived(""), [stamp]);
  async function begin() {
    tell("");
    busy(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mic = new MediaRecorder(stream),
        chunks: Blob[] = [];
      own.current = mic;
      mic.ondataavailable = (e) => chunks.push(e.data);
      mic.onstop = async () => {
        mic.stream.getTracks().forEach((t) => t.stop());
        clearTimeout(timer.current);
        record(false);
        if (!alive.current) return;
        busy(true);
        try {
          const data = await wave(new Blob(chunks, { type: mic.mimeType }));
          if (data.size > 205000) throw Error();
          const bytes = new Uint8Array(await data.arrayBuffer());
          let str = "";
          for (let i = 0; i < bytes.length; i += 16384)
            str += String.fromCharCode(...bytes.subarray(i, i + 16384));
          setDraft(btoa(str));
        } catch {
          tell("Try again with a few clear words.");
        } finally {
          busy(false);
        }
      };
      if (reply) mark(tomorrowPoint(reply.question));
      else if (beside)
        mark(placeMarker(beside.today, beside.daily, beside.target, false));
      mic.start();
      record(true);
      timer.current = window.setTimeout(() => {
        if (mic.state === "recording") mic.stop();
      }, 5000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      tell("Allow microphone access to record your cheer.");
    } finally {
      busy(false);
    }
  }
  async function send() {
    if (translating) return;
    busy(true);
    tell("");
    try {
      if (beside && point) {
        const at = reply
          ? tomorrowPoint(reply.question)
          : placeMarker(point.from, point.count, point.goal, later);
        const envelope = await packMarker(
          session,
          random(),
          at,
          draft,
          caption,
        );
        await api("mark", { ...auth, ...envelope });
        clearDraft();
        if (reply) reply.delivered();
        tell(reply ? tomorrow.ready : text.sent);
        delay(false);
        return;
      }
      const voice = await seal(session, "cheer:" + session.role, draft);
      await api("cheer", { ...auth, voice });
      setDraft("");
      tell("Cheer sent. It stays available for up to a day.");
    } catch {
      tell("Couldn’t send. Try again.");
    } finally {
      busy(false);
    }
  }
  async function load() {
    busy(true);
    tell("");
    try {
      const data = await api("listen", auth);
      const clip = await unseal(
        session,
        "cheer:" + (session.role === "owner" ? "guest" : "owner"),
        data.voice,
      );
      if (!clip.startsWith("UklGR") || !/^[A-Za-z0-9+/]+=*$/.test(clip))
        throw Error();
      setReceived(clip);
    } catch {
      tell("This cheer is unavailable.");
    } finally {
      busy(false);
    }
  }
  return (
    <div className="ttCheers" data-tomorrow-reply={reply ? true : undefined}>
      {reply ? (
        <p>{beside?.active ? ui("Pause walk") : tomorrow.voice}</p>
      ) : beside ? (
        <>
          {!workout && <h3>{text.here}</h3>}
          <VoicePath
            onLanguageSwap={rememberCaption}
            session={session}
            name={name}
            api={api}
            target={beside.target}
            today={beside.today}
            steps={beside.daily}
            active={beside.active}
            quiet={editing || !!otherEditing}
            onAnswer={onAnswer}
            onPlaying={workout?.onPlaying}
          />
          {!draft && (!workout || !beside.active) && (
            <p>{beside.daily ? text.hint : text.start}</p>
          )}
        </>
      ) : (
        <>
          <h3>{ui("A little encouragement")}</h3>
          <p>
            {ui("Record up to five seconds for")} {name}
            {ui(
              ". Your encrypted cheer replaces the last one and expires in 24 hours.",
            )}
          </p>
        </>
      )}
      {stamp > 0 &&
        !recording &&
        (!received ? (
          <button className="ttQuiet" onClick={load} disabled={loading}>
            <Heart />
            {ui("Open")} {name}
            {ui("’s cheer")}
          </button>
        ) : (
          <audio
            controls
            aria-label={ui("Partner’s cheer")}
            src={"data:audio/wav;base64," + received}
          />
        ))}
      {workout && beside?.active ? null : draft ? (
        <>
          <audio
            aria-label={ui(reply ? "Preview the voice" : "Preview your cheer")}
            controls
            src={"data:audio/wav;base64," + draft}
          />
          {beside && point && (
            <>
              <div className="bmDraft">
                {Math.floor((100 * point.count) / point.goal)}% · {name} ·{" "}
                {fmt(threshold(point, beside.otherGoal))} {ui("steps")}
              </div>
              {!reply && (
                <label className="bmTomorrow">
                  <input
                    type="checkbox"
                    checked={later}
                    onChange={(e) => delay(e.target.checked)}
                  />
                  {text.later}
                </label>
              )}
              <small>{text.private}</small>
              <CaptionEditor
                draft={draft}
                update={updateCaption}
                busy={translating}
                start={translate}
                locked={loading}
                reply={latestCaption}
              />
            </>
          )}
          <div className="ttRow">
            <button
              className="ttMain"
              onClick={send}
              disabled={loading || translating}
            >
              <Send />
              {beside ? text.send : ui("Send cheer")}
              {caption && " · " + guides[caption.to].native + " ✓"}
            </button>
            <button className="ttQuiet" onClick={clearDraft} disabled={loading}>
              {ui("Discard")}
            </button>
          </div>
        </>
      ) : (
        <button
          disabled={
            loading ||
            !!otherEditing ||
            (!!beside &&
              !recording &&
              ((!reply && beside.daily < 1) || beside.active))
          }
          className="ttQuiet"
          onClick={() => (recording ? own.current?.stop() : begin())}
        >
          {recording ? (
            <>
              <Square />
              {ui("Stop recording")}
            </>
          ) : (
            <>
              <Mic />
              {reply
                ? tomorrow.reply
                : beside
                  ? text.record +
                    " · " +
                    Math.floor(100 * progress(beside.daily, beside.target)) +
                    "%"
                  : ui("Record a cheer")}
            </>
          )}
        </button>
      )}
      {notice && <p role="status">{ui(notice || "")}</p>}
    </div>
  );
}

export function GroupWalk({
  total,
  today,
  days,
  onGoal,
}: Pick<Props, "today" | "days" | "onGoal"> & { total: number }) {
  const settings = useTraining(today, onGoal);
  return (
    <div className="ttTogether">
      <Race total={total} today={today} days={days} settings={settings} />
    </div>
  );
}

function Race({
  total,
  today,
  days,
  settings,
}: Pick<Props, "today" | "days"> & {
  total: number;
  settings: ReturnType<typeof useTraining>;
}) {
  const [trails, setTrails] = useState<Trail[]>([]);
  const [mine, own] = useState(-1);
  const ui = useCopy();

  const [session, set] = useState<Runner | null>(null),
    [invite, inv] = useState<ReturnType<typeof circleLink>>(null);
  const [people, update] = useState<Person[]>([]),
    [link, setLink] = useState(""),
    [notice, tell] = useState(""),
    [busy, work] = useState(false),
    [name, label] = useState(""),
    [ok, allow] = useState(false),
    [confirm, ask] = useState(false),
    [open, show] = useState(false),
    [last, at] = useState(0);
  const running = useRef(false),
    sent = useRef(-1),
    pending = useRef(0);
  useEffect(() => {
    function restore() {
      try {
        const result = runner.safeParse(
          JSON.parse(localStorage.getItem(storage) || "null"),
        );
        set(result.success ? result.data : null);
      } catch {
        tell("Enable browser storage to join.");
      }
      update([]);
      setTrails([]);
      own(-1);
      setLink("");
      sent.current = -1;
      at(0);
    }
    function hash() {
      if (!location.hash.startsWith("#circle=")) return;
      const data = circleLink(location.hash);
      inv(data);
      show(true);
      allow(false);
      label("");
      if (!data) tell("Check the invite or ask for another.");
      history.replaceState(history.state, "", "#generations");
      requestAnimationFrame(() =>
        document.getElementById("marathon")?.scrollIntoView({ block: "start" }),
      );
    }
    function changed(e: StorageEvent) {
      if (e.key === storage) restore();
    }
    restore();
    hash();
    window.addEventListener("hashchange", hash);
    window.addEventListener("storage", changed);
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("storage", changed);
    };
  }, []);
  function clear() {
    localStorage.removeItem(storage);
    set(null);
    update([]);
    setTrails([]);
    own(-1);
    setLink("");
    sent.current = -1;
    at(0);
    ask(false);
    allow(false);
    label("");
    show(false);
  }
  async function run(
    op: "join" | "host" | "sync" | "invite" | "leave",
    quiet = false,
    action?: Action,
  ) {
    if (running.current) return;
    running.current = true;
    work(true);
    if (!quiet) tell("");
    try {
      const start = op === "join" || op === "host";
      if (start) {
        if (!ok || !name.trim() || session) return;
        localStorage.setItem("amma:check", "1");
        localStorage.removeItem("amma:check");
      }
      const s = session || {
        name: name.trim(),
        token: random(),
        key: invite?.key || random(32),
        owner: !invite,
        start: total,
        room: invite?.room || "",
        expires: 0,
      };
      // The server assigns the room id on creation. Bind profiles to the unique
      // circle key and purpose, which are available before the id is returned.
      const box = { room: "circle", key: s.key };
      const steps = Math.max(0, total - s.start);
      const publish = start || (op === "sync" && sent.current !== steps);
      const ticket =
        op === "invite" ? random() : op === "join" ? invite?.invite : undefined;
      let sealedJourney: string | null | undefined;
      if (op === "sync" && mine >= 0) {
        const previous = trails[mine];
        if (action === "leave") sealedJourney = null;
        else if (settings.plan && today && (previous || action === "join")) {
          const next = recordDay(
            previous,
            today,
            settings.plan,
            days,
            action === "heart",
          );
          if (JSON.stringify(previous) !== JSON.stringify(next))
            sealedJourney = await seal(
              box,
              "generations",
              JSON.stringify(next),
            );
        }
      }
      const result = await api(op, {
        journey: sealedJourney,
        joinJourney: action === "join" ? true : undefined,
        room: s.room || undefined,
        token: s.token,
        invite: ticket,
        profile: publish
          ? await seal(box, "progress", JSON.stringify({ name: s.name, steps }))
          : undefined,
      });
      if (op === "leave") {
        clear();
        tell("Marathon closed on this device.");
        return;
      }
      if (start) {
        const d = runner.parse({
          ...s,
          room: result.room || s.room,
          expires: result.expires,
        });
        localStorage.setItem(storage, JSON.stringify(d));
        set(d);
        inv(null);
        allow(false);
        show(false);
      }
      if (
        JSON.parse(localStorage.getItem(storage) || "null")?.token !== s.token
      )
        return;
      if (publish) sent.current = steps;
      if (op === "invite") {
        setLink(
          location.origin + "/#circle=" + [s.room, ticket, s.key].join("."),
        );
        pending.current = result.until;
      }
      if (
        !result.until ||
        Date.now() >= result.until ||
        pending.current !== result.until
      )
        setLink("");
      const members: Person[] = await Promise.all(
        result.profiles.map(async (value: string) =>
          member.parse(JSON.parse(await unseal(box, "progress", value))),
        ),
      );
      const paths = await Promise.all(
        (result.journeys || []).map(async (value: string | null) => {
          if (!value) return null;
          try {
            return journey.parse(
              JSON.parse(await unseal(box, "generations", value)),
            );
          } catch {
            // A damaged optional week must not break marathon profiles.
            return null;
          }
        }),
      );
      if (
        JSON.parse(localStorage.getItem(storage) || "null")?.token !== s.token
      )
        return;
      setTrails(paths);
      own(result.mine ?? 0);
      update(members);
      at(Date.now());
      if (quiet) tell((old) => (old.startsWith("Sync paused") ? "" : old));
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (session && (status === 410 || status === 403)) clear();
      tell(
        quiet
          ? "Sync paused. Refresh to try again."
          : status
            ? (e as Error).message
            : "Couldn’t sync. Check your connection and storage.",
      );
    } finally {
      running.current = false;
      work(false);
    }
  }
  const ref = useRef(run);
  ref.current = run;
  useEffect(() => {
    if (!session) return;
    function tick() {
      if (!document.hidden) void ref.current("sync", true);
    }
    tick();
    const timer = setInterval(tick, 20000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [session]);
  useEffect(() => {
    if (!session || !trails[mine] || !today || !settings.plan) return;
    const expected = recordDay(trails[mine], today, settings.plan, days);
    if (JSON.stringify(trails[mine]) !== JSON.stringify(expected))
      void ref.current("sync", true);
    // Step changes use the existing 20s polling interval.
  }, [session, mine, trails, today, settings.plan]);
  const { steps, km, progress, stop } = marathon(people);
  return (
    <div className="gnRail">
      <Generations
        today={today}
        people={people}
        trails={trails}
        mine={mine}
        busy={busy || !settings.plan}
        session={!!session}
        action={(a) => void run("sync", false, a)}
        start={() => {
          show(true);
          requestAnimationFrame(() =>
            document
              .getElementById("marathon")
              ?.scrollIntoView({ block: "start" }),
          );
        }}
        rest={() => {
          if (settings.plan) {
            settings.save({
              ...settings.plan,
              rest: settings.resting ? "" : today,
            });
            window.dispatchEvent(new Event("amma-plan-change"));
          }
        }}
      />
      <section className="ttRace" id="marathon">
        <div className="ttLabel">
          <Users /> {ui("Family marathon")}
        </div>
        <h2>{ui("Along the Coromandel")}</h2>
        <p>
          {session
            ? ui("One virtual marathon, shared by your family.")
            : ui(
                "Invite up to seven more walkers. Travel from Marina Beach to Kovalam over 30 days. Every step moves the whole family.",
              )}
        </p>
        <div className="ttCoast">
          <div>
            <strong>{km.toFixed(2)}</strong> / 42.195 km
          </div>
          <svg viewBox="0 0 328 90" aria-hidden="true">
            <path
              fill="#b9d6bc"
              d="M0 0h328v49Q260 29 217 54T105 47Q63 31 0 61Z"
            />
            <path
              fill="#75b1a2"
              d="M0 70Q66 38 105 56T217 64Q279 38 328 62V90H0Z"
            />
            <path
              fill="none"
              d="M14 47Q58 23 113 38T214 43Q256 18 314 35"
              strokeDasharray="3 5"
              stroke="#15453a"
              strokeWidth="2"
            />
            {[14, 113, 214, 314].map((x, i) => (
              <circle
                key={i}
                cx={x}
                cy={[47, 38, 43, 35][i]}
                r="6"
                stroke="#134437"
                strokeWidth="2"
                fill={stop >= i ? "#15453a" : "#fff9df"}
              />
            ))}
            <g
              transform={
                "translate(" +
                (14 + progress * 300) +
                " " +
                (progress < 0.34
                  ? 46 - progress * 31
                  : progress < 0.67
                    ? 37 + (progress - 0.34) * 18
                    : 43 - (progress - 0.67) * 30) +
                ")"
              }
            >
              <circle r="11" fill="#ba431e" stroke="#fff6de" strokeWidth="3" />
              <path
                d="M-4 0h8m-3 -3 3 3 -3 3"
                stroke="white"
                strokeWidth="2"
                fill="none"
              />
            </g>
          </svg>
          <div className="ttStops">
            {stops.map((s, i) => (
              <span key={s} aria-current={i === stop ? "step" : undefined}>
                {s}
              </span>
            ))}
          </div>
        </div>
        <small>
          {ui("Virtual course · 0.7 m per step · No location tracking")}
        </small>
        {session ? (
          <>
            {invite && (
              <p role="alert">
                {ui(
                  "You’re already in a marathon. Leave it before joining another.",
                )}
              </p>
            )}
            <div className="ttCrew">
              <b>
                {fmt(steps)} {ui("shared steps")}
              </b>
              {people.map((p, i) => (
                <div key={i}>
                  <span>{p.name}</span>
                  <strong>{fmt(p.steps)}</strong>
                </div>
              ))}
            </div>
            {progress === 1 && <h3>{ui("We reached Kovalam together!")}</h3>}
            <p>
              {ui("Ends")}{" "}
              {new Date(session.expires).toLocaleDateString(displayLocale())}{" "}
              {ui("· Updates here every 20s")}
              {last
                ? ui(" · Last sync ") +
                  new Date(last).toLocaleTimeString("en-GB")
                : ""}
            </p>
            {session.owner &&
              people.length < 8 &&
              (!link ? (
                <button
                  className="ttMain"
                  disabled={busy}
                  onClick={() => run("invite")}
                >
                  <Users />
                  {ui("Invite a walker")}
                </button>
              ) : (
                <>
                  <label>
                    {ui("One-use private invite · 15 minutes")}
                    <input
                      aria-label={ui("Marathon invite link")}
                      readOnly
                      value={link}
                      onFocus={(e) => e.target.select()}
                    />
                  </label>
                  <div className="ttRow">
                    <button
                      className="ttMain"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(link);
                          tell(
                            "Link copied. Share only with someone you trust.",
                          );
                        } catch {
                          tell("Select and copy the link above.");
                        }
                      }}
                    >
                      <Copy />
                      {ui("Copy link")}
                    </button>
                    <button
                      className="ttQuiet"
                      disabled={busy}
                      onClick={() => run("invite")}
                    >
                      {ui("Replace link")}
                    </button>
                  </div>
                </>
              ))}
            {confirm ? (
              <>
                <p>
                  {session.owner
                    ? ui(
                        "End this marathon for everyone and delete its progress?",
                      )
                    : ui("Leave and remove your steps from the family total?")}
                </p>
                <div className="ttRow">
                  <button className="ttQuiet" onClick={() => ask(false)}>
                    {ui("Cancel")}
                  </button>
                  <button
                    className="ttQuiet"
                    onClick={() => run("leave")}
                    disabled={busy}
                  >
                    {session.owner
                      ? ui("End for everyone")
                      : ui("Leave marathon")}
                  </button>
                </div>
              </>
            ) : (
              <div className="ttRow">
                <button
                  className="ttQuiet"
                  disabled={busy}
                  onClick={() => run("sync")}
                >
                  <RefreshCw />
                  {ui("Refresh steps")}
                </button>
                <button className="ttQuiet" onClick={() => ask(true)}>
                  {session.owner ? ui("End marathon") : ui("Leave")}
                </button>
              </div>
            )}
          </>
        ) : !open ? (
          <button className="ttMain" onClick={() => show(true)}>
            <Goal />
            {ui("Start a family marathon")}
          </button>
        ) : (
          <>
            <label>
              {ui("Nickname")}
              <input
                maxLength={24}
                placeholder={ui("e.g. Paati")}
                value={name}
                onChange={(e) => label(e.target.value)}
              />
            </label>
            <label className="ttPermit">
              <input
                type="checkbox"
                checked={ok}
                onChange={(e) => allow(e.target.checked)}
              />
              {ui(
                "Share my nickname and steps since joining with all marathon members. The host can invite others. Only share links with people you trust.",
              )}
            </label>
            <div className="ttRow">
              <button
                className="ttMain"
                disabled={!ok || !name.trim() || busy}
                onClick={() => run(invite ? "join" : "host")}
              >
                <LockKeyhole />
                {invite
                  ? ui("Join family marathon")
                  : ui("Create private marathon")}
              </button>
              <button
                className="ttQuiet"
                disabled={busy}
                onClick={() => {
                  show(false);
                  inv(null);
                  allow(false);
                }}
              >
                {ui("Cancel")}
              </button>
            </div>
          </>
        )}
        {notice && <p role="status">{ui(notice || "")}</p>}
      </section>
    </div>
  );
}

export default function Together({
  family: f,
  today,
  days,
  onGoal,
  active,
  onWalk,
  notice,
}: Props) {
  const ui = useCopy();

  const settings = useTraining(today, onGoal);
  const text = useBeside();
  const { language } = useLanguage();
  const sample = storyFor(language);
  const [classic, toggle] = useState(false),
    [preview, tryIt] = useState(false);
  const demo = preview && !f.session && !classic && !!sample;
  const [live, go] = useState(false),
    [error, warn] = useState("");
  const [answerId, setAnswer] = useState("");
  const [replyEditing, editReply] = useState(false);
  const [noteEditing, editNote] = useState(false);
  const art = useRef<SVGSVGElement>(null);
  const partner = f.partner,
    other = partner?.steps[6] || 0;
  const target = classic ? 500 : demo ? 1500 : settings.plan?.goal || f.goal;
  const otherTarget = classic ? 500 : demo ? 350 : partner?.goal || 500;
  const left = demo ? 750 : f.daily,
    right = demo ? 175 : other;
  const a = progress(left, target),
    b = progress(right, otherTarget);
  const met = a === 1 && b === 1;
  const person = partner?.name || (demo ? sample.mom : ui("Your partner"));
  const pulse = usePartnerMotion(partner?.id, today, other, partner?.goal);
  const sync = useRef(f.sync);
  sync.current = f.sync;
  useEffect(() => {
    if (!partner?.id) {
      go(false);
      return;
    }
    if (!live && !active) return;
    const run = () => {
      if (!document.hidden) void sync.current(true);
    };
    run();
    const timer = setInterval(run, 5000);
    return () => clearInterval(timer);
  }, [partner?.id, live, active]);
  return (
    <div className="ttTogether">
      <section className="ttDuo">
        <div className="bmTabs">
          <button aria-pressed={!classic} onClick={() => toggle(false)}>
            {text.goals}
          </button>
          <button
            aria-pressed={classic}
            onClick={() => {
              toggle(true);
              tryIt(false);
            }}
          >
            500 {ui("steps")}
          </button>
        </div>
        <h2>
          {met
            ? ui("We made it together!")
            : classic
              ? ui("Meet under the banyan")
              : text.name}
        </h2>
        <p>
          {classic
            ? partner
              ? ui("Walk 500 steps each today. Your walkers meet in the shade.")
              : ui(
                  "Pair two phones, take 500 steps each and meet at the tree. Walk at the same time or whenever you’re free.",
                )
            : text.intro}
        </p>
        {!partner && <PairCard f={f} inviteAction />}
        {!classic && !demo && (
          <Tomorrow
            family={f}
            today={today}
            answerId={answerId}
            target={target}
            reply={
              partner &&
              f.session &&
              f.tomorrow && (
                <Cheers
                  key={f.session.room + f.tomorrow.id}
                  session={f.session}
                  name={partner.name}
                  beside={{
                    target,
                    daily: f.daily,
                    today,
                    active,
                    otherGoal: otherTarget,
                  }}
                  otherEditing={noteEditing}
                  onEditing={editReply}
                  reply={{
                    question: f.tomorrow,
                    delivered: () =>
                      f.changeTomorrow({ answered: f.tomorrow!.id }),
                  }}
                />
              )
            }
          />
        )}
        <div className="bmScene">
          <Landscape
            steps={500 * a}
            other={500 * b}
            active={active}
            moving={!classic && pulse.moving}
            refArt={art}
          />
          {!classic && (
            <span>
              <Heart size={14} fill="#aa3c1b" />
              {text.pace}
            </span>
          )}
        </div>
        <div className="ttPair">
          <div>
            {ui("You")}
            <strong>
              {fmt(left)} / {fmt(target)}
            </strong>
            <div className="bmBar">
              <i style={{ width: 100 * a + "%" }} />
            </div>
            {Math.floor(100 * a)}%
          </div>
          <Heart fill={met ? "#b6411b" : "none"} />
          <div>
            {person}
            <strong>
              {partner || demo
                ? fmt(right) + " / " + fmt(otherTarget)
                : ui("Waiting to pair")}
            </strong>
            {(partner || demo) && (
              <>
                <div className="bmBar">
                  <i style={{ width: 100 * b + "%" }} />
                </div>
                {Math.floor(100 * b)}%
              </>
            )}
          </div>
        </div>
        {partner && !classic && (
          <Presence
            key={partner.id + today}
            family={f}
            today={today}
            pulse={pulse}
          />
        )}
        {demo && (
          <div className="bmDemo">
            <strong>
              {sample.mom} · {sample.title}
            </strong>
            <audio
              autoPlay
              controls
              src={sample.audio}
              aria-label={sample.title}
            />
            <small>
              {ui("Simulated steps · Fictional voices · Nothing saved")}
            </small>
          </div>
        )}
        {!classic && (
          <div className="bmOptions">
            {!demo && (
              <button onClick={() => settings.edit(true)}>
                <Goal size={16} />
                {ui("Edit goal")}
              </button>
            )}
            {!f.session && sample && (
              <button onClick={() => tryIt(!demo)}>
                <Heart size={16} />
                {demo ? ui("Exit demo") : text.demo}
              </button>
            )}
          </div>
        )}
        {settings.editing && (
          <GoalSheet
            days={days}
            today={today}
            goal={target}
            saveGoal={settings.saveGoal}
            onClose={() => settings.edit(false)}
          />
        )}
        {settings.saveError && (
          <p role="alert">{ui("Enable browser storage to pair.")}</p>
        )}
        {partner && (
          <>
            {!classic && !active && (
              <button
                className="ttMain fwGuided"
                onClick={() => {
                  location.hash = "workout";
                }}
              >
                <Footprints size={18} />
                {ui("Guided workout")} · {partner.name}
              </button>
            )}
            <div className="ttRow">
              <button className="ttMain" onClick={onWalk}>
                {active ? (
                  <>
                    <Pause />
                    {ui("Pause walk")}
                  </>
                ) : (
                  <>
                    <Footprints />
                    {ui("Walk together")}
                  </>
                )}
              </button>
              <button
                className="ttQuiet"
                aria-pressed={live || active}
                disabled={active}
                onClick={() => go(!live)}
              >
                <RefreshCw />
                {live || active ? ui("Live sync on") : ui("Join live sync")}
              </button>
            </div>
            <p>
              {active || live
                ? ui(
                    "Updates every 5s. Both walkers should keep this screen open.",
                  )
                : ui("Join live sync on both phones to watch each other move.")}
            </p>
            {(notice || f.error) && (
              <p role="status">{ui(notice || "") || ui(f.error || "")}</p>
            )}
            {met && (
              <>
                <button
                  className="ttQuiet"
                  onClick={() => {
                    if (art.current)
                      postcard(
                        art.current,
                        ui("Our walk together"),
                        fmt(f.daily + other) +
                          " " +
                          ui("steps • Two walkers, one banyan tree"),
                      ).catch(() => warn("Couldn’t download. Try again."));
                  }}
                >
                  <Download />
                  {ui("Download our postcard")}
                </button>
                {error && <p role="status">{ui(error)}</p>}
              </>
            )}
          </>
        )}
        {partner && f.session && (
          <Cheers
            key={f.session.room + String(classic)}
            otherEditing={replyEditing}
            onAnswer={setAnswer}
            onEditing={editNote}
            beside={
              classic
                ? undefined
                : {
                    target,
                    daily: f.daily,
                    today,
                    active,
                    otherGoal: otherTarget,
                  }
            }
            session={f.session}
            name={partner.name}
          />
        )}
        {partner && <PairCard f={f} />}
      </section>
    </div>
  );
}
