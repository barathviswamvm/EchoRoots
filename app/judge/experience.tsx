"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  HeartHandshake,
  Headphones,
  LockKeyhole,
  Languages,
  CalendarHeart,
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

import film from "../../lib/week-film.json";
import chapters from "../../lib/chapters.json";
import seven from "../../lib/family-week-copy.json";
import week from "../../lib/motivation-copy.json";
import { motivationExample } from "../../lib/walking-impact.mjs";
import future from "../../lib/future-copy.json";
import finish from "../../lib/after-note.json";
import { AfterNote } from "../after-note";
import words from "../../lib/impact-copy.json";
import walk from "../../lib/beside-copy.json";
import first from "../../lib/first-twenty.json";
import tomorrow from "../../lib/tomorrow-copy.json";
import s from "./experience.module.css";
type Code = keyof typeof words;
const prepared: Record<Code, string> = {
  en: "Choose a prepared question to play the original passage.",
  ta: "தயாராக உள்ள கேள்வியைத் தேர்ந்தெடுத்து அசல் குரலில் பதிலைக் கேளுங்கள்.",
  hi: "दिए गए सवालों में से एक चुनें और असली रिकॉर्डिंग में जवाब सुनें।",
  te: "ఇచ్చిన ప్రశ్నను ఎంచుకుని అసలు రికార్డింగ్‌లో సమాధానం వినండి.",
  kn: "ನೀಡಿರುವ ಪ್ರಶ್ನೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಮೂಲ ಧ್ವನಿಯಲ್ಲಿ ಉತ್ತರ ಕೇಳಿ.",
  ml: "നൽകിയ ചോദ്യങ്ങളിലൊന്ന് തിരഞ്ഞെടുത്ത് യഥാർഥ ശബ്ദത്തിൽ ഉത്തരം കേൾക്കൂ.",
  mr: "दिलेला प्रश्न निवडा आणि मूळ आवाजात उत्तर ऐका.",
  bn: "দেওয়া প্রশ্ন থেকে একটি বেছে নিয়ে মূল রেকর্ডিংয়ে উত্তর শুনুন।",
  gu: "આપેલા પ્રશ્નોમાંથી એક પસંદ કરીને મૂળ અવાજમાં જવાબ સાંભળો.",
  pa: "ਦਿੱਤੇ ਸਵਾਲਾਂ ਵਿੱਚੋਂ ਇੱਕ ਚੁਣ ਕੇ ਅਸਲੀ ਆਵਾਜ਼ ਵਿੱਚ ਜਵਾਬ ਸੁਣੋ।",
  or: "ଦିଆଯାଇଥିବା ପ୍ରଶ୍ନରୁ ଗୋଟିଏ ବାଛି ମୂଳ ସ୍ୱରରେ ଉତ୍ତର ଶୁଣନ୍ତୁ।",
};
export default function Experience() {
  // A native selection made before React attaches would leave the text in English.
  const [ready, setReady] = useState(false);
  const [language, choose] = useState<Code>("en");
  const [page, go] = useState(0);
  const [playing, set] = useState(false);
  const [heard, listen] = useState(false);
  const [failed, warn] = useState(false);
  const [time, tick] = useState(0);
  const [answer, selectAnswer] = useState(-1);
  const [topic, pick] = useState<"joy" | "street" | "dream">("joy");
  const until = useRef(Infinity);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const l = new URLSearchParams(location.search).get("lang");
    if (l && Object.hasOwn(words, l)) choose(l as Code);
    setReady(true);
  }, []);
  const intro = welcomeCopy(language),
    family = walk[language],
    t = words[language],
    q = tomorrow[language],
    story = storyFor(language)!,
    demo = first[language];
  const book = chapters[story.id as keyof typeof chapters];
  const w = seven[language];
  const label = [
    intro.accent,
    story.title,
    finish[language][0],
    q.title,
    w.title,
  ];
  const stages = [HeartHandshake, Headphones, HeartPulse, Mic, CalendarHeart],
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
    selectAnswer(-1);
    tick(0);
    until.current = Infinity;
    const box = document.getElementById("minute");
    if (box && box.getBoundingClientRect().top < 0)
      box.scrollIntoView({ block: "start" });
  }
  function play(idx = -1) {
    const a = player.current;
    if (!a) return;
    if (!a.paused && idx === answer) {
      a.pause();
      return;
    }
    document
      .querySelectorAll<HTMLMediaElement>("video, audio")
      .forEach((el) => {
        if (el !== a) el.pause();
      });
    warn(false);
    if (idx >= 0) {
      const cue = book.cues[book.answers[idx]];
      a.currentTime = cue.start;
      until.current = cue.end;
      selectAnswer(idx);
    }
    a.play().catch(() => {
      if (player.current === a) warn(true);
    });
  }
  return (
    <section
      id="minute"
      aria-busy={!ready}
      data-minute={page}
      lang={language}
      className={s.box}
      aria-labelledby="chapter-name"
    >
      <div className={s.head}>
        <span>
          <Icon size={19} /> {page + 1} / 5 · 60 s
        </span>
        <label>
          <Languages size={18} />
          <select
            disabled={!ready}
            aria-label={guides[language].native}
            value={language}
            onChange={(e) => {
              const next = e.currentTarget.value as Code;
              change(page);
              choose(next);
              const url = new URL(window.location.href);
              url.searchParams.set("lang", next);
              window.history.replaceState(null, "", url);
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
            disabled={!ready}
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
      {page === 0 && (
        <>
          <p>{family.intro}</p>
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
          {
            <>
              <button
                className={s.hear}
                data-hear=""
                disabled={!ready}
                onClick={() => play()}
              >
                {playing ? (
                  <Pause size={20} />
                ) : heard ? (
                  <RotateCcw size={20} />
                ) : (
                  <LockKeyhole size={20} />
                )}
                {!heard
                  ? "+1 · " + q.step
                  : playing
                    ? story.title
                    : family.unlocked}
              </button>
              <audio
                ref={player}
                key={language}
                src={story.audio}
                preload="none"
                onTimeUpdate={(e) => tick(e.currentTarget.currentTime)}
                onPlaying={() => {
                  set(true);
                  listen(true);
                }}
                onPause={() => set(false)}
                onEnded={() => set(false)}
              />
              {failed && <a href={story.audio}>{family.unlocked}</a>}
              {(heard || failed) && (
                <blockquote>
                  {story.words.map((w, i) => (
                    <span
                      key={i}
                      className={
                        time >= w.start && time < w.end ? s.mark : undefined
                      }
                    >
                      {w.text}{" "}
                    </span>
                  ))}
                  {language !== "en" && (
                    <small lang="en">{story.translated}</small>
                  )}
                </blockquote>
              )}
            </>
          }
        </>
      )}
      {page === 1 && (
        <>
          <p>
            {prepared[language]}{" "}
            <small>
              {intro.sample} · {Math.round(book.seconds)} s
            </small>
          </p>
          <audio
            key={language}
            ref={player}
            preload="metadata"
            src={book.audio}
            onTimeUpdate={(e) => {
              if (e.currentTarget.currentTime >= until.current)
                e.currentTarget.pause();
            }}
            onPlay={() => set(true)}
            onPause={() => set(false)}
            onEnded={() => set(false)}
          />
          {[story.q1, story.q2].map((question, i) => {
            const cue = book.cues[book.answers[i]];
            return (
              <div key={i}>
                <button
                  data-passage={i}
                  className={s.question}
                  aria-pressed={i === answer}
                  onClick={() => play(i)}
                >
                  {i === answer && playing ? (
                    <Pause size={18} />
                  ) : (
                    <Play size={18} />
                  )}
                  {question}
                </button>
                {answer === i && (
                  <blockquote aria-live="polite">
                    <small>
                      {cue.start.toFixed(1)} – {cue.end.toFixed(1)} s
                    </small>
                    {cue.text}
                  </blockquote>
                )}
              </div>
            );
          })}
          {failed && <a href={book.audio}>{family.unlocked}</a>}
          <a href={href + "#stories"}>
            {story.title} <Headphones size={18} />
          </a>
        </>
      )}
      {page === 2 && (
        <>
          <p>
            {demo.simulated} · {intro.sample}
          </p>
          <AfterNote
            language={language}
            sample
            today="2026-12-29"
            goal={1500}
            days={{
              "2026-12-29": {
                steps: 990,
                walkMark: { target: 1500, playedAt: 750 },
              },
            }}
          />
          <a href={href + "#stories"}>
            {story.title} <Headphones size={18} />
          </a>
        </>
      )}
      {page === 3 && (
        <>
          <p>{q.intro}</p>
          {(["joy", "street", "dream"] as const).map((k) => (
            <button
              key={k}
              className={s.question}
              onClick={() => pick(k)}
              aria-pressed={topic === k}
            >
              {q[k]}
            </button>
          ))}
          <small>
            {t.sample} · {q.language}
          </small>
          {language !== "en" ? (
            <blockquote lang="en">{tomorrow.en[topic]}</blockquote>
          ) : (
            <blockquote lang="ta">{tomorrow.ta[topic]}</blockquote>
          )}
          <a href={href + "#tomorrow"}>
            {q.reply} ↗
            <ArrowRight size={18} />
          </a>
          <details>
            <summary>{t.title}</summary>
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
          </details>
          <a href={href + "#future"}>
            {future[language].title}
            <ArrowRight size={17} />
          </a>
        </>
      )}
      {page === 4 && (
        <>
          <p>{w.intro}</p>
          <div className={s.calendar} aria-hidden>
            {Array.from({ length: 7 }, (_, i) => (
              <b key={i}>{[2, 5].includes(i) ? "☾" : i + 1}</b>
            ))}
          </div>
          <a className={s.hear} href={href + "#family-report-demo"}>
            {film[language][1]} · {t.sample}
            <ArrowRight size={18} />
          </a>
          <a href={href + "#family-week-demo"}>
            {w.title}
            <ArrowRight size={18} />
          </a>
          <a href={href + "#workout"}>
            {demo.start}
            <ArrowRight size={18} />
          </a>
          <a href="#checks">
            {t.how}
            <ArrowRight size={18} />
          </a>
        </>
      )}
      <div className={s.nav}>
        {page !== 0 && (
          <button aria-label={label[page - 1]} onClick={() => change(page - 1)}>
            <ArrowLeft size={20} />
          </button>
        )}
        <button
          data-next=""
          disabled={!ready}
          onClick={() => change((page + 1) % 5)}
        >
          {page === 4 ? <RotateCcw size={20} /> : null}
          {page < 4 && <strong>{page + 2}/5</strong>} {label[(page + 1) % 5]}
          {page !== 4 && <ArrowRight size={19} />}
        </button>
      </div>
    </section>
  );
}
