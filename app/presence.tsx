"use client";
import { useState, useEffect, useRef } from "react";
import { Bell, BellOff, Footprints, Heart, AudioLines } from "lucide-react";
import { useLanguage } from "./ui";
import type { Family } from "./family";
import { crossing } from "../lib/family-report.mjs";
import labels from "../lib/family-report-copy.json";
import s from "./family-report.module.css";

export function usePartnerMotion(
  id: string | undefined,
  date: string,
  steps: number,
  goal: number | undefined,
) {
  const current = { id, date, steps, goal };
  const previous = useRef(current);
  const [pulse, change] = useState({
    moving: false,
    sequence: 0,
    event: "",
    id,
    date,
    goal,
  });
  useEffect(() => {
    const next = { id, date, steps, goal };
    const event = id && crossing(previous.current, next);
    previous.current = next;
    if (!event) {
      change((p) => ({ ...p, moving: false, event: "", id, date, goal }));
      return;
    }
    change((p) => ({
      moving: true,
      sequence: p.sequence + 1,
      event,
      id,
      date,
      goal,
    }));
    const timer = window.setTimeout(
      () => change((p) => ({ ...p, moving: false })),
      1700,
    );
    return () => clearTimeout(timer);
  }, [id, date, goal, steps]);
  return pulse.id === id && pulse.date === date && pulse.goal === goal
    ? pulse
    : { ...pulse, moving: false, event: "" };
}

export function Presence({
  family: f,
  today,
  pulse,
}: {
  family: Family;
  today: string;
  pulse: ReturnType<typeof usePartnerMotion>;
}) {
  const { language, copy: ui } = useLanguage(),
    t = labels[language as keyof typeof labels] || labels.en;
  const [since, enable] = useState<number | null>(null),
    [warn, fail] = useState(false);
  const [milestone, setMilestone] = useState("");
  const enabled = since !== null;
  const alert =
    enabled &&
    pulse.sequence > since &&
    (pulse.event === "half" || pulse.event === "finish")
      ? pulse.event
      : "";
  useEffect(() => {
    if (alert) setMilestone(alert);
  }, [alert]);
  useEffect(() => {
    if (!milestone) return;
    const timer = setTimeout(() => setMilestone(""), 10000);
    return () => clearTimeout(timer);
  }, [milestone]);
  useEffect(() => {
    if (!enabled || !pulse.event) setMilestone("");
  }, [enabled, pulse.event]);
  const shared = f.session?.playbackDay === today;
  if (!f.partner) return null;
  return (
    <aside className={s.presence} data-presence="">
      <div className={s.status}>
        <span>
          <Footprints size={16} /> {ui(" · Last sync ").replace("·", "").trim()}{" "}
          {f.synced
            ? new Date(f.synced).toLocaleTimeString(language + "-IN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })
            : "—"}
        </span>
        <button
          data-notices=""
          aria-pressed={enabled}
          onClick={() => enable(enabled ? null : pulse.sequence)}
        >
          {enabled ? <Bell size={16} /> : <BellOff size={16} />}
          {t.alerts}
        </button>
      </div>
      <div role="status" aria-live="polite">
        {enabled && milestone && (
          <div className={s.event} data-milestone={milestone}>
            <Heart size={17} fill="currentColor" />
            <span>
              <bdi>{f.partner.name}</bdi> ·{" "}
              {milestone === "finish" ? t.finish : t.half}
            </span>
          </div>
        )}
        {enabled && f.partner.playback && (
          <div className={s.event} data-playback="">
            <AudioLines size={17} />
            <span>
              <bdi>{f.partner.name}</bdi> · {t.played}
            </span>
          </div>
        )}
      </div>
      {(shared || f.canReport) && (
        <button
          data-report-playback=""
          aria-pressed={shared}
          onClick={() => fail(!f.sharePlayback(!shared))}
        >
          <AudioLines size={18} />
          {shared ? t.undo : t.tell}
        </button>
      )}
      {warn && (
        <span role="alert">
          {ui("Preferences couldn’t be saved on this device.")}
        </span>
      )}
    </aside>
  );
}
