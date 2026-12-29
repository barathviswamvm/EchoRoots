"use client";
import { useEffect, useRef, useState } from "react";
import { AudioLines, LockKeyhole, Play, Volume2 } from "lucide-react";
import { useLanguage } from "./ui";
import labels from "../lib/beside-copy.json";
import { available, threshold, readMarker, readNote } from "../lib/beside.mjs";
import type { Family } from "./family";
import { NoteCaption, type Caption } from "./paired-caption";
import { tomorrowCopy } from "./tomorrow";

export function useBeside() {
  const { language } = useLanguage();
  return labels[language as keyof typeof labels] ?? labels.en;
}

type Device = NonNullable<Family["session"]>;
type Row = Awaited<ReturnType<typeof readMarker>>;
type Api = (op: string, fields: object) => Promise<any>;

export function VoicePath({
  onLanguageSwap,
  onPlaying,
  onAnswer,
  session,
  today,
  steps,
  target,
  active,
  quiet,
  name,
  api,
}: {
  onLanguageSwap?: (value: Caption | null) => void;
  onPlaying?: (value: boolean) => void;
  onAnswer?: (id: string) => void;
  session: Device;
  today: string;
  steps: number;
  target: number;
  active: boolean;
  quiet: boolean;
  name: string;
  api: Api;
}) {
  const { copy: ui, language } = useLanguage(),
    text = useBeside();
  const [rows, update] = useState<Row[]>([]),
    [auto, select] = useState(false),
    [error, warn] = useState(false);
  const [open, show] = useState(""),
    [busy, loading] = useState(false);
  const [lastText, setLastText] = useState<{
    id: string;
    caption: Caption;
  } | null>(null);
  const audio = useRef<HTMLAudioElement>(null),
    played = useRef(new Set<string>()),
    manual = useRef(false);
  const live = useRef(false);
  useEffect(() => {
    const player = audio.current;
    return () => {
      player?.pause();
      onPlaying?.(false);
    };
  }, [onPlaying]);
  const answered =
    rows.find((row) => row.reply && row.reply === session.tomorrow?.id)
      ?.reply ?? "";
  useEffect(() => {
    onAnswer?.(answered);
  }, [onAnswer, answered]);
  const activeRows = rows.filter((x) => available(x, today, steps, target));
  const chosen = activeRows.find((row) => row.id === open);
  const visible =
    lastText && activeRows.some((row) => row.id === lastText.id)
      ? lastText
      : null;
  useEffect(() => {
    if (lastText && !visible) setLastText(null);
    onLanguageSwap?.(visible?.caption ?? null);
  }, [lastText, visible, onLanguageSwap]);
  const latest = useRef({ activeRows, active, quiet, auto });
  latest.current = { activeRows, active, quiet, auto };
  useEffect(() => {
    if (!rows.length) return;
    const expires = Math.min(...rows.map((row) => row.expires));
    const timer = window.setTimeout(
      () =>
        update((current) => current.filter((row) => row.expires > Date.now())),
      Math.max(0, expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [rows]);
  useEffect(() => {
    let cancelled = false,
      running = false;
    live.current = true;
    const refresh = async () => {
      if (document.hidden || running) return;
      running = true;
      try {
        const data = await api("markers", {
          room: session.room,
          token: session.token,
        });
        const list: Row[] = await Promise.all(
          data.rows.map((r: unknown) => readMarker(session, r)),
        );
        if (!cancelled) {
          update(list.sort((a, b) => a.count / a.goal - b.count / b.goal));
          warn(false);
        }
      } catch {
        if (!cancelled) {
          warn(true);
          update([]);
        }
      } finally {
        running = false;
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, active ? 5000 : 6500);
    const visibility = () => {
      if (document.hidden) audio.current?.pause();
      else void refresh();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelled = true;
      live.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [session, api, active]);
  async function play(id: string, clicked: boolean) {
    if (!audio.current || busy || quiet || document.hidden) return;
    const player = audio.current;
    loading(true);
    warn(false);
    manual.current = clicked;
    played.current.add(id);
    try {
      // Recheck membership and expiry on every replay. A previously
      // unlocked note must not survive disconnect through a browser cache.
      const { voice } = await api("hear", {
        room: session.room,
        token: session.token,
        message: id,
      });
      const { clip, caption } = await readNote(session, id, voice);
      const now = latest.current;
      if (
        !live.current ||
        document.hidden ||
        now.quiet ||
        (!clicked && (!now.active || !now.auto)) ||
        !now.activeRows.some((row) => row.id === id && row.expires > Date.now())
      )
        return;
      onPlaying?.(true);
      setLastText(caption ? { id, caption } : null);
      show(id);
      player.src = "data:audio/wav;base64," + clip;
      await player.play().catch(() => {
        onPlaying?.(false);
        manual.current = true;
        select(false);
      });
    } catch {
      warn(true);
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    const player = audio.current;
    if (!chosen || quiet || (!manual.current && (!auto || !active))) {
      player?.pause();
      if (player?.paused && open && !chosen) onPlaying?.(false);
      if (!chosen && open) {
        show("");
        player?.removeAttribute("src");
        player?.load();
      }
    }
    if (
      !auto ||
      !active ||
      busy ||
      quiet ||
      document.hidden ||
      (open && !player?.ended)
    )
      return;
    if (
      Array.from(document.querySelectorAll("audio, video")).some(
        (el) => !(el as HTMLMediaElement).paused,
      )
    )
      return;
    const next = activeRows.find((x) => !played.current.has(x.id));
    if (next) void play(next.id, false);
  });
  return (
    <div className="bmInbox">
      <label>
        <Volume2 size={18} />
        {text.auto}
        <input
          type="checkbox"
          checked={auto}
          onChange={(e) => select(e.target.checked)}
        />
      </label>
      {rows.map((row) => {
        const ready = available(row, today, steps, target);
        return (
          <button
            type="button"
            className="bmPin"
            data-tomorrow-answer={
              row.reply && row.reply === session.tomorrow?.id ? true : undefined
            }
            key={row.id}
            disabled={!ready || busy || quiet}
            onClick={() => void play(row.id, true)}
          >
            {ready ? <Play /> : <LockKeyhole />}
            <span>
              <strong>
                {row.reply ? tomorrowCopy(language).title + " · " : ""}
                {name} · {Math.floor((100 * row.count) / row.goal)}%
              </strong>
              <small>
                {today < row.from ? text.later + " · " : ""}
                {threshold(row, target).toLocaleString("en-IN")} {ui("steps")}
              </small>
            </span>
            {ready ? <b>{text.unlocked}</b> : <AudioLines />}
          </button>
        );
      })}
      <audio
        aria-label={name + " · " + text.here}
        controls
        ref={audio}
        hidden={!chosen}
        onPlay={() => onPlaying?.(true)}
        onPause={() => onPlaying?.(false)}
        onError={() => onPlaying?.(false)}
        onPlaying={() => {
          if (!chosen) return;
          window.dispatchEvent(
            new CustomEvent("beside:heard", {
              detail: threshold(chosen, target),
            }),
          );
          // Local event only. No playback data is published by the player.
          window.dispatchEvent(
            new CustomEvent("beside:played", {
              detail: { room: session.room, date: today },
            }),
          );
        }}
        onEnded={(event) => {
          onPlaying?.(false);
          event.currentTarget.removeAttribute("src");
          event.currentTarget.load();
          show("");
        }}
      />
      {visible && <NoteCaption caption={visible.caption} />}
      {error && (
        <small role="status">
          {ui(
            "Couldn’t sync this walk. Check your connection and device storage, then try again.",
          )}
        </small>
      )}
    </div>
  );
}
