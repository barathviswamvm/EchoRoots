"use client";
import { useEffect, useState, useRef } from "react";
import {
  AudioLines,
  Check,
  ChevronRight,
  Footprints,
  Headphones,
  LoaderCircle,
  Mic,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import Proof, { operations, type ProofItem } from "./proof";
import { queueFor } from "../lib/family-stories";
import { storyCopy } from "../lib/story-copy";
import { guides } from "../lib/guides";
import { useFamilyName } from "./family-name";
import { useLanguage } from "./ui";
import "./walk-stories.css";

type Options = {
  close: () => void;
  total: number;
  record: (text: string) => void;
  onPin: () => void;
  preview: () => void;
};
type Card = { title: string; notice: string; question: string };
export default function WalkStories(props: Options) {
  const ref = useRef<HTMLDialogElement>(null);
  const { language, change, copy: ui } = useLanguage();
  const { brand } = useFamilyName();
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="ws"
      aria-labelledby="wsHeading"
      onCancel={props.close}
    >
      <div className="wsHead">
        <span translate="no">{brand}</span>
        <select
          aria-label={ui("Change app language")}
          value={language}
          onChange={(e) => change(e.target.value)}
        >
          {Object.entries(guides).map(([id, g]) => (
            <option key={id} lang={id} value={id}>
              {g.native}
            </option>
          ))}
        </select>
        <button onClick={props.close} aria-label={ui("Close")}>
          <X size={21} />
        </button>
      </div>
      <StoryBook {...props} key={language} />
    </dialog>
  );
}
function StoryBook({ total, record, onPin, preview }: Options) {
  const { language, copy: ui } = useLanguage();
  const labels = storyCopy(language),
    items = queueFor(language);
  const [index, choose] = useState(0),
    [pair, setPair] = useState([0, 1]),
    [busy, setBusy] = useState(false);
  const [failed, error] = useState(""),
    [card, show] = useState<Card | null>(null);
  const [proof, setProof] = useState<ProofItem[]>([]);
  const [pinned, setPinned] = useState(false);
  const [part, select] = useState<number | null>(null),
    [playing, play] = useState(false);
  const [progress, tick] = useState(0);
  const audio = useRef<HTMLAudioElement>(null),
    until = useRef(0),
    ctrl = useRef<AbortController | null>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const current = items[index],
    words = current.words;
  const ranges = [
    [0, current.seconds],
    [0, words[current.firstEnd].end],
    [words[current.firstEnd + 1].start, current.seconds],
  ];
  useEffect(() => {
    const a = audio.current!;
    try {
      setPinned(!!localStorage.getItem("amma:challenge:v1"));
    } catch {}
    const quiet = () => {
      if (document.hidden) a.pause();
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      a.pause();
      ctrl.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    let frame: number;
    const step = () => {
      const a = audio.current;
      if (!a) return;
      tick(a.currentTime);
      if (a.currentTime >= until.current) {
        a.pause();
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  function listen(which: number) {
    const a = audio.current!;
    a.pause();
    error("");
    if (part === which && playing) return;
    const [from, end] = ranges[which];
    until.current = Math.min(current.seconds, end + 0.09);
    select(which);
    tick(from);
    a.currentTime = Math.max(0, from - 0.06);
    void a.play().catch((e) => {
      if (e.name !== "AbortError")
        error(ui("Some audio is unavailable. Captions are on."));
    });
  }
  function changeStory(i: number) {
    if (i === index) return;
    audio.current?.pause();
    play(false);
    select(null);
    tick(0);
    choose(i);
    error("");
  }
  async function plan() {
    audio.current?.pause();
    error("");
    setBusy(true);
    const signal = (ctrl.current = new AbortController()).signal;
    try {
      const stories = pair.map((i) => items[i].id);
      const answer = await fetch("/api/cowork", {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          "x-echo-request": "story",
        },
        body: JSON.stringify({ stories }),
      });
      if (!answer.ok) throw Error();
      const result = await answer.json();
      if (
        !result.card ||
        result.language !== language ||
        stories.join() !== result.stories.join()
      )
        throw Error();
      setProof(operations(answer));
      show(result.card);
      requestAnimationFrame(() =>
        anchor.current?.scrollIntoView({ block: "nearest" }),
      );
    } catch {
      if (!signal.aborted) error("Cowork · " + labels.retry);
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  function pin() {
    if (!card) return;
    try {
      localStorage.setItem(
        "amma:challenge:v1",
        JSON.stringify({ ...card, lang: language, start: total }),
      );
    } catch {
      error(ui("Storage unavailable. Changes only apply to this page."));
      return;
    }
    window.dispatchEvent(new Event("walk-pin"));
    onPin();
    requestAnimationFrame(() =>
      document.querySelector(".dailyGame")?.scrollIntoView({ block: "center" }),
    );
  }
  return (
    <div className="wsBody">
      <h2 id="wsHeading">{labels.home}</h2>
      <div className="wsShelf">
        {items.map((s, i) => (
          <button
            key={s.id}
            aria-pressed={index === i}
            onClick={() => changeStory(i)}
          >
            <small>
              {(i + 1) * 500} {ui("steps")}
            </small>
            <strong>{s.title}</strong>
          </button>
        ))}
      </div>
      <div className="wsGrid">
        <div className="wsListen">
          <audio
            ref={audio}
            src={current.audio}
            preload="auto"
            onPlaying={() => play(true)}
            onPause={() => play(false)}
            onEnded={() => {
              play(false);
              tick(current.seconds);
            }}
          />
          <div className="wsPlayer">
            <button
              title={labels.listen}
              aria-label={labels.listen}
              onClick={() => listen(0)}
            >
              {playing && part === 0 ? <Pause /> : <Play fill="currentColor" />}
            </button>
            <div>
              <b>
                <Headphones size={15} />
                {ui("Fictional voice")} · {Math.ceil(current.seconds)} s
              </b>
              <span className="wsWave" aria-hidden>
                {current.peaks
                  .filter((_, i) => i % 2 === 0)
                  .map((h, i) => (
                    <i
                      key={i}
                      style={{
                        height: 10 + h * 89 + "%",
                        backgroundColor:
                          i / 56 < progress / current.seconds
                            ? "#af4d22"
                            : "#407d69",
                      }}
                    />
                  ))}
              </span>
            </div>
          </div>
          <p className="wsWords" translate="no">
            {words.map((w, i) => (
              <span
                key={i}
                data-on={playing && w.start <= progress && progress < w.end}
                data-in={
                  part === 1
                    ? i <= current.firstEnd
                    : part === 2
                      ? i > current.firstEnd
                      : false
                }
              >
                {w.text}{" "}
              </span>
            ))}
          </p>
          {[current.q1, current.q2].map((q, i) => (
            <button
              key={q}
              className="wsAsk"
              aria-pressed={part === i + 1}
              onClick={() => listen(i + 1)}
            >
              {part === i + 1 && playing ? (
                <Pause size={18} />
              ) : (
                <AudioLines size={18} />
              )}
              <span>{q}</span>
              <small>
                {ranges[i + 1][0].toFixed(1)}–{ranges[i + 1][1].toFixed(1)}s
              </small>
            </button>
          ))}
          <button
            className="wsReflect"
            onClick={() => record(current.question)}
          >
            <Mic size={17} />
            {ui("Record a reflection")}
          </button>
        </div>
        <div className="wsPlan">
          <b>
            <Sparkles size={18} /> Sarvam Cowork
          </b>
          <h3>{labels.pair}</h3>
          <div className="wsChoices">
            {items.map((s, i) => (
              <button
                key={s.id}
                disabled={busy}
                aria-pressed={pair.includes(i)}
                onClick={() => {
                  setPair(
                    pair.includes(i)
                      ? pair.filter((j) => i !== j)
                      : [...pair, i].slice(-2),
                  );
                  show(null);
                  error("");
                }}
              >
                <span>{pair.includes(i) && <Check size={14} />}</span>
                {s.title}
              </button>
            ))}
          </div>
          <small>{labels.consent}</small>
          {!card ? (
            <button
              onClick={plan}
              disabled={busy || pair.length !== 2}
              className="wsAction"
            >
              {busy ? (
                <LoaderCircle className="wsSpin" />
              ) : (
                <Footprints size={20} />
              )}
              {labels.plan} · 500 {ui("steps")}
            </button>
          ) : (
            <div ref={anchor} className="wsResult" aria-live="polite">
              <strong>{card.title}</strong>
              <p>{card.notice}</p>
              <small>
                {ui("Question")} · {ui("After 500 steps")}
              </small>
              <Proof items={proof} />
              <button className="wsAction" onClick={pin}>
                {pinned ? ui("Replace my challenge") : ui("Pin to Today")}{" "}
                <ChevronRight size={17} />
              </button>
            </div>
          )}
          {failed && <p role="alert">{failed}</p>}
        </div>
      </div>
      <button className="wsDemo" onClick={preview}>
        <Footprints size={18} />
        {guides[language].demo}
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
