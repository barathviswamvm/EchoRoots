"use client";
import { displayLocale, useCopy, useLanguage } from "./ui";

import Proof, { operations, type ProofItem } from "./proof";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Mic,
  MessagesSquare,
  Square,
  LoaderCircle,
  Pause,
  Play,
  Search,
  LockKeyhole,
  Copy,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import { eligible, excerpt } from "../lib/evidence.mjs";
import {
  captureQuestion,
  openMic,
  QuietMic,
  transcribeQuestion,
  type MicStatus,
} from "../lib/question";
import { playReply, type Reference } from "../lib/conversation";
import { endCommand, listeningHint, stopPhrase } from "../lib/listening.mjs";
import { languages, htmlLanguage, nameOf } from "../lib/locales.mjs";
import { guides } from "../lib/guides";
import { storyById } from "../lib/family-stories";
import { questions } from "./trail";
type Source = Pick<
  Memory,
  "id" | "title" | "speaker" | "words" | "clip" | "transcript" | "locale"
>;
type Passage = Awaited<ReturnType<typeof excerpt>> & {
  proof: ProofItem[];
  resolved?: string;
  autoplay?: AudioContext;
  source: Source;
  translation: string;
  first: number;
  last: number;
};
import { captions as scripts } from "../lib/captions.mjs";
const captions: Record<string, string> = scripts;
const seconds = (time: number) => time.toFixed(2) + "s";

