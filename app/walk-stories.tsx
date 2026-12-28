"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, useRef } from "react";
import {
  Check,
  ChevronRight,
  Footprints,
  LoaderCircle,
  Mic,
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

const ChapterPlayer = dynamic(() => import("./chapter-player"));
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
  const audio = useRef<HTMLAudioElement>(null),
    ctrl = useRef<AbortController | null>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const current = items[index];
  useEffect(() => {
    try {
      setPinned(!!localStorage.getItem("amma:challenge:v1"));
    } catch {}
    return () => {
      ctrl.current?.abort();
    };
  }, []);
  function changeStory(i: number) {
    if (i === index) return;
    audio.current?.pause();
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
          <ChapterPlayer key={current.id} audio={audio} current={current} />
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
