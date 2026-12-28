"use client";
import { displayLocale, useCopy, useLanguage } from "./ui";
import besideCopy from "../lib/beside-copy.json";
import weekCopy from "../lib/family-week-copy.json";

import { guides } from "../lib/guides";
import { useEffect, useRef, useState } from "react";
import {
  HeartHandshake,
  Copy,
  ArrowUpRight,
  RefreshCw,
  LockKeyhole,
  Flower2,
  X,
  Mic,
  Send,
  ChevronRight,
  Share2,
} from "lucide-react";
import {
  device,
  profile,
  random,
  seal,
  unseal,
  parseLink,
} from "../lib/pair-client.mjs";
import { questionOpen } from "../lib/tomorrow.mjs";
import { sharedPlayback } from "../lib/family-report.mjs";
import { recentWeek, dayKey } from "../lib/walk.mjs";
import { startWeek, weekMessage } from "../lib/family-week.mjs";
import { pack, unpack } from "../lib/relay.mjs";
import { list, save, type Memory } from "../lib/archive";
import type { Days } from "./use-walk";
import type { z } from "zod";
import "./family.css";
type Device = z.infer<typeof device>;
type P = z.infer<typeof profile>;
type State = {
  status: "waiting" | "active" | "confirm";
  code?: string;
  pending?: boolean;
  expires: number;
  inbox?: string;
  profile?: string;
};
const storageKey = "amma:pair:v1";
async function api(op: string, fields: object) {
  const r = await fetch("/api/pair", {
    method: "POST",
    headers: { "x-echo-request": "family", "content-type": "application/json" },
    body: JSON.stringify({ op, ...fields }),
    signal: AbortSignal.timeout(22000),
  });
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
  return data;
}
export function useFamily(
  days: Days,
  today: string,
  total: number,
  goal: number,
  refresh: () => Promise<void>,
) {
  const [storyId, pick] = useState("");
  const [session, connect] = useState<Device | null>(null),
    [invite, setInvite] = useState<ReturnType<typeof parseLink>>(null),
    [visible, show] = useState(false),
    [status, set] = useState<State | null>(null),
    [peer, update] = useState<P | null>(null),
    [error, warn] = useState(""),
    [notice, say] = useState(""),
    [busy, working] = useState(false),
    [sentQuestion, setSentQuestion] = useState(""),
    [synced, when] = useState(0);
  const running = useRef(false),
    last = useRef(""),
    state = useRef({ days, today, total, goal, refresh });
  state.current = { days, today, total, goal, refresh };
  function remember(d: Device | null) {
    if (d) localStorage.setItem(storageKey, JSON.stringify(d));
    else localStorage.removeItem(storageKey);
    connect(d);
    last.current = "";
    set(null);
    update(null);
    say("");
    warn("");
    setSentQuestion("");
    when(0);
  }
  useEffect(() => {
    const restore = () => {
      try {
        const parsed = device.safeParse(
          JSON.parse(localStorage.getItem(storageKey) || "null"),
        );
        connect(parsed.success ? parsed.data : null);
        set(null);
        last.current = "";
        update(null);
        when(0);
      } catch {
        warn("Enable browser storage to pair.");
      }
    };
    const link = () => {
      if (!location.hash.startsWith("#pair=")) return;
      const [fragment, mode] = location.hash.split("~");
      const data = parseLink(fragment);
      history.replaceState(null, "", location.pathname);
      setInvite(data);
      if (
        data &&
        !localStorage.getItem(storageKey) &&
        Object.hasOwn(guides, mode)
      ) {
        history.replaceState(null, "", location.pathname + "#amma");
        window.dispatchEvent(new CustomEvent("amma-invite", { detail: mode }));
        show(false);
        return;
      }
      if (!data) warn("This invitation is incomplete. Ask for a new link.");
      show(true);
    };
    restore();
    link();
    const change = (e: StorageEvent) => {
      if (e.key === storageKey) restore();
    };
    window.addEventListener("storage", change);
    window.addEventListener("hashchange", link);
    return () => {
      window.removeEventListener("storage", change);
      window.removeEventListener("hashchange", link);
    };
  }, []);
  async function action(fn: () => Promise<void>, silent = false) {
    if (running.current) {
      if (!silent)
        warn("A sync is already in progress. Please retry in a moment.");
      return;
    }
    running.current = true;
    working(true);
    try {
      warn("");
      await fn();
    } catch (e) {
      const code = (e as { status?: number }).status;
      if (code === 410 && session) remember(null);
      warn(
        code
          ? (e as Error).message
          : "Couldn’t sync this walk. Check your connection and device storage, then try again.",
      );
    } finally {
      working(false);
      running.current = false;
    }
  }
  function credentials(d: Device) {
    return { token: d.token, room: d.room };
  }
  async function start(name: string) {
    await action(async () => {
      if (!name.trim() || session) return;
      localStorage.setItem("amma:check", "1");
      localStorage.removeItem("amma:check");
      const token = random(),
        ticket = invite?.invite || random(),
        key = invite?.key || random(32);
      const data = invite
        ? await api("join", { token, invite: ticket, room: invite.room })
        : await api("create", { token, invite: ticket });
      const d = device.parse({
        room: invite?.room || data.room,
        role: invite ? "guest" : "owner",
        name,
        token,
        invite: invite ? undefined : ticket,
        key,
        since: dayKey(),
      });
      remember(d);
      set(data);
      setInvite(null);
    });
  }
  async function sync(silent = false, approve = false) {
    if (!session || !state.current.today) return;
    const d = session,
      auth = credentials(d);
    await action(async () => {
      if (approve) await api("approve", auth);
      const w = state.current;
      const payload = JSON.stringify(
        profile.parse({
          name: d.name,
          goal: w.goal,
          question: d.outgoing,
          tomorrow: questionOpen(d.tomorrow, w.today) ? d.tomorrow : undefined,
          week: weekMessage(d.week, w.days, w.today),
          playbackDay: sharedPlayback(d.playbackDay, w.today),
          days: recentWeek(w.today)
            .filter((k: string) => k >= d.since)
            .map((k: string) => [k, w.days[k]?.steps || 0]),
        }),
      );
      const publish =
        (approve || status?.status === "active") && last.current !== payload;
      const s: State = await api("sync", {
        ...auth,
        ...(publish
          ? { profile: await seal(d, d.role + ":profile", payload) }
          : {}),
      });
      if (
        JSON.parse(localStorage.getItem(storageKey) || "null")?.token !==
        d.token
      )
        return;
      set(s);
      when(Date.now());
      if (publish) {
        last.current = payload;
        setSentQuestion(d.tomorrow?.id ?? "");
      }
      if (s.status !== "waiting" && d.invite) {
        const clean = { ...d, invite: undefined };
        localStorage.setItem(storageKey, JSON.stringify(clean));
        connect(clean);
      }
      const other = d.role === "owner" ? "guest" : "owner";
      if (s.profile)
        update(
          profile.parse(
            JSON.parse(await unseal(d, other + ":profile", s.profile)),
          ),
        );
      if (s.inbox) {
        const { voice } = await api("download", { ...auth, message: s.inbox });
        const file = new Blob([await unseal(d, other + ":story", voice)]);
        const current = state.current;
        const m = await unpack(
          file,
          current.total -
            Math.min(500, current.days[current.today]?.steps || 0),
        );
        if (
          !(await list()).some((x) => x.id === m.id || "relay-" + x.id === m.id)
        ) {
          await save(m);
          await current.refresh();
        }
        await api("ack", { ...auth, message: s.inbox });
        say("A voice note arrived. Find it in Relay.");
      }
    }, silent);
  }
  const tick = useRef(sync);
  tick.current = sync;
  useEffect(() => {
    if (!session || !today) return;
    const run = () => {
      if (!document.hidden) void tick.current(true);
    };
    const first = setTimeout(run, 300);
    const timer = setInterval(run, status?.status === "active" ? 20000 : 5000);
    document.addEventListener("visibilitychange", run);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, [session, today, status?.status, goal]);
  const daily = days[today]?.steps || 0;
  const reachedWeekGoal = !!session?.week && daily >= session.week.goal;
  useEffect(() => {
    if (status?.status !== "active") return;
    const id = setTimeout(() => void tick.current(true), 1200);
    return () => clearTimeout(id);
  }, [Math.floor(daily / 100), status?.status, reachedWeekGoal]);
  async function send(m: Memory) {
    if (!session || daily < 500 || m.relayStart !== undefined) return;
    await action(async () => {
      const voice = await seal(
        session,
        session.role + ":story",
        await (await pack(m)).text(),
      );
      set(await api("send", { ...credentials(session), voice }));
      say("Note sent. It will arrive when their app syncs.");
    });
  }
  function end() {
    if (session)
      void action(async () => {
        await api("leave", credentials(session));
        remember(null);
        setInvite(null);
        show(false);
      });
  }
  const partner =
    peer && session && today
      ? {
          name: peer.name,
          goal: peer.goal,
          week: peer.week,
          playback: !!sharedPlayback(peer.playbackDay, today),
          id: session.room,
          steps: recentWeek(today).map(
            (date: string) => peer.days.find(([d]) => d === date)?.[1] || 0,
          ),
        }
      : undefined;
  function changeQuestion(text?: string, dismiss = false) {
    if (!session || status?.status !== "active") return false;
    try {
      const stored = device.parse(
        JSON.parse(localStorage.getItem(storageKey) || "null"),
      );
      if (stored.token !== session.token) return false;
      const next = device.parse({
        ...stored,
        ...(dismiss
          ? { dismissed: peer?.question?.id }
          : { outgoing: text ? { text, id: random() } : undefined }),
      });
      localStorage.setItem(storageKey, JSON.stringify(next));
      connect(next);
      return true;
    } catch {
      return false;
    }
  }
  function changeTomorrow(
    change:
      | { prompt: NonNullable<Device["tomorrow"]>["prompt"] }
      | { clear: true }
      | { answered: string },
  ) {
    if (!session || !today || status?.status !== "active") return false;
    try {
      const saved = device.parse(
        JSON.parse(localStorage.getItem(storageKey) || "null"),
      );
      if (saved.token !== session.token || saved.room !== session.room)
        return false;
      const next = device.parse({
        ...saved,
        ...("answered" in change
          ? { answeredTomorrow: change.answered }
          : {
              tomorrow:
                "clear" in change
                  ? undefined
                  : {
                      id: random(),
                      asked: today,
                      prompt: change.prompt,
                    },
            }),
      });
      localStorage.setItem(storageKey, JSON.stringify(next));
      connect(next);
      return true;
    } catch {
      return false;
    }
  }
  const [played, recordPlay] = useState("");
  useEffect(() => {
    const receive = (event: Event) => {
      const value = (event as CustomEvent).detail;
      if (session && value?.room === session.room && value.date === today)
        recordPlay(session.room + today);
    };
    window.addEventListener("beside:played", receive);
    return () => window.removeEventListener("beside:played", receive);
  }, [session, today]);
  const canReport = !!session && played === session.room + today;
  function sharePlayback(enabled: boolean) {
    if (!session || !today || status?.status !== "active" || (enabled && !canReport)) return false;
    try {
      const saved = device.parse(JSON.parse(localStorage.getItem(storageKey) || "null"));
      if (saved.token !== session.token || saved.room !== session.room) return false;
      const next = device.parse({ ...saved, playbackDay: enabled ? today : undefined });
      localStorage.setItem(storageKey, JSON.stringify(next));
      connect(next);
      return true;
    } catch {
      return false;
    }
  }
  function changeWeek(week?: Device["week"]) {
    if (!session || status?.status !== "active" || running.current)
      return false;
    try {
      const saved = device.parse(
        JSON.parse(localStorage.getItem(storageKey) || "null"),
      );
      if (saved.token !== session.token || saved.room !== session.room)
        return false;
      const next = device.parse({ ...saved, week });
      localStorage.setItem(storageKey, JSON.stringify(next));
      connect(next);
      return true;
    } catch {
      return false;
    }
  }
  function close() {
    setInvite(null);
    show(false);
    say("");
  }
  return {
    visible,
    changeQuestion,
    changeTomorrow,
    sentQuestion,
    tomorrow: questionOpen(peer?.tomorrow, today) ? peer?.tomorrow : undefined,
    changeWeek,
    canReport,
    sharePlayback,
    incomingQuestion:
      peer?.question && peer.question.id !== session?.dismissed
        ? peer.question.text
        : "",
    dismissQuestion: () => changeQuestion(undefined, true),
    storyId,
    open: () => {
      pick("");
      show(true);
    },
    openStory: (id: string) => {
      pick(id);
      show(true);
    },
    close,
    session,
    partner,
    status,
    error,
    notice,
    say,
    busy,
    start,
    end,
    send,
    sync,
    invite,
    synced,
    daily,
    goal,
  };
}
export type Family = ReturnType<typeof useFamily>;
export function PairCard({
  f,
  inviteAction = false,
}: {
  f: Family;
  inviteAction?: boolean;
}) {
  const ui = useCopy();

  const p = f.partner,
    n = p?.steps[6] || 0;
  return (
    <button className="pairCard" onClick={f.open}>
      <span className="heartSeal">
        <HeartHandshake />
      </span>
      <span>
        <strong>
          {p
            ? ui("You & ") + p.name
            : f.session
              ? ui("Your family walk")
              : ui(
                  inviteAction
                    ? "Invite your walking partner"
                    : "Walk with family",
                )}
        </strong>
        <small>
          {p
            ? f.error
              ? ui("Sync paused · Open to retry")
              : f.status?.pending
                ? ui("Voice note on its way")
                : ui(f.notice) ||
                  ui("Today · ") +
                    f.daily.toLocaleString("en-IN") +
                    " + " +
                    n.toLocaleString("en-IN") +
                    ui(" steps")
            : f.session
              ? f.status?.status === "confirm"
                ? ui("Check your pairing code")
                : f.status?.status === "active"
                  ? ui("Connected · Waiting for steps")
                  : ui("Invitation pending")
              : ui("Link two phones with a private invite")}
        </small>
      </span>
      {p && (
        <span
          className="pairPetals"
          aria-label={ui("Shared 500 step milestones")}
        >
          {[f.daily, n].map((v, i) => (
            <Flower2 key={i} className={v >= 500 ? "bloomed" : ""} />
          ))}
        </span>
      )}
      <ChevronRight size={19} />
    </button>
  );
}
export function FamilySheet({
  f,
  stories,
  record,
  relay,
}: {
  f: Family;
  stories: Memory[];
  record: () => void;
  relay: () => void;
}) {
  const ui = useCopy();

  const { language } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null),
    [name, setName] = useState(""),
    [selected, choose] = useState(f.storyId),
    [consent, allow] = useState(false),
    [confirm, ask] = useState(false),
    [qr, draw] = useState("");
  const d = f.session,
    s = f.status,
    p = f.partner;
  const week = weekCopy[language as keyof typeof weekCopy] ?? weekCopy.en;
  const invited =
    !d?.week && p?.week && startWeek(p.week.start, dayKey(), f.goal);
  const link =
    d?.invite && typeof location !== "undefined"
      ? location.origin + "/#pair=" + d.room + "." + d.invite + "." + d.key
      : "";
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (link)
      void import("qrcode")
        .then((q) =>
          q.toDataURL(link, {
            width: 420,
            margin: 3,
            color: { dark: "#153f38", light: "#ffffff" },
          }),
        )
        .then(draw)
        .catch(() => draw(""));
  }, [link]);
  useEffect(() => {
    allow(false);
  }, [d?.room, s?.status]);
  const choices = stories.filter((m) => m.clip && m.relayStart === undefined);
  const picked = choices.find((m) => m.id === selected) || choices[0];
  const incoming = stories.find((m) => m.relayStart !== undefined);
  return (
    <dialog
      className="pairDialog"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!f.busy) f.close();
      }}
      aria-label={ui("Family connection")}
    >
      <div className="sheet pairing">
        <div className="bar">
          <span className="kicker">
            <LockKeyhole size={15} /> {ui("Private family walk")}
          </span>
          <button
            className="round"
            aria-label={ui("Close pairing")}
            disabled={f.busy}
            onClick={f.close}
          >
            <X />
          </button>
        </div>
        {!d ? (
          <>
            <h2>
              {f.invite ? ui("Join a family walk") : ui("Two phones, one walk")}
            </h2>
            <p>
              {f.invite
                ? ui("Check the invitation came from someone you trust.")
                : (
                    besideCopy[language as keyof typeof besideCopy] ??
                    besideCopy.en
                  ).intro}
            </p>
            <label>
              {ui("Your nickname")}
              <input
                placeholder={ui("e.g. Amma")}
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => allow(e.target.checked)}
              />
              {ui(
                "Share my nickname, goal and daily steps from today with my partner. Voice notes need separate permission.",
              )}
            </label>
            <button
              className="ink"
              disabled={f.busy || !name.trim() || !consent}
              onClick={() => f.start(name.trim())}
            >
              {f.invite ? ui("Join this walk") : ui("Create private invite")}
              <ArrowUpRight size={18} />
            </button>
            <small>
              {ui(
                "Private link · One use · 15 minutes. Compare the code together before connecting. Encrypted on this device. Use a personal browser.",
              )}
            </small>
          </>
        ) : (
          <>
            {f.invite && (
              <p>
                {ui(
                  "You’re already paired or have an open invitation. End it before joining another walk.",
                )}
              </p>
            )}
            {s?.status === "active" ? (
              <>
                <h2>{p ? ui("You & ") + p.name : ui("You’re connected")}</h2>
                <div className="pairStats">
                  {[
                    [d.name + " · " + ui("You"), f.daily, f.goal],
                    [
                      p?.name || ui("Waiting for partner"),
                      p?.steps[6],
                      p?.goal,
                    ],
                  ].map(([label, value, goal], i) => (
                    <div key={i}>
                      <strong>{label}</strong>
                      <span>
                        {typeof value === "number"
                          ? value.toLocaleString("en-IN") + " / " + goal
                          : ui("Syncing…")}
                      </span>
                      <progress
                        value={Number(value) || 0}
                        max={Number(goal) || 1500}
                      />
                    </div>
                  ))}
                </div>
                <small>
                  {ui(
                    "Today’s steps · Syncs about every 20 seconds while open.",
                  )}{" "}
                  {f.synced
                    ? ui("Last checked ") +
                      new Date(f.synced).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : ""}
                </small>
                <button
                  className="pairLink"
                  onClick={() => {
                    f.close();
                    location.hash = "family-week";
                  }}
                >
                  {invited ? week.join : week.title} <ChevronRight />
                </button>
                {incoming && (
                  <button
                    className="pairLink"
                    onClick={() => {
                      f.close();
                      relay();
                    }}
                  >
                    {ui("Open received notes")} <ChevronRight />
                  </button>
                )}
                <h3>{ui("Send a voice note")}</h3>
                {s.pending ? (
                  <p>{ui("Waiting for your partner to open the app.")}</p>
                ) : f.daily < 500 ? (
                  <p>
                    {ui("Walk")} {500 - f.daily}{" "}
                    {ui(
                      "more steps today to send. Your partner can listen once they’ve walked their 500.",
                    )}
                  </p>
                ) : picked ? (
                  <>
                    <label>
                      {ui("Saved story")}
                      <select
                        value={picked.id}
                        onChange={(e) => {
                          choose(e.target.value);
                          allow(false);
                        }}
                      >
                        {choices.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="consent">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => allow(e.target.checked)}
                      />
                      {ui(
                        "I have permission to send this recording, speaker name, transcript, translation and question. They keep a copy.",
                      )}
                    </label>
                    <button
                      className="ink"
                      disabled={!consent || f.busy}
                      onClick={() => {
                        allow(false);
                        void f.send(picked);
                      }}
                    >
                      <Send size={17} />
                      {ui("Send to partner")}
                    </button>
                  </>
                ) : (
                  <p>
                    {ui("Record a short story, save it, then send it here.")}
                  </p>
                )}
                <button
                  className="pairLink"
                  onClick={() => {
                    f.close();
                    record();
                  }}
                >
                  <Mic size={16} />
                  {ui("Record a new story")}
                </button>
                <small>
                  {ui("Pairing ends")}{" "}
                  {new Date(s.expires).toLocaleDateString(displayLocale())}.
                  Disconnect anytime. Delivered notes stay on each phone.
                </small>
              </>
            ) : s?.status === "confirm" ? (
              <>
                <h2>{ui("Same code on both phones?")}</h2>
                <p className="pairCode">{s.code}</p>
                <p>
                  {ui(
                    "Compare this code in person or on a call. Cancel if it differs.",
                  )}
                </p>
                {d.role === "owner" ? (
                  <button
                    className="ink"
                    disabled={f.busy}
                    onClick={() => {
                      allow(false);
                      void f.sync(false, true);
                    }}
                  >
                    {ui("Codes match · Connect")}
                  </button>
                ) : (
                  <small>
                    {ui("Ask your partner to confirm on their phone.")}
                  </small>
                )}
              </>
            ) : link ? (
              <>
                <h2>{ui("Invite your walking partner")}</h2>
                {qr && (
                  <img
                    src={qr}
                    width={178}
                    height={178}
                    alt={ui("Private pairing QR code")}
                  />
                )}
                <p>
                  {ui(
                    "Scan with the other phone’s camera or send the link privately.",
                  )}{" "}
                  {s &&
                    ui("Expires at ") +
                      new Date(s.expires).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      }) +
                      "."}
                </p>
                <div className="pairActions">
                  <button
                    className="ink"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(link);
                        f.say("Invitation copied.");
                      } catch {
                        f.say("Select the link below to copy.");
                      }
                    }}
                  >
                    <Copy size={17} />
                    {ui("Copy invite")}
                  </button>
                  {typeof navigator.share === "function" && (
                    <button
                      onClick={() =>
                        navigator
                          .share({ title: "Walk with Amma", url: link })
                          .catch(() => {})
                      }
                    >
                      <Share2 size={16} />
                      {ui("Share")}
                    </button>
                  )}
                </div>
                <details>
                  <summary>{ui("Invite someone in Amma mode")}</summary>
                  <p>
                    {ui(
                      "Choose a language for the simpler screen. Only share this private invitation with someone you trust. WhatsApp will receive the link if you choose it.",
                    )}
                  </p>
                  <div className="pairActions">
                    {Object.keys(guides).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={async () => {
                          const url = link + "~" + code;
                          try {
                            if (navigator.share)
                              await navigator.share({
                                title: "Walk with Amma",
                                url,
                              });
                            else {
                              await navigator.clipboard.writeText(url);
                              f.say(
                                "Private Amma mode invite copied. Paste it in your personal chat.",
                              );
                            }
                          } catch {
                            f.say("Invite not shared.");
                          }
                        }}
                      >
                        <Share2 size={15} />
                        <span lang={code} translate="no">
                          {guides[code].native}
                        </span>
                      </button>
                    ))}
                  </div>
                </details>
                <details>
                  <summary>{ui("View private link")}</summary>
                  <input
                    readOnly
                    value={link}
                    onFocus={(e) => e.target.select()}
                    aria-label={ui("Private invite link")}
                  />
                </details>
              </>
            ) : (
              <p>{ui("Checking your connection…")}</p>
            )}
            <div className="pairActions">
              <button disabled={f.busy} onClick={() => f.sync()}>
                <RefreshCw size={15} />
                {ui("Sync now")}
              </button>
              <button onClick={() => ask(!confirm)}>
                {confirm
                  ? ui("Keep connection")
                  : s?.status === "active"
                    ? ui("Disconnect")
                    : ui("Cancel pairing")}
              </button>
            </div>
            {confirm && (
              <button className="danger" disabled={f.busy} onClick={f.end}>
                {ui("End for both devices")}
              </button>
            )}
          </>
        )}
        {f.busy && !d && <small role="status">{ui("Connecting…")}</small>}
        {f.notice && <p role="status">{ui(f.notice)}</p>}
        {f.error && <p role="alert">{ui(f.error)}</p>}
      </div>
    </dialog>
  );
}