function useAudioUrl(blob?: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}
function Answer({
  passage,
  covered,
  conversation,
}: {
  passage: Passage;
  covered: boolean;
  conversation?: "playing" | "waiting";
}) {
  const { language, copy: ui } = useLanguage();
  const {
    audio,
    start,
    end,
    duration,
    peaks,
    translation,
    first,
    last,
    source,
  } = passage;
  const player = useRef<HTMLAudioElement>(null),
    full = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false),
    [failed, setFailed] = useState(false);
  const url = useAudioUrl(audio),
    whole = useAudioUrl(source.clip);
  const [blocked, setBlocked] = useState(false);
  const automatic = useRef<{ stop: () => void } | null>(null);
  const attempted = useRef(false);
  useEffect(() => {
    const a = player.current,
      other = full.current;
    function pause() {
      automatic.current?.stop();
      a?.pause();
      other?.pause();
    }
    const onHide = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      pause();
    };
  }, []);
  useEffect(() => {
    if (covered) {
      automatic.current?.stop();
      player.current?.pause();
      full.current?.pause();
    }
  }, [covered]);
  useEffect(() => {
    const context = passage.autoplay;
    const a = player.current;
    if (!url || !context || !a || attempted.current) return;
    attempted.current = true;
    const release = () => {
      if (context.state !== "closed") void context.close();
    };
    if (covered || document.hidden) return release();
    // The mic tap activates Web Audio even on browsers that restrict
    // HTML audio playback after a network round trip.
    let stale = false;
    async function playOriginal(ctx: AudioContext, element: HTMLAudioElement) {
      try {
        const buffer = await ctx.decodeAudioData(await audio.arrayBuffer());
        if (
          stale ||
          document.hidden ||
          !element.paused ||
          !full.current?.paused
        )
          return release();
        if (ctx.state !== "running") throw Error("Playback needs a gesture");
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        node.connect(ctx.destination);
        const started = ctx.currentTime;
        const stopped = () => {
          automatic.current = null;
          node.disconnect();
          release();
          setPlaying(false);
        };
        node.onended = stopped;
        node.start();
        automatic.current = {
          stop() {
            node.onended = null;
            node.stop();
            element.currentTime = Math.min(
              ctx.currentTime - started,
              buffer.duration,
            );
            stopped();
          },
        };
        setPlaying(true);
      } catch {
        release();
        if (stale || document.hidden || !full.current?.paused) return;
        try {
          await element.play();
        } catch {
          if (!stale) setBlocked(true);
        }
      }
    }
    void playOriginal(context, a);
    return () => {
      stale = true;
      release();
    };
  }, [audio, covered, passage.autoplay, url]);
  const text = (a: number, b?: number) =>
    source.words
      .slice(a, b)
      .map((w) => w.text)
      .join(" ");
  return (
    <>
      <div className="kicker">
        <AudioLines /> {ui("Original")}{" "}
        {language === "en" || source.locale === "mixed"
          ? nameOf(source.locale)
          : guides[htmlLanguage(source.locale)]?.native}{" "}
        · {seconds(start)} – {seconds(end)}
      </div>
      {language === "en" && passage.resolved && (
        <p className="resolved">
          {ui("In context ·")} {passage.resolved}
        </p>
      )}
      <h2>{source.title}</h2>
      <small>
        {source.speaker} {ui("· Passage checked by Sarvam Prism")}
      </small>
      <div className="soundstrip">
        {conversation ? (
          <AudioLines size={34} color="var(--red)" />
        ) : (
          <button
            className="listen"
            disabled={!url}
            aria-label={playing ? ui("Pause excerpt") : ui("Play excerpt")}
            onClick={() => {
              const a = player.current;
              if (!a) return;
              if (automatic.current) {
                automatic.current.stop();
                return;
              }
              setBlocked(false);
              if (!a.paused) a.pause();
              else {
                full.current?.pause();
                setFailed(false);
                void a.play().catch(() => setFailed(true));
              }
            }}
          >
            {playing ? (
              <Pause fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )}
          </button>
        )}
        <div>
          <svg
            viewBox="0 0 336 56"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {peaks.map((p: number, i: number) => {
              const h = Math.max(3, p * 54);
              return (
                <rect
                  key={i}
                  x={3 * i}
                  y={(56 - h) / 2}
                  width="2"
                  height={h}
                  rx="1"
                  fill={
                    ((i + 1) / peaks.length) * duration > start &&
                    (i / peaks.length) * duration < end
                      ? "var(--red)"
                      : "#cac5b8"
                  }
                />
              );
            })}
          </svg>
          <small>
            {conversation
              ? conversation === "playing"
                ? ui("Playing")
                : ui("Last answer")
              : playing
                ? ui("Playing")
                : ui("Play excerpt")}{" "}
            · {seconds(end - start)} {ui("of")} {seconds(duration)}
          </small>
        </div>
      </div>
      <audio
        ref={player}
        src={url}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      {blocked && (
        <p role="status">
          {ui(
            "Tap Play to hear the excerpt. Your browser paused automatic playback.",
          )}
        </p>
      )}
      {failed && (
        <p role="alert">
          {ui("Couldn’t play this excerpt. Try the full recording below.")}
        </p>
      )}
      <Proof items={passage.proof} />
      <p className="quote" lang={htmlLanguage(source.locale)}>
        {text(first, last + 1)}
      </p>
      {language === "en" && source.locale !== "en-IN" && (
        <small>
          {translation
            ? captions[[source.id, first, last].join(":")] === translation
              ? ui("English · sample caption")
              : ui("English · automatic translation")
            : ui("English translation unavailable")}
        </small>
      )}
      {language !== "en" && translation && (
        <small>
          {guides[language].native} {ui("· AI translation")}
        </small>
      )}
      {translation && (
        <p className="interpretation" lang={language}>
          {translation}
        </p>
      )}
      {!conversation && (
        <details
          onToggle={(e) => {
            if (!e.currentTarget.open) full.current?.pause();
          }}
        >
          <summary>{ui("Hear the full recording")}</summary>
          <audio
            controls
            ref={full}
            src={whole}
            onPlay={() => {
              automatic.current?.stop();
              player.current?.pause();
            }}
          />
          <p lang={htmlLanguage(source.locale)}>
            {text(0, first)} <mark>{text(first, last + 1)}</mark>{" "}
            {text(last + 1)}
          </p>
        </details>
      )}
    </>
  );
}
import type { Family } from "./family";
function AskFamily({
  family: f,
  text,
  stop,
}: {
  family: Family;
  text: string;
  stop: () => void;
}) {
  const ui = useCopy();

  const [edit, write] = useState(text.slice(0, 240)),
    [done, mark] = useState(false),
    [error, report] = useState(false);
  if (!f.partner)
    return (
      <button
        className="ink"
        onClick={() => {
          stop();
          f.open();
        }}
      >
        {ui("Pair to ask someone")}
      </button>
    );
  return (
    <details
      className="askFamily"
      onToggle={(e) => {
        if (e.currentTarget.open) stop();
      }}
    >
      <summary>
        {ui("Ask")} {f.partner.name} {ui("directly")}
      </summary>
      <p>
        {ui("Only the text below will sync with")} {f.partner.name}
        {ui(
          ". It replaces your last question. They can reply with their own recording.",
        )}
      </p>
      <textarea
        aria-label={ui("Question for family")}
        maxLength={240}
        value={edit}
        onChange={(e) => {
          write(e.target.value);
          mark(false);
        }}
      />
      <button
        className="ink"
        disabled={done || edit.trim().length < 2}
        onClick={() => {
          const ok = f.changeQuestion(edit.trim());
          mark(ok);
          report(!ok);
        }}
      >
        {done ? ui("Queued for sync") : ui("Send question")}
      </button>
      {done && (
        <p role="status">
          {ui(
            "Keep this page open to sync. Check Together for your latest question.",
          )}
        </p>
      )}
      {(error || f.error) && (
        <p role="alert">
          {ui(f.error) ||
            ui("Could not save the question. Check the connection.")}
        </p>
      )}
    </details>
  );
}
type Props = {
  family: Family;
  memories: Memory[];
  focus?: string;
  live: boolean;
  begin: () => void;
  covered: boolean;
};
export default function Ask(props: Props) {
  const { language } = useLanguage();
  // Changing the app language stops active capture and clears the previous
  // transcript selection before the microphone switches recognition locale.
  return <AskPanel key={language} {...props} language={language} />;
}
function AskPanel({
  family,
  memories,
  live,
  begin,
  covered,
  focus,
  language,
}: Props & { language: string }) {
  const ui = useCopy();

  const available = memories.filter(eligible);
  const [questionLocale, setQuestionLocale] = useState(language + "-IN");
  const [scope, setScope] = useState(
    available.some((m) => m.id === focus) ? focus! : "all",
  );
  const sources: Source[] =
    scope === "all"
      ? available.slice(0, 20)
      : available.filter((m) => m.id === scope);
  const sample =
    sources.find((m) => m.id === "home-" + language) ??
    sources.find((m) => storyById(m.id) || /^amma[0-2]$/.test(m.id));
  const local = sample ? storyById(sample.id) : null;
  const examples = local
    ? [local.q1, local.q2]
    : sample
      ? [
          ui(questions[Number(sample.id.slice(-1))]),
          ui(
            sample.id === "amma0"
              ? "What flowers did she pick?"
              : sample.id === "amma1"
                ? "When did she wear the flowers?"
                : "Where did they stand?",
          ),
        ]
      : [];
  const [question, setQuestion] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [answer, setAnswer] = useState<Passage | null>(),
    [copied, setCopied] = useState(false);
  const [talk, setTalk] = useState(false);
  const [turns, setTurns] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [voice, setVoice] = useState<
    "permission" | "listening" | "transcribing" | "finding" | "playing" | null
  >(null);
  const [mic, setMic] = useState<MicStatus | null>(null);
  const pending = useRef<AbortController | null>(null),
    input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    const interrupt = () => {
      if (talk) endTalk();
      else if (voice) clear();
    };
    if (covered) interrupt();
    const hide = () => {
      if (document.hidden) interrupt();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", interrupt);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", interrupt);
    };
  }, [voice, covered, talk]);
  const result = useRef<HTMLElement>(null);
  useEffect(() => {
    if (
      !talk &&
      answer !== undefined &&
      window.matchMedia("(max-width: 760px)").matches
    )
      result.current?.scrollIntoView({ block: "start" });
  }, [answer]);
  function endTalk(message = "Conversation ended. The microphone is off.") {
    pending.current?.abort();
    setTalk(false);
    setTurns([]);
    setNotice(message);
    setVoice(null);
    setMic(null);
    setBusy(false);
  }
  function clear() {
    pending.current?.abort();
    setTalk(false);
    setTurns([]);
    setNotice("");
    setVoice(null);
    setMic(null);
    setBusy(false);
    setAnswer(undefined);
    setCopied(false);
    setError("");
  }
  async function findPassage(
    query: string,
    signal: AbortSignal,
    history: Reference[] = [],
    speech: ProofItem[] = [],
  ) {
    const res = await fetch("/api/ask", {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "x-echo-request": "story",
      },
      body: JSON.stringify({
        question: query,
        uiLanguage: language,
        history,
        sources: sources.map((s) => ({
          speaker: s.speaker,
          locale: s.locale,
          words: s.words.map((w) => w.text),
        })),
      }),
    });
    const { match, error, unverified, resolved } = await res.json();
    signal.throwIfAborted();
    if (!res.ok) throw Error(error || "Search unavailable. Try again.");
    if (unverified)
      throw Error(
        "I couldn’t locate a unique passage. Try a more specific question.",
      );
    if (!match) return null;
    const source = sources[match.source];
    const clip = source?.clip;
    if (!clip) throw Error("The original recording is unavailable.");
    const slice = await excerpt(clip, source.words, match.first, match.last);
    signal.throwIfAborted();
    const passage: Passage = {
      ...slice,
      proof: [...speech, ...operations(res)],
      resolved,
      source: { ...source, clip },
      first: match.first,
      last: match.last,
      // The server authenticates sample captions against the complete script.
      // A coincidental local ID must never override a verified translation.
      translation: match.translation,
    };
    return {
      passage,
      reference: { source: match.source, first: match.first, question: query },
    };
  }

  async function converse() {
    clear();
    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.MediaRecorder ||
      !window.AudioContext
    ) {
      setError("Microphone unavailable. Try typing your question.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    setTalk(true);
    setBusy(true);
    setVoice("permission");
    setQuestion("");
    const history: Reference[] = [];
    const timeout = setTimeout(
      () =>
        endTalk(
          "Three-minute session ended. Start a new conversation when you’re ready.",
        ),
      180000,
    );
    signal.addEventListener("abort", () => clearTimeout(timeout), {
      once: true,
    });
    try {
      const context = new AudioContext();
      signal.addEventListener(
        "abort",
        () => {
          if (context.state !== "closed") void context.close();
        },
        { once: true },
      );
      void context.resume().catch(() => {});
      const stream = await openMic(signal);
      signal.throwIfAborted();
      while (!signal.aborted) {
        if (document.hidden) {
          endTalk();
          return;
        }
        const recording = await captureQuestion(
          context,
          signal,
          (status) => {
            setVoice("listening");
            setMic(status);
          },
          stream,
        );
        signal.throwIfAborted();
        setMic(null);
        setVoice("transcribing");
        let speech: ProofItem[] = [];
        const query = await transcribeQuestion(
          recording,
          signal,
          questionLocale,
          (r) => (speech = operations(r)),
        );
        signal.throwIfAborted();
        if (endCommand(query, questionLocale)) {
          endTalk();
          return;
        }
        setVoice("finding");
        const found = await findPassage(query, signal, history, speech);
        signal.throwIfAborted();
        setQuestion(query);
        setTurns((previous) => [...previous, query].slice(-4));
        if (!found) {
          setAnswer(null);
          continue;
        }
        history.push(found.reference);
        if (history.length > 4) history.shift();
        setAnswer(found.passage);
        setVoice("playing");
        await playReply(context, found.passage.audio, signal);
      }
    } catch (e) {
      if (signal.aborted) return;
      if (e instanceof QuietMic) {
        endTalk(
          "Conversation ended after seven quiet seconds. The microphone is off.",
        );
        return;
      }
      endTalk();
      setError(
        e instanceof Error
          ? e.message
          : "Conversation interrupted. Please try again.",
      );
    }
  }
  async function search(
    spoken = false,
    typed = question,
    history: Reference[] = [],
  ) {
    clear();
    if (!spoken && (!/\p{L}/u.test(typed) || typed.trim().length < 2)) {
      setError("Enter a short question.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    let context: AudioContext | undefined;
    let retained = false;
    setBusy(true);
    try {
      let speech: ProofItem[] = [];
      let query = typed.trim();
      if (spoken) {
        if (
          !navigator.mediaDevices?.getUserMedia ||
          !window.MediaRecorder ||
          !window.AudioContext
        ) {
          throw Error(
            "Voice search needs a browser with microphone support. You can type your question here.",
          );
        }
        setVoice("permission");
        context = new AudioContext();
        const session = context;
        signal.addEventListener(
          "abort",
          () => {
            if (session.state !== "closed") void session.close();
          },
          { once: true },
        );
        void session.resume().catch(() => {});
        const recording = await captureQuestion(session, signal, (status) => {
          setVoice("listening");
          setMic(status);
        });
        if (signal.aborted) return;
        setMic(null);
        setVoice("transcribing");
        query = await transcribeQuestion(
          recording,
          signal,
          questionLocale,
          (r) => (speech = operations(r)),
        );
        if (signal.aborted) return;
        setQuestion(query);
        setVoice("finding");
      }
      const found = await findPassage(query, signal, history, speech);
      if (!signal.aborted) {
        retained = !!found;
        setAnswer(found ? { ...found.passage, autoplay: context } : null);
      }
    } catch (e) {
      if (!signal.aborted)
        setError(
          e instanceof Error ? e.message : "Search failed. Please try again.",
        );
    } finally {
      if (!retained && context && context.state !== "closed")
        void context.close();
      if (!signal.aborted) {
        setBusy(false);
        setVoice(null);
        setMic(null);
      }
    }
  }
  return (
    <section className="ask">
      <div className="kicker">
        <i /> {ui("Voice search")}
      </div>
      <h1>{ui("Ask a story")}</h1>
      <p>
        {ui(
          "Ask across languages. Hear the answer in the speaker’s original voice.",
        )}
      </p>
      <div className="ask-grid">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && live) void search();
          }}
        >
          <label>
            {ui("Search in")}
            <select
              value={scope}
              onChange={(e) => {
                clear();
                setScope(e.target.value);
                setQuestion("");
              }}
            >
              {!!available.length && (
                <option value="all">
                  {available.length > 20
                    ? ui("Latest 20 recordings")
                    : ui("All timed recordings (") + available.length + ")"}
                </option>
              )}
              {available.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.speaker} · {m.title} ·{" "}
                  {m.created
                    ? new Date(m.created).toLocaleDateString(displayLocale())
                    : ui("AI sample")}
                </option>
              ))}
            </select>
          </label>
          <label>
            {ui("Microphone language")}
            <select
              disabled={busy || talk}
              value={questionLocale}
              onChange={(e) => {
                clear();
                setQuestionLocale(e.target.value);
              }}
            >
              {languages
                .filter(([v]) => v !== "mixed")
                .map(([v, label]) => (
                  <option
                    key={v}
                    value={v}
                    lang={language === "en" ? "en" : htmlLanguage(v)}
                  >
                    {language === "en"
                      ? label
                      : (guides[htmlLanguage(v)]?.native ?? label)}
                  </option>
                ))}
            </select>
          </label>
          {talk ? (
            <div className="talk-panel">
              <div className="kicker">
                <MessagesSquare /> {ui("Conversation")}
              </div>
              <div role="status" className="mic-state">
                {mic ? (
                  <>
                    <span
                      className="mic-dot"
                      style={{
                        boxShadow:
                          "0 0 0 " + (3 + mic.level * 7) + "px #ac402326",
                      }}
                    />
                    {turns.length
                      ? ui("Listening for a follow-up")
                      : ui("Listening")}{" "}
                    · {mic.elapsed}
                    {ui("s")}
                  </>
                ) : voice === "playing" ? (
                  ui("Playing answer · Mic muted")
                ) : voice === "permission" ? (
                  ui("Waiting for mic…")
                ) : voice === "finding" ? (
                  ui("Searching · Mic muted")
                ) : (
                  ui("Transcribing · Mic muted")
                )}
              </div>
              <div className="mic-controls">
                <button
                  type="button"
                  className="primary"
                  onClick={() => endTalk()}
                >
                  <Square size={14} fill="currentColor" />
                  {ui("End conversation")}
                </button>
                {mic && (
                  <button type="button" className="text" onClick={mic.finish}>
                    {ui("Search now")}
                  </button>
                )}
              </div>
              <small>
                {mic
                  ? ui("Speak now, or tap End conversation.")
                  : ui("Wait for Listening before speaking again.")}
                {mic && (
                  <>
                    {" "}
                    · {ui("Stop")}{" "}
                    <strong lang={htmlLanguage(questionLocale)}>
                      “{stopPhrase(questionLocale)}”
                    </strong>
                  </>
                )}
              </small>
              {answer === null && mic && (
                <small role="status">
                  {ui("No match. Try another question.")}
                </small>
              )}
              {turns.length > 0 && (
                <ol aria-label={ui("Recent questions")}>
                  {turns.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ol>
              )}
            </div>
          ) : (
            <>
              <div className="talk-start">
                <button
                  type="button"
                  className="ink"
                  aria-describedby="talk-help"
                  disabled={!live || busy}
                  onClick={() => void converse()}
                >
                  <MessagesSquare />
                  {ui("Start conversation")}
                </button>
                <small id="talk-help">
                  {listeningHint(language, questionLocale)}
                </small>
              </div>
              {notice && (
                <p role="status" className="talk-notice">
                  {ui(notice)}
                </p>
              )}
              <div className="voice-tools">
                {voice ? (
                  <>
                    <div className="mic-state" role="status">
                      {mic ? (
                        <>
                          <span
                            className="mic-dot"
                            style={{
                              boxShadow:
                                "0 0 0 " + (3 + mic.level * 7) + "px #ac402326",
                            }}
                          />
                          {ui("Listening ·")} {mic.elapsed}
                          {ui("s")}
                        </>
                      ) : (
                        <>
                          <LoaderCircle size={17} />
                          {voice === "permission"
                            ? ui("Waiting for mic…")
                            : voice === "transcribing"
                              ? ui("Transcribing…")
                              : ui("Searching…")}
                        </>
                      )}
                    </div>
                    <div className="mic-controls">
                      {mic && (
                        <button
                          type="button"
                          className="ink"
                          onClick={mic.finish}
                        >
                          <Square size={15} fill="currentColor" />
                          {ui("Stop & search")}
                        </button>
                      )}
                      <button type="button" className="text" onClick={clear}>
                        {ui("Cancel")}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="ink"
                      disabled={!live || busy}
                      onClick={() => void search(true)}
                      aria-describedby="mic-help"
                    >
                      <Mic />
                      {ui("Ask by voice")}
                    </button>
                  </>
                )}
                <small id="mic-help">
                  {mic
                    ? ui(
                        "Pause to search automatically, or stop now. 20 seconds max.",
                      )
                    : ui("Ask once. The recorded answer plays automatically.")}
                </small>
              </div>
              <label>
                {ui("Your question")}
                <textarea
                  ref={input}
                  readOnly={!!voice && voice !== "finding"}
                  rows={2}
                  maxLength={240}
                  value={question}
                  onChange={(e) => {
                    clear();
                    setQuestion(e.target.value);
                  }}
                  placeholder={
                    sample
                      ? examples[0]
                      : ui("What did Paati buy with her first salary?")
                  }
                />
              </label>
              <button
                className="primary"
                disabled={!live || busy || !question.trim()}
              >
                <Search />
                {busy && !voice ? ui("Searching…") : ui("Find the moment")}
              </button>
            </>
          )}
          <div className="sharing">
            <LockKeyhole size={16} />
            <small>
              {ui(
                "Sarvam receives your question, including mic audio if you speak, plus selected transcripts and speaker labels. Conversations use your last four answered questions for context. Saved recordings stay on this device during search.",
              )}
            </small>
          </div>
          {!live && (
            <p className="notice">
              {ui("Live search needs a server-side Sarvam key.")}
            </p>
          )}
          {error && <p role="alert">{ui(error)}</p>}
        </form>
        <article
          ref={result}
          aria-live="polite"
          aria-busy={busy && (!talk || voice === "finding")}
        >
          {busy && (!voice || voice === "finding") ? (
            <>
              <div className="kicker">
                <AudioLines /> {ui("Searching")}
              </div>
              <h2>{ui("Finding the spoken words…")}</h2>
            </>
          ) : answer ? (
            <>
              <Answer
                passage={answer}
                covered={covered}
                conversation={
                  talk
                    ? voice === "playing"
                      ? "playing"
                      : "waiting"
                    : undefined
                }
              />
              {!talk &&
                sample?.id === answer.source.id &&
                question.trim() === examples[0] && (
                  <button
                    type="button"
                    className="try"
                    disabled={!live || busy}
                    onClick={() => {
                      const source = sources.findIndex(
                        (s) => s.id === answer.source.id,
                      );
                      setQuestion(examples[1]);
                      void search(false, examples[1], [
                        { source, first: answer.first, question },
                      ]);
                    }}
                  >
                    <span>
                      {ui("Ask a follow-up")} ·{" "}
                      <span lang={local?.code ?? language}>{examples[1]}</span>
                    </span>
                    <ArrowRight size={18} />
                  </button>
                )}
            </>
          ) : answer === null ? (
            <>
              <div className="kicker">{ui("No match")}</div>
              <h2>{ui("I couldn’t find an answer in these recordings.")}</h2>
              <p>
                {talk
                  ? ui("I’m listening. Try another detail.")
                  : ui(
                      "Try another detail, or take this question into your next call.",
                    )}
              </p>
              <button
                className="text"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(question);
                    setCopied(true);
                  } catch {
                    input.current?.select();
                  }
                }}
              >
                <Copy />
                {copied ? ui("Copied") : ui("Copy question")}
              </button>
              <AskFamily
                key={question}
                family={family}
                text={question}
                stop={() => {
                  if (talk) endTalk();
                }}
              />
            </>
          ) : sample ? (
            <>
              <div className="kicker">
                <AudioLines /> {ui("AI sample")} ·{" "}
                {guides[htmlLanguage(sample.locale)]?.native}
              </div>
              <h2>{local?.title ?? ui(sample.title)}</h2>
              {local ? (
                <p>
                  {ui("Original · Fictional voice")} · {local.mom}
                </p>
              ) : (
                <p>
                  {ui("Amma is a fictional AI narrator. Ask “")}
                  {examples[0]}
                  {ui("” and follow up with “")}
                  {examples[1]}”
                </p>
              )}
              {!talk &&
                examples.map((q) => (
                  <button
                    className="try"
                    key={q}
                    lang={local?.code ?? language}
                    onClick={() => {
                      clear();
                      setQuestion(q);
                      input.current?.focus();
                    }}
                  >
                    {q}
                    <ArrowRight size={18} />
                  </button>
                ))}
            </>
          ) : (
            <>
              <div className="kicker">
                <AudioLines /> {ui("Your recordings")}
              </div>
              <h2>{ui("What do you remember?")}</h2>
              <p>
                {ui(
                  "Ask about a place, a person or a moment. Include the speaker’s name to narrow your search.",
                )}
              </p>
              {sources.slice(0, 3).map((s, i) => (
                <div className="source" key={i}>
                  {s.title} <small>· {s.speaker}</small>
                </div>
              ))}
              {sources.length > 3 && (
                <small>
                  + {sources.length - 3} {ui("more")}
                </small>
              )}
            </>
          )}
        </article>
      </div>
      <div className="ask-notes">
        <div>
          <small>
            {!available.length
              ? ui(
                  "To search your own stories, record a memory and transcribe it. ",
                )
              : ""}
            {ui(
              "Search works across ten Indian languages and English with intact word timings. Editing a transcript removes its timings. Word boundaries and translations can be approximate.",
            )}
          </small>
        </div>
        <button className="text" onClick={begin}>
          <Mic /> {ui("Record a memory")}
        </button>
      </div>
    </section>
  );
}
