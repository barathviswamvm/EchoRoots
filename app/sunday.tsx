"use client";
import Proof, { operations, type ProofItem } from "./proof";
import { useState, useEffect, useRef } from "react";
import {
  Download,
  Flower2,
  Copy,
  Footprints,
  ExternalLink,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import {
  brief,
  packet,
  keepsake,
  readLetter,
  options,
} from "../lib/sunday.mjs";
import sample from "../lib/sample-week.json";
import response from "../lib/sample-letter.json";
const sampleLetter = readLetter(JSON.stringify(response), sample);
type Letter = typeof sampleLetter;
const key = "amma:letter:v1";
function download(content: string, name: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function date(d: string) {
  return new Date(d + "T12:00:00").toLocaleDateString("en-GB", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export default function Sunday({
  today,
  steps,
  flowers,
  stories,
  language,
  pinned,
  pin,
}: {
  today: string;
  steps: number;
  flowers: number;
  stories: Memory[];
  language: string;
  pinned: boolean;
  pin: (l: Letter, lang: string) => void;
}) {
  const [mode, show] = useState<"sample" | "write" | "read">("sample");
  const [trial, simulate] = useState(false);
  const [saved, keep] = useState<Letter | null>(null),
    [preview, set] = useState<Letter | null>(null);
  const [lang, choose] = useState(language),
    [bits, change] = useState(["", ""]),
    [raw, paste] = useState(""),
    [msg, say] = useState("");
  const paper = useRef<HTMLElement>(null),
    root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      const x = keepsake.safeParse(
        JSON.parse(localStorage.getItem(key) || "null"),
      );
      if (x.success) {
        keep(x.data);
        if (location.hash !== "#sunday") {
          set(x.data);
          show("read");
        }
      }
    } catch {}
  }, []);
  useEffect(() => {
    root.current?.closest("dialog")?.scrollTo(0, 0);
    say("");
  }, [mode]);
  const letter = mode === "sample" ? sampleLetter : preview;
  const week = trial
    ? sample
    : packet({
        week: today,
        language: options.find(([id]) => id === lang)?.[1] || "English",
        steps,
        flowers,
        excerpts: bits.map((b) => b.trim()).filter(Boolean),
      });
  const code =
    options.find(([, name]) => name === letter?.language)?.[0] || "en";
  function edit(i: number, value: string) {
    change(bits.map((v, j) => (i === j ? value.slice(0, 240) : v)));
    say("");
    paste("");
  }
  function review() {
    try {
      set(readLetter(raw, week));
      show("read");
    } catch (e) {
      say((e as Error).message);
    }
  }
  function store(l: Letter | null) {
    try {
      if (l) localStorage.setItem(key, JSON.stringify(l));
      else localStorage.removeItem(key);
      keep(l);
      say(l ? "Saved on this device." : "Removed from this device.");
    } catch {
      say("Device storage unavailable. Download your letter instead.");
    }
  }
  function souvenir() {
    if (!paper.current || !letter) return;
    const page =
      '<!doctype html><html lang="' +
      code +
      '"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Walk with Amma · Sunday Letter</title><style>body{color:#153f38;background:#faf6e9;margin:7% auto;max-width:34em;padding:6%;font:20px/1.6 Georgia,serif;border-block:4px double #bb8c46}small,b{display:block;color:#994321;font:600 13px/1.5 system-ui;letter-spacing:1px;text-transform:uppercase}h2{font-size:2em;margin:10px 0}p{white-space:pre-line;overflow-wrap:anywhere}svg{display:none}footer{margin-top:2em;font:14px system-ui}</style>' +
      paper.current.outerHTML +
      "<footer>Walk with Amma · Created with Sarvam Cowork</footer></html>";
    download(
      page,
      "Sunday-" + letter.week + ".html",
      "text/html;charset=utf-8",
    );
  }
  return (
    <div className="sunday" ref={root}>
      {mode === "write" ? (
        <>
          {trial ? (
            <>
              <h2>A week by the river</h2>
              <p className="smallprint">
                Fictional week · 20 Dec 2026 · English
              </p>
              <div className="speechline">3,400 steps · 5 of 7 flowers</div>
              {sample.excerpts.map((v) => (
                <p key={v}>{v}</p>
              ))}
            </>
          ) : (
            <>
              <h2>Gather your week</h2>
              <p className="smallprint">
                Seven days ending {date(today)} ·{" "}
                {steps.toLocaleString("en-IN")} steps · {flowers}/7 flowers.
                Demo steps stay out.
              </p>
              <label>
                Letter language
                <select
                  value={lang}
                  onChange={(e) => {
                    choose(e.target.value);
                    paste("");
                    say("");
                  }}
                >
                  {options.map(([v, n]) => (
                    <option key={v} value={v}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              {bits.map((bit, i) =>
                i === 0 || bits[0] || bit ? (
                  <div key={i}>
                    {stories.length > 0 && (
                      <select
                        value=""
                        aria-label={"Choose memory " + (i + 1)}
                        onChange={(e) => {
                          const m = stories.find(
                            (s) => s.id === e.target.value,
                          );
                          if (m) edit(i, m.translated || m.transcript);
                        }}
                      >
                        <option value="">
                          From this week’s unlocked stories…
                        </option>
                        {stories.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title}
                          </option>
                        ))}
                      </select>
                    )}
                    <label>
                      Memory {i + 1} · optional
                      <textarea
                        maxLength={240}
                        placeholder="A detail you want to keep…"
                        rows={2}
                        value={bit}
                        onChange={(e) => edit(i, e.target.value)}
                      />
                    </label>
                  </div>
                ) : null,
              )}
            </>
          )}
          <p className="smallprint">
            Review the totals and words above. Share only with permission. The
            request goes to your clipboard. Paste it in Cowork when ready. Audio
            and diary entries are excluded.
          </p>
          <details>
            <summary>Review the exact request</summary>
            <pre>{brief(week)}</pre>
            <button
              onClick={() =>
                download(
                  JSON.stringify(week, null, 2),
                  "week.json",
                  "application/json",
                )
              }
            >
              Download week.json
            </button>
          </details>
          <p className="smallprint">
            First time? Unzip the{" "}
            <a href="/amma-sunday-letter.zip" download>
              Sunday Letter skill
            </a>
            . In{" "}
            <a
              href="https://indus.sarvam.ai/indus/skills"
              target="_blank"
              rel="noreferrer"
            >
              Cowork Skills
            </a>
            , choose New skill → Upload and select SKILL.md.
          </p>
          <div className="postActions">
            <button
              className="ink"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(brief(week));
                  say("Copied. Paste into a new Cowork chat.");
                } catch {
                  say("Open the request above to copy it manually.");
                }
              }}
            >
              <Copy size={16} />
              Copy request
            </button>
            <a
              href="https://indus.sarvam.ai/indus/"
              target="_blank"
              rel="noreferrer"
            >
              Open Cowork <ExternalLink size={14} />
            </a>
          </div>
          <p className="smallprint">
            {msg.startsWith("Copied.") || msg.includes("manually") ? (
              <strong role="status">{msg} </strong>
            ) : (
              "Paste into chat. "
            )}
            If prompted, choose Use → Continue. Return here with the JSON reply.
          </p>
          <label>
            Cowork reply
            <textarea
              rows={2}
              maxLength={8192}
              placeholder="Paste the JSON here"
              value={raw}
              onChange={(e) => {
                paste(e.target.value);
                say("");
              }}
            />
          </label>
          <div className="postActions">
            <button className="ink" disabled={!raw.trim()} onClick={review}>
              Preview letter
            </button>
            <button onClick={() => show("sample")}>See example</button>
          </div>
        </>
      ) : (
        letter && (
          <>
            <article className="postPaper" ref={paper} lang={code}>
              <small>
                {mode === "sample" || trial ? "Fictional week" : "Week ending"}{" "}
                · {date(letter.week)}
              </small>
              <h2>Amma’s Sunday Letter</h2>
              <div className="postCount">
                <Flower2 size={19} /> {letter.steps.toLocaleString("en-IN")}{" "}
                steps · {letter.flowers} of 7 flowers
              </div>
              <p>{letter.letter}</p>
              <b>Ask together</b>
              <p>{letter.question}</p>
              <b>Next 500 steps</b>
              <p>{letter.notice}</p>
            </article>
            <Proof items={[{ service: "Cowork", ms: 0 }]} />
            <div className="postActions">
              <button className="ink" onClick={() => pin(letter, code)}>
                <Footprints size={17} />
                {pinned ? "Replace challenge" : "Pin to Today"}
              </button>
              <button onClick={souvenir}>
                <Download size={16} />
                Download
              </button>
            </div>
            <p className="smallprint">
              {mode === "sample"
                ? "Sample written by Sarvam Cowork. "
                : "Review AI suggestions first. "}
              Walk somewhere safe, then answer the question with a voice note.
            </p>
            {mode === "read" && !trial && (
              <button onClick={() => store(letter === saved ? null : letter)}>
                {letter === saved
                  ? "Remove saved copy"
                  : saved
                    ? "Replace saved letter"
                    : "Save on this device"}
              </button>
            )}
            <button
              className="compose"
              onClick={() => {
                if (trial) paste("");
                simulate(false);
                show("write");
              }}
            >
              {mode === "sample" || trial
                ? "Create my letter"
                : "Review my week"}
            </button>
            {mode === "sample" && (
              <button
                onClick={() => {
                  simulate(true);
                  paste("");
                  show("write");
                }}
              >
                Try the sample in Cowork
              </button>
            )}
          </>
        )
      )}
      {saved && (mode !== "read" || saved !== preview) && (
        <button
          onClick={() => {
            if (trial) paste("");
            simulate(false);
            set(saved);
            show("read");
          }}
        >
          Open saved letter
        </button>
      )}
      {msg && !msg.startsWith("Copied.") && !msg.includes("manually") && (
        <p className="speechline" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
