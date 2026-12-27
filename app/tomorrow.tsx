"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Footprints,
  LockKeyhole,
  MessageCircleHeart,
  Play,
  Send,
  Sunrise,
  X,
} from "lucide-react";
import type { Family } from "./family";
import { useLanguage } from "./ui";
import { storyFor } from "../lib/family-stories";
import { questionOpen, questionText, tomorrowPoint } from "../lib/tomorrow.mjs";
import labels from "../lib/tomorrow-copy.json";
import s from "./tomorrow.module.css";

export function tomorrowCopy(language: string) {
  return labels[language as keyof typeof labels] ?? labels.en;
}

const topics = ["dream", "street", "joy", "own"] as const;

function Preview({ language }: { language: string }) {
  const sample = storyFor(language);
  const { copy: ui } = useLanguage();
  const t = tomorrowCopy(language);
  const [started, setStarted] = useState(false);
  const [opened, setOpened] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = audio.current;
    return () => el?.pause();
  }, [started]);
  if (!sample) return null;
  if (!started)
    return (
      <button
        className={s.go}
        data-tomorrow-demo
        type="button"
        onClick={() => setStarted(true)}
      >
        <Play size={17} />
        {ui("Try demo")}
      </button>
    );
  return (
    <div data-tomorrow-preview>
      <small>{ui("Simulated steps · Fictional voices · Nothing saved")}</small>
      <blockquote>{sample.q1}</blockquote>
      <div className={s.progress}>
        <Footprints size={17} />
        {opened ? 50 : 49} / 100 {ui("steps")}
        <span>
          <i style={{ width: opened ? "50%" : "49%" }} />
        </span>
        {opened ? <Check size={17} /> : <LockKeyhole size={15} />}
      </div>
      {!opened && (
        <button
          type="button"
          className={s.go}
          data-tomorrow-open
          onClick={() => {
            setOpened(true);
            void audio.current?.play().catch(() => {});
          }}
        >
          <Footprints size={17} />
          {t.step}
        </button>
      )}
      <audio
        ref={audio}
        src={sample.ask1}
        controls
        hidden={!opened}
        preload="none"
        aria-label={sample.mom}
      />
      {opened && (
        <div className={s.answer} aria-live="polite">
          {sample.words
            .slice(0, sample.firstEnd + 1)
            .map((w) => w.text)
            .join(" ")}
        </div>
      )}
      <button
        className={s.text}
        type="button"
        onClick={() => {
          setStarted(false);
          setOpened(false);
        }}
      >
        {ui("Exit demo")}
      </button>
    </div>
  );
}

