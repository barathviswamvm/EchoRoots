"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Mic,
  Pause,
  Play,
  Search,
  LockKeyhole,
  Copy,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import { eligible, excerpt } from "../lib/evidence.mjs";
import flight from "../lib/flight.json";

const demo = {
  ...flight,
  speaker: "Tamil sample",
  title: "The first animals to fly",
};
const examples = [
  "Which animals were the first to fly?",
  "How does flight help insects?",
];
type Source = Pick<
  Memory,
  "title" | "speaker" | "words" | "clip" | "transcript"
>;
type Passage = Awaited<ReturnType<typeof excerpt>> & {
  source: Source;
  translation: string;
  first: number;
  last: number;
};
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
function Answer({ passage, covered }: { passage: Passage; covered: boolean }) {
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
  useEffect(() => {
    if (covered) {
      player.current?.pause();
      full.current?.pause();
    }
  }, [covered]);
  const text = (a: number, b?: number) =>
    source.words
      .slice(a, b)
      .map((w) => w.text)
      .join(" ");
  return (
    <>
      <div className="kicker">
        <AudioLines /> Original Tamil · {seconds(start)} – {seconds(end)}
      </div>
      <h2>{source.title}</h2>
      <small>{source.speaker}</small>
      <div className="soundstrip">
        <button
          className="listen"
          disabled={!url}
          aria-label={playing ? "Pause excerpt" : "Play excerpt"}
          onClick={() => {
            const a = player.current;
            if (!a) return;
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
            {playing ? "Playing" : "Play excerpt"} · {seconds(end - start)} of{" "}
            {seconds(duration)}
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
      {failed && (
        <p role="alert">
          Couldn’t play this excerpt. Try the full recording below.
        </p>
      )}
      <p className="quote" lang="ta">
        {text(first, last + 1)}
      </p>
      <small>
        {translation
          ? "English translation"
          : "English translation unavailable"}
      </small>
      {translation && <p className="interpretation">{translation}</p>}
      <details
        onToggle={(e) => {
          if (!e.currentTarget.open) full.current?.pause();
        }}
      >
        <summary>Hear the full recording</summary>
        <audio
          controls
          ref={full}
          src={whole}
          onPlay={() => player.current?.pause()}
        />
        <p lang="ta">
          {text(0, first)} <mark>{text(first, last + 1)}</mark> {text(last + 1)}
        </p>
      </details>
    </>
  );
}
type Props = {
  memories: Memory[];
  live: boolean;
  begin: () => void;
  covered: boolean;
};
export default function Ask({ memories, live, begin, covered }: Props) {
  const available = memories.filter(eligible);
  const [scope, setScope] = useState(available.length ? "all" : "demo");
  const example = scope === "demo";
  const sources: Source[] = example
    ? [demo]
    : scope === "all"
      ? available.slice(0, 20)
      : available.filter((m) => m.id === scope);
  const [question, setQuestion] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [answer, setAnswer] = useState<Passage | null>(),
    [copied, setCopied] = useState(false);
  const pending = useRef<AbortController | null>(null),
    input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const result = useRef<HTMLElement>(null);
  useEffect(() => {
    if (answer !== undefined && window.matchMedia("(max-width: 760px)").matches)
      result.current?.scrollIntoView({ block: "start" });
  }, [answer]);
  function clear() {
    pending.current?.abort();
    setBusy(false);
    setAnswer(undefined);
    setCopied(false);
    setError("");
  }
  async function search() {
    clear();
    if (!/[a-z]/i.test(question) || question.trim().length < 2) {
      setError("Enter your question in English.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          "x-echo-request": "story",
        },
        body: JSON.stringify({
          question: question.trim(),
          sources: sources.map((s) => ({
            speaker: s.speaker,
            words: s.words.map((w) => w.text),
          })),
        }),
      });
      const { match, error, unverified } = await res.json();
      if (signal.aborted) return;
      if (!res.ok) throw Error(error || "Search unavailable. Try again.");
      if (unverified)
        throw Error(
          "I couldn’t locate a unique passage. Try a more specific question.",
        );
      if (!match) {
        setAnswer(null);
        return;
      }
      const source = sources[match.source];
      const clip = example
        ? await fetch("/flight.wav", { signal }).then((r) => r.blob())
        : source?.clip;
      if (!clip) throw Error("The original recording is unavailable.");
      const slice = await excerpt(clip, source.words, match.first, match.last);
      if (!signal.aborted)
        setAnswer({
          ...slice,
          source: { ...source, clip },
          first: match.first,
          last: match.last,
          translation: match.translation,
        });
    } catch (e) {
      if (!signal.aborted)
        setError(
          e instanceof Error ? e.message : "Search failed. Please try again.",
        );
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  return (
    <section className="ask">
      <div className="kicker">
        <i /> Voice search
      </div>
      <h1>Ask your journal</h1>
      <p>Ask in English. Hear the answer in the speaker’s own Tamil words.</p>
      <div className="ask-grid">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && live) void search();
          }}
        >
          <label>
            Search in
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
                    ? "Latest 20 recordings"
                    : "All timed recordings (" + available.length + ")"}
                </option>
              )}
              {available.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.speaker} · {m.title} ·{" "}
                  {new Date(m.created).toLocaleDateString()}
                </option>
              ))}
              <option value="demo">
                Tamil sample · The first animals to fly
              </option>
            </select>
          </label>
          <label>
            Your question
            <textarea
              ref={input}
              rows={2}
              maxLength={240}
              value={question}
              onChange={(e) => {
                clear();
                setQuestion(e.target.value);
              }}
              placeholder={
                example
                  ? examples[0]
                  : "What did Paati buy with her first salary?"
              }
            />
          </label>
          <button
            className="primary"
            disabled={!live || busy || !question.trim()}
          >
            <Search />
            {busy ? "Searching…" : "Find the moment"}
          </button>
          <div className="sharing">
            <LockKeyhole size={16} />
            <small>
              Search sends your question, selected transcripts and speaker
              labels to Sarvam. Audio stays on this device.
            </small>
          </div>
          {!live && (
            <p className="notice">
              Live search needs a server-side Sarvam key.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
        </form>
        <article ref={result} aria-live="polite" aria-busy={busy}>
          {busy ? (
            <>
              <div className="kicker">
                <AudioLines /> Searching
              </div>
              <h2>Finding the spoken words…</h2>
            </>
          ) : answer ? (
            <Answer passage={answer} covered={covered} />
          ) : answer === null ? (
            <>
              <div className="kicker">No match</div>
              <h2>I couldn’t find an answer in these recordings.</h2>
              <p>
                Try another detail, or take this question into your next call.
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
                {copied ? "Copied" : "Copy question"}
              </button>
            </>
          ) : example ? (
            <>
              <div className="kicker">
                <AudioLines /> Try a real voice
              </div>
              <h2>The first animals to fly</h2>
              <p>
                Choose a question or write your own about this short Tamil
                recording.
              </p>
              {examples.map((q) => (
                <button
                  className="try"
                  key={q}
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
                <AudioLines /> Your recordings
              </div>
              <h2>What do you remember?</h2>
              <p>
                Ask about a place, a person or a moment. Include the speaker’s
                name to narrow your search.
              </p>
              {sources.slice(0, 3).map((s, i) => (
                <div className="source" key={i}>
                  {s.title} <small>· {s.speaker}</small>
                </div>
              ))}
              {sources.length > 3 && <small>+ {sources.length - 3} more</small>}
            </>
          )}
        </article>
      </div>
      <div className="ask-notes">
        <div>
          {example && (
            <small>
              Sample audio from{" "}
              <a href="https://huggingface.co/datasets/google/fleurs">
                Google FLEURS
              </a>
              , Tamil dev 10232827384701487425 ·{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </a>{" "}
              · Converted to PCM16.
            </small>
          )}
          <small>
            {!available.length
              ? "To search your own stories, record a Tamil memory and transcribe it. "
              : ""}
            Search includes Tamil and mixed recordings with intact word timings.
            Editing a transcript removes its timings. Word boundaries and
            translations can be approximate.
          </small>
        </div>
        <button className="text" onClick={begin}>
          <Mic /> Record a memory
        </button>
      </div>
    </section>
  );
}
