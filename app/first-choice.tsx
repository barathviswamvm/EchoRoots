"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Footprints,
  HeartHandshake,
  Play,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { useLanguage } from "./ui";
import { useFamilyName } from "./family-name";
import { storyFor } from "../lib/family-stories";
import { storyCopy } from "../lib/story-copy";
import { welcomeCopy } from "../lib/welcome-copy";
import { homeActions } from "../lib/home-options";
import {
  cleanFamilyName,
  familyBrand,
  preferenceKey,
} from "../lib/first-choice.mjs";
import labels from "../lib/first-choice.json";
import s from "./first-choice.module.css";
export const choiceWords = (code: string) =>
  labels[code as keyof typeof labels] || labels.en;
export function FirstChoice({
  language,
  route,
  changeRoute,
  back,
  start,
  pending,
}: {
  language: string;
  route: string;
  changeRoute: (v: "walk" | "beside") => void;
  back: () => void;
  start: (v: string) => void;
  pending: boolean;
}) {
  const { copy: ui } = useLanguage(),
    { mom, save } = useFamilyName(),
    item = storyFor(language);
  const [name, edit] = useState<string | null>(null);
  const [choice, set] = useState(
    route === "beside" ? ("beside" as const) : ("walk" as const),
  );
  const [playing, play] = useState(false),
    [heard, hear] = useState(false),
    [problem, warn] = useState(false),
    [stored, persist] = useState(true),
    [ready, show] = useState(false);
  const player = useRef<HTMLAudioElement>(null),
    focus = useRef<HTMLDivElement>(null);
  const t = choiceWords(language),
    w = welcomeCopy(language),
    buttons = homeActions(language),
    options = storyCopy(language);
  useEffect(() => {
    const p = player.current;
    return () => p?.pause();
  }, []);
  useEffect(() => {
    if (ready) focus.current?.focus({ preventScroll: true });
  }, [ready]);
  if (!item) return null;
  const draft = name ?? mom,
    selected = cleanFamilyName(draft) || item.mom;
  function preview() {
    if (!ready) {
      let ok = save(selected);
      changeRoute(choice);
      try {
        localStorage.setItem(preferenceKey, choice);
        localStorage.setItem("amma:guide", language);
      } catch {
        ok = false;
      }
      persist(ok);
      show(true);
    }
    warn(false);
    const a = player.current;
    if (!a) return;
    if (!a.paused) {
      a.pause();
      return;
    }
    void a.play().catch(() => warn(true));
  }
  return (
    <div className={s.choice} data-personal-stage={ready ? "play" : "choose"}>
      <div className={s.top}>
        <button
          data-personal-back=""
          className={s.back}
          aria-label={ui("Back")}
          onClick={() => {
            if (!ready) {
              back();
              return;
            }
            player.current?.pause();
            show(false);
            hear(false);
            warn(false);
          }}
        >
          <ArrowLeft size={19} />
        </button>
        <h1 id="welcome-heading">
          {ready ? familyBrand(language, item, selected) : t[1]}
        </h1>
      </div>
      <audio
        src={item.audio}
        ref={player}
        preload="metadata"
        onPlaying={() => {
          hear(true);
          play(true);
        }}
        onPause={() => play(false)}
        onEnded={() => play(false)}
      />
      {!ready ? (
        <>
          <label className={s.name}>
            {ui("What do you call her?")}
            <input
              data-personal-name=""
              value={draft}
              maxLength={28}
              placeholder={item.mom}
              dir="auto"
              autoComplete="off"
              onFocus={(e) => e.target.select()}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <div className={s.chips}>
            {Array.from(new Set([item.mom, options.one, options.two])).map(
              (n) => (
                <button
                  key={n}
                  onClick={() => edit(n)}
                  aria-pressed={n === selected}
                >
                  {n}
                </button>
              ),
            )}
          </div>
          <fieldset>
            <legend>{t[3]}</legend>
            <div className={s.paths}>
              {(["walk", "beside"] as const).map((k) => (
                <button
                  key={k}
                  data-prefer={k}
                  onClick={() => set(k)}
                  aria-pressed={choice === k}
                >
                  {k === "walk" ? (
                    <Footprints size={18} />
                  ) : (
                    <HeartHandshake size={18} />
                  )}
                  {k === "walk" ? w.alone : w.together}
                  {choice === k && <Check size={15} />}
                </button>
              ))}
            </div>
          </fieldset>
          <button
            data-personal-play=""
            disabled={pending}
            onClick={preview}
            className={s.go}
          >
            <Play fill="currentColor" size={17} />
            {t[2]}
          </button>
          <small>
            {t[4]} · {w.sample}
          </small>
        </>
      ) : (
        <div tabIndex={-1} ref={focus} className={s.unlocked}>
          <small>
            {w.sample} · {item.title}
          </small>
          <div className={s.bars} aria-live="polite">
            <span>
              <bdi>{selected}</bdi> <b>175 / 350</b>
            </span>
            <i />
            <span>
              {ui("You")} <b>{heard ? 750 : 749} / 1,500</b>
            </span>
            <i data-heard={heard} />
          </div>
          <button
            data-replay-note=""
            className={s.replay}
            aria-pressed={playing}
            onClick={preview}
          >
            {playing ? <Volume2 size={19} /> : <RotateCcw size={18} />}
            {heard ? "50% · " + item.title : problem ? t[5] : buttons.hear}
          </button>
          {problem && (
            <p role="alert">
              {ui("Sample unavailable. Check your connection.")}
            </p>
          )}
          {heard && (
            <blockquote>“{item.words.map((v) => v.text).join(" ")}”</blockquote>
          )}
          <button
            className={s.go}
            data-preferred-start={choice}
            onClick={() => start(choice)}
          >
            {choice === "walk" ? buttons.start : buttons.together}
            <ArrowRight size={19} />
          </button>
          {!stored && (
            <small role="alert">
              {ui("Preferences couldn’t be saved on this device.")}
            </small>
          )}
          <button onClick={back} className={s.exit}>
            {buttons.explore}
          </button>
        </div>
      )}
    </div>
  );
}
