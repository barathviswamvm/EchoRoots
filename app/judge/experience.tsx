"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  HeartHandshake,
  Headphones,
  LockKeyhole,
  Languages,
  Play,
  Pause,
  HeartPulse,
  Mic,
  RotateCcw,
} from "lucide-react";
import { guides } from "../../lib/guides";
import { storyFor } from "../../lib/family-stories";
import { welcomeCopy } from "../../lib/welcome-copy";
import { threshold } from "../../lib/beside.mjs";
import routine from "../../lib/routine-copy.json";
import week from "../../lib/motivation-copy.json";
import { motivationExample } from "../../lib/walking-impact.mjs";
import future from "../../lib/future-copy.json";
import voice from "../../lib/voice-goal-copy.json";
import words from "../../lib/impact-copy.json";
import walk from "../../lib/beside-copy.json";
import first from "../../lib/first-twenty.json";
import tomorrow from "../../lib/tomorrow-copy.json";
import s from "./experience.module.css";
type Code = keyof typeof words;
export default function Experience() {
  const [language, choose] = useState<Code>("en");
  const [page, go] = useState(0);
  const [playing, set] = useState(false);
  const [heard, listen] = useState(false);
  const [failed, warn] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const l = new URLSearchParams(location.search).get("lang");
    if (l && Object.hasOwn(words, l)) choose(l as Code);
  }, []);
  const intro = welcomeCopy(language),
    family = walk[language],
    t = words[language],
    v = voice[language],
    q = tomorrow[language],
    story = storyFor(language)!,
    demo = first[language];
  const label = [intro.accent, demo.unlocked, t.voice, t.title];
  const stages = [HeartHandshake, Headphones, Mic, HeartPulse],
    Icon = stages[page];
  const data = motivationExample("2026-12-24")!.result;
  const target = threshold({ count: 175, goal: 350 }, 1500);
  const href = "/?lang=" + language;
  function change(n: number) {
    player.current?.pause();
    set(false);
    warn(false);
    listen(false);
    go(n);
  }
  function play() {
    const a = player.current;
    if (!a) return;
    if (!a.paused) {
      a.pause();
      return;
    }
    document
      .querySelectorAll<HTMLMediaElement>("video, audio")
      .forEach((el) => {
        if (el !== a) el.pause();
      });
    warn(false);
    a.play().catch(() => warn(true));
  }
  return (
    <section
      id="minute"
      data-minute={page}
      lang={language}
      className={s.box}
      aria-labelledby="chapter-name"
    >
      <div className={s.head}>
        <span>
          <Icon size={19} /> {page + 1} / 4
        </span>
        <label>
          <Languages size={18} />
          <select
            aria-label={guides[language].native}
            value={language}
            onChange={(e) => {
              change(page);
              choose(e.target.value as Code);
            }}
          >
            {Object.entries(guides).map(([code, g]) => (
              <option value={code} key={code}>
                {g.native}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={s.track}>
        {stages.map((_, i) => (
          <button
            key={i}
            aria-label={label[i]}
            aria-current={i === page ? "step" : undefined}
            onClick={() => change(i)}
          >
            <i data-done={i <= page} />
          </button>
        ))}
      </div>
      <h2 id="chapter-name" aria-live="polite">
        {label[page]}
      </h2>
      {page < 2 && (
        <>
          <p>{page === 0 ? family.intro : intro.half}</p>
          <div className={s.walk}>
            <span>
              <b>{story.mom}</b>175 / 350
            </span>
            <div>
              <i />
            </div>
            <span>
              <b>Anu</b>
              <strong data-progress="">
                {heard ? target : target - 1} / 1,500
              </strong>
            </span>
            <div>
              <i style={{ width: heard ? "50%" : "49.93%" }} />
            </div>
            <small>
              {intro.sample} · {demo.simulated}
            </small>
          </div>
          {page === 1 && (
            <>
              <button className={s.hear} data-hear="" onClick={play}>
                {playing ? (
                  <Pause size={20} />
                ) : heard ? (
                  <RotateCcw size={20} />
                ) : (
                  <LockKeyhole size={20} />
                )}
                {!heard ? "+1 · " : ""}
                {playing ? story.title : family.unlocked}
              </button>
              <audio
                ref={player}
                key={language}
                src={story.audio}
                preload="none"
                onPlaying={() => {
                  set(true);
                  listen(true);
                }}
                onPause={() => set(false)}
                onEnded={() => set(false)}
              />
              {failed && <a href={story.audio}>{family.unlocked}</a>}
              {heard && (
                <blockquote>
                  “{story.words.map((w) => w.text).join(" ")}”
                </blockquote>
              )}
            </>
          )}
        </>
      )}
      {page === 2 && (
        <>
          <p>{intro.sample}</p>
          <blockquote>“{v.phrase}”</blockquote>
          <div className={s.walk}>
            <span>
              Saaras <ArrowRight size={17} /> Bulbul
            </span>
            <b>{v.voice.replace("{goal}", "1,000").replace("{half}", "500")}</b>
            <small>{v.check}</small>
          </div>
          <a href={href + "#voice-goal"}>
            {v.record}
            <ArrowRight size={17} />
          </a>
        </>
      )}
      {page === 3 && (
        <>
          <p>
            {t.sample} · {week[language].name}
          </p>
          <div className={s.walk}>
            {[data.heard, data.quiet].map((r, i) => (
              <div className={s.rate} key={i}>
                <span>
                  {i ? t.quiet : t.heard}
                  <b>
                    {r.finished} / {r.count}
                  </b>
                </span>
                <div>
                  <i style={{ width: r.rate + "%" }} />
                </div>
              </div>
            ))}
          </div>
          <p>{t.caution}</p>
          <a href={href + "&experiment=example#impact"}>
            {week[language].name}
            <ArrowRight size={17} />
          </a>
          <a href={href + "#routine"}>
            {routine[language].title}
            <ArrowRight size={17} />
          </a>
          <a href={href + "#impact"}>
            {t.mine}
            <ArrowRight size={17} />
          </a>
          <a href={href + "#future"}>
            {future[language].title}
            <ArrowRight size={17} />
          </a>
          <a href={href + "#tomorrow"}>
            {q.title}
            <ArrowRight size={17} />
          </a>
        </>
      )}
      <div className={s.nav}>
        {page !== 0 && (
          <button aria-label={label[page - 1]} onClick={() => change(page - 1)}>
            <ArrowLeft size={20} />
          </button>
        )}
        <button data-next="" onClick={() => change((page + 1) % 4)}>
          {page === 3 ? <RotateCcw size={20} /> : null}
          {label[(page + 1) % 4]}
          {page !== 3 && <ArrowRight size={19} />}
        </button>
      </div>
    </section>
  );
}