export default function Tomorrow({
  family: f,
  today,
  target,
  answerId,
  reply,
}: {
  family: Family;
  today: string;
  target: number;
  answerId: string;
  reply?: ReactNode;
}) {
  const { language, copy: ui } = useLanguage();
  const t = tomorrowCopy(language);
  const id = useId();
  const shell = useRef<HTMLDivElement>(null);
  const [expanded, expand] = useState(false);
  const [topic, choose] = useState<(typeof topics)[number]>("dream");
  const [custom, type] = useState("");
  const [error, warn] = useState(false);
  const outgoing = questionOpen(f.session?.tomorrow, today)
    ? f.session?.tomorrow
    : undefined;
  const incoming = f.tomorrow;
  const answered = !!incoming && incoming.id === f.session?.answeredTomorrow;
  const paired = !!(f.partner && f.session && f.status?.status === "active");

  useEffect(() => {
    function launch() {
      expand(true);
      window.requestAnimationFrame(() =>
        shell.current?.scrollIntoView({ block: "start" }),
      );
    }
    try {
      if (sessionStorage.getItem("amma:open-tomorrow") === "1") {
        sessionStorage.removeItem("amma:open-tomorrow");
        launch();
      }
    } catch {}
    window.addEventListener("amma:tomorrow", launch);
    return () => window.removeEventListener("amma:tomorrow", launch);
  }, []);
  useEffect(() => {
    if (incoming && !answered) expand(true);
  }, [incoming?.id, answered]);

  return (
    <div className={s.card} ref={shell} data-tomorrow lang={language}>
      <button
        type="button"
        className={s.heading}
        aria-controls={id}
        aria-expanded={expanded}
        data-tomorrow-toggle
        onClick={() => expand(!expanded)}
      >
        <span className={s.icon}>
          {incoming && !answered ? <MessageCircleHeart /> : <Sunrise />}
        </span>
        <span>
          {t.title}
          {incoming && !answered && (
            <small>
              {f.partner?.name} · {ui("Record reply")}
            </small>
          )}
        </span>
        {expanded ? <ChevronDown size={19} /> : <ChevronRight size={19} />}
      </button>
      <div hidden={!expanded} id={id}>
        {expanded && (
          <div className={s.content}>
            {paired && incoming && (
              <div className={s.received}>
                <small>
                  {f.partner?.name} · {tomorrowPoint(incoming).from} · 50%
                </small>
                <blockquote>{questionText(incoming, t)}</blockquote>
                {answered ? (
                  <div className={s.answer} role="status">
                    <Check size={16} />
                    {t.ready}
                  </div>
                ) : (
                  reply
                )}
              </div>
            )}
            <p>{t.intro}</p>
            {paired ? (
              outgoing ? (
                <div>
                  <small>
                    {ui("Your question")} · {tomorrowPoint(outgoing).from}
                  </small>
                  <blockquote>{questionText(outgoing, t)}</blockquote>
                  {answerId === outgoing.id && (
                    <button
                      className={s.go}
                      type="button"
                      onClick={() => {
                        const note = document.querySelector<HTMLButtonElement>(
                          ".ttDuo [data-tomorrow-answer]",
                        );
                        note?.scrollIntoView({ block: "center" });
                        if (note && !note.disabled) {
                          note.focus({ preventScroll: true });
                          note.click();
                        }
                      }}
                    >
                      {today >= tomorrowPoint(outgoing).from &&
                      f.daily >= Math.ceil(target / 2) ? (
                        <Play size={16} />
                      ) : (
                        <LockKeyhole size={16} />
                      )}
                      {t.answer} ·{" "}
                      {Math.ceil(target / 2).toLocaleString("en-IN")}{" "}
                      {ui("steps")}
                    </button>
                  )}
                  <div role="status" className={s.answer}>
                    <LockKeyhole size={15} />
                    {f.sentQuestion === outgoing.id
                      ? t.sent
                      : ui("Queued for sync")}
                  </div>
                  {f.sentQuestion !== outgoing.id && (
                    <button
                      type="button"
                      className={s.text}
                      disabled={f.busy}
                      onClick={() => void f.sync()}
                    >
                      {ui("Sync now")}
                    </button>
                  )}
                  <button
                    className={s.text}
                    type="button"
                    onClick={() => warn(!f.changeTomorrow({ clear: true }))}
                  >
                    <X size={15} />
                    {ui("Clear question")}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const prompt =
                      topic === "own" ? { text: custom.trim() } : { topic };
                    const ok = f.changeTomorrow({ prompt });
                    warn(!ok);
                    if (ok) type("");
                  }}
                >
                  <div
                    role="group"
                    aria-label={ui("Your question")}
                    className={s.choices}
                  >
                    {topics.map((x) => (
                      <button
                        key={x}
                        type="button"
                        data-question={x}
                        aria-pressed={topic === x}
                        onClick={() => {
                          choose(x);
                          warn(false);
                        }}
                      >
                        <span>{topic === x ? <Check size={14} /> : null}</span>
                        {t[x]}
                      </button>
                    ))}
                  </div>
                  {topic === "own" && (
                    <label className={s.custom}>
                      {ui("Your question")}
                      <textarea
                        maxLength={96}
                        required
                        value={custom}
                        onChange={(e) => type(e.target.value)}
                      />
                      <small>{custom.length} / 96</small>
                    </label>
                  )}
                  <small>{t.language}</small>
                  <button
                    className={s.go}
                    type="submit"
                    data-tomorrow-send
                    disabled={topic === "own" && custom.trim().length < 2}
                  >
                    <Send size={16} />
                    {ui("Send question")} · {f.partner?.name}
                  </button>
                </form>
              )
            ) : (
              <>
                <Preview key={language} language={language} />
                <button type="button" className={s.text} onClick={f.open}>
                  <LockKeyhole size={14} />
                  {ui("Link two phones with a private invite")}
                </button>
              </>
            )}
            {error && (
              <small role="alert">
                {ui("Could not save the question. Check the connection.")}
              </small>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
