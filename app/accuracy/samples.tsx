"use client";
import { useEffect, useRef, useState } from "react";
import { excerpt } from "../../lib/evidence.mjs";
import { ArrowUpRight, Check, CircleAlert } from "lucide-react";
import s from "./accuracy.module.css";

type Result = {
  code: string;
  label: string;
  title: string;
  src: string;
  words: { text: string; start: number; end: number }[];
  caption: string;
  question: string;
  expected: number[];
  pass: boolean;
  result: string;
  elapsed: number;
  missing: string;
  silent: boolean;
  rejectedMs: number;
};
const seconds = (ms: number) => (ms / 1000).toFixed(2) + " s";

// The highlighted range is the independently labelled answer, including for
// the three missed requests. Never misrepresent it as live model output.
function Recording({ row }: { row: Result }) {
  const [part, setPart] = useState<string>();
  const [mode, setMode] = useState<"full" | "clip">("full");
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const audio = player.current;
    let url: string | undefined;
    async function split() {
      const response = await fetch(row.src, { signal: controller.signal });
      if (!response.ok) throw Error();
      const clip = await excerpt(
        await response.blob(),
        row.words,
        row.expected[0],
        row.expected[1],
      );
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(clip.audio);
      setPart(url);
    }
    void split().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      audio?.pause();
      if (url) URL.revokeObjectURL(url);
    };
  }, [row]);
  return (
    <>
      <div className={s.modes} role="group" aria-label="Choose audio">
        <button
          type="button"
          aria-pressed={mode === "full"}
          onClick={() => setMode("full")}
        >
          Full story
        </button>
        <button
          type="button"
          aria-pressed={mode === "clip"}
          disabled={!part}
          onClick={() => setMode("clip")}
        >
          Expected clip
        </button>
      </div>
      <audio
        ref={player}
        controls
        preload="metadata"
        src={mode === "clip" ? part : row.src}
        aria-label={
          (mode === "clip" ? "Expected clip · " : "Full recording · ") +
          row.title
        }
      />
      {failed && <small>Clip unavailable. Try the full recording.</small>}
    </>
  );
}

export default function Samples({ rows }: { rows: Result[] }) {
  const [selected, setSelected] = useState(rows[0].code);
  const row = rows.find((r) => r.code === selected)!;
  const [from, to] = row.expected;
  const start = row.words[from].start;
  const end = row.words[to].end;
  return (
    <section className={s.inspect}>
      <div className={s.languages} role="group" aria-label="Story language">
        {rows.map(({ code, label }) => (
          <button
            type="button"
            key={code}
            lang={code}
            aria-pressed={code === selected}
            onClick={() => setSelected(code)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={s.details} aria-live="polite" key={row.code}>
        <div className={s.story}>
          <small>Fictional recording · {row.label}</small>
          <h2 lang={row.code}>{row.title}</h2>
          <Recording row={row} />
          <div lang={row.code} className={s.words}>
            {row.words
              .slice(0, from)
              .map((w) => w.text)
              .join(" ")}{" "}
            <mark>
              {row.words
                .slice(from, to + 1)
                .map((w) => w.text)
                .join(" ")}
            </mark>{" "}
            {row.words
              .slice(to + 1)
              .map((w) => w.text)
              .join(" ")}
          </div>
          <small>
            Expected answer · {start.toFixed(2)}–{end.toFixed(2)} s
          </small>
          {row.code !== "en" && <p>{row.caption}</p>}
        </div>
        <div className={s.results}>
          <small>Question with an answer · After update</small>
          <p lang={row.code}>{row.question}</p>
          <div className={row.pass ? s.good : s.miss}>
            {row.pass ? <Check size={18} /> : <CircleAlert size={18} />}
            {row.pass
              ? "Exact source words"
              : row.result === "error"
                ? "Request failed"
                : "No answer returned"}{" "}
            · {seconds(row.elapsed)}
          </div>
          <hr />
          <small>Detail missing from the story · Earlier run</small>
          <p lang={row.code}>{row.missing}</p>
          <div className={row.silent ? s.good : s.miss}>
            {row.silent ? <Check size={18} /> : <CircleAlert size={18} />}
            {row.silent ? "Correctly declined" : "Check failed"} ·{" "}
            {seconds(row.rejectedMs)}
          </div>
          <a href={"/?lang=" + row.code + "#stories"} lang={row.code}>
            {guidesText[row.code]} <ArrowUpRight size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}
const guidesText: Record<string, string> = {
  en: "Explore the stories",
  hi: "कहानियाँ सुनें",
  ta: "கதைகளைக் கேளுங்கள்",
  te: "కథలు వినండి",
  kn: "ಕಥೆಗಳನ್ನು ಕೇಳಿ",
  ml: "കഥകൾ കേൾക്കൂ",
  mr: "गोष्टी ऐका",
  bn: "গল্প শুনুন",
  gu: "વાર્તાઓ સાંભળો",
  pa: "ਕਹਾਣੀਆਂ ਸੁਣੋ",
  or: "ଗପ ଶୁଣନ୍ତୁ",
};
