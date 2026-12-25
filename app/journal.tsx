"use client";
import { useEffect, useRef, useState } from "react";
import {
  Mic,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Phone,
  LockKeyhole,
  Plus,
  Trash2,
  Copy,
  Check,
  X,
  ChevronLeft,
  Upload,
  Square,
  MessageCircle,
  Languages,
  Feather,
  Flower2,
  Radio,
  TrainFront,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import Ask from "./ask";
import { Search } from "lucide-react";
import { wave } from "../lib/audio";
import { list, remove, save, type Memory } from "../lib/archive";
const samples: Memory[] = [
  [
    "Paati",
    "The blue sari",
    "என் முதல் சம்பளத்துல அம்மாவுக்கு ஒரு நீலப் புடவை வாங்கினேன்.",
    "With my first salary, I bought my mother a blue sari.",
    "Paati, why did you choose blue?",
  ],
  [
    "Appa",
    "The last train home",
    "ஒவ்வொரு வெள்ளிக்கிழமையும் சென்னையிலிருந்து கடைசி ரயில்ல ஊருக்குப் போவேன்.",
    "Every Friday I took the last train home from Chennai.",
    "What could you see from the train window?",
  ],
  [
    "Amma",
    "Jasmine at dawn",
    "காலையில பாட்டி கூட மல்லிப்பூ பறிக்கப் போவேன்.",
    "I used to pick jasmine with my grandmother early in the morning.",
    "What did you do with all the jasmine?",
  ],
  [
    "Thatha",
    "A radio on the roof",
    "எங்க வீட்டில் மொட்டை மாடியில உட்கார்ந்து ரேடியோ கேட்போம்.",
    "We used to sit together on our terrace and listen to the radio.",
    "Which programme did you wait for each week?",
  ],
].map(([speaker, title, transcript, translated, question], i) => ({
  id: "sample" + i,
  speaker,
  title,
  transcript,
  translated,
  question,
  locale: "ta-IN",
  words: [],
  created: 0,
}));
const languages = [
  ["ta-IN", "Tamil"],
  ["mixed", "Tamil + English"],
  ["en-IN", "English"],
];
const lang = (val: string) => languages.find((x) => x[0] === val)?.[1];
const isSample = (m: Memory) => m.id.startsWith("sample");
const empty: Memory = {
  id: "",
  speaker: "",
  created: 0,
  title: "",
  transcript: "",
  translated: "",
  question: "",
  locale: "ta-IN",
  words: [],
};
type View =
  "new" | "review" | "confirm" | "story" | "privacy" | "delete" | "reply";
function Mark() {
  return (
    <svg
      viewBox="0 0 42 44"
      width="40"
      height="43"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="round"
    >
      <path d="M3 20v5m6-12v18m6-22v25m6-18v23m6-27v22m6-20v17m6-11v5" />
      <path
        d="M21 12Q19 2 31 2Q30 12 21 12"
        fill="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}
function Cover({ m }: { m: Memory }) {
  const I =
    (
      { sample1: TrainFront, sample2: Flower2, sample3: Radio } as Record<
        string,
        typeof Radio
      >
    )[m.id] || AudioLines;
  return (
    <div className={"cover " + (isSample(m) ? m.id : "original")}>
      <I size={33} strokeWidth={1.45} />
    </div>
  );
}
function Player({ m }: { m: Memory }) {
  const [url, setUrl] = useState(""),
    [time, setTime] = useState(-1);
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (m.clip) {
      const src = URL.createObjectURL(m.clip);
      setUrl(src);
      return () => URL.revokeObjectURL(src);
    }
  }, [m.clip]);
  return (
    <>
      {url && (
        <audio
          ref={ref}
          controls
          src={url}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        />
      )}
      <p className="transcript" lang={m.locale === "en-IN" ? "en" : "ta"}>
        {m.transcript}
      </p>
      {url && !!m.words.length && (
        <details>
          <summary>Jump to a word</summary>
          {m.words.map((w, i) => (
            <button
              className={
                "word " + (w.start <= time && time < w.end ? "current" : "")
              }
              key={i}
              onClick={() => {
                const a = ref.current;
                if (a) {
                  a.currentTime = Math.max(0, w.start - 0.15);
                  void a.play();
                }
              }}
            >
              {w.text}
            </button>
          ))}
        </details>
      )}
    </>
  );
}
async function request(route: string, body: Blob | string) {
  const r = await fetch("/api/" + route, {
    method: "POST",
    body,
    headers: {
      "x-echo-request": "story",
      "Content-Type":
        typeof body === "string" ? "application/json" : "audio/wav",
    },
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Please try again.");
  return data;
}
export default function Journal({ live }: { live: boolean }) {
  const [memories, setMemories] = useState<Memory[]>([]),
    [tab, setTab] = useState("journal"),
    [view, setView] = useState<View | null>(null);
  const [draft, setDraft] = useState(empty),
    [selected, setSelected] = useState(samples[0]);
  const [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  const [seconds, setSeconds] = useState(0),
    [recording, setRecording] = useState(false),
    [storageError, setStorageError] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null),
    timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined),
    modal = useRef<HTMLDialogElement>(null),
    file = useRef<HTMLInputElement>(null);
  const all = [...memories, ...samples],
    main = all[0];
  const openQuestions = all.filter(
    (m) => !memories.some((r) => r.replyTo === m.id),
  );
  const rest = all.slice(1);
  function navigate(next: string) {
    history.replaceState(
      null,
      "",
      location.pathname +
        location.search +
        (next === "journal" ? "" : "#" + next),
    );
    setTab(next);
  }
  useEffect(() => {
    const sync = () =>
      setTab(
        ["#ask", "#calls"].includes(location.hash)
          ? location.hash.slice(1)
          : "journal",
      );
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const refresh = async () => {
    try {
      setMemories(await list());
    } catch {
      setStorageError(true);
    }
  };
  useEffect(() => {
    void refresh();
    return () => {
      clearInterval(timer.current);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    if (view) {
      modal.current?.showModal();
      modal.current?.scrollTo(0, 0);
    } else modal.current?.close();
    setCopied(false);
    setError("");
  }, [view]);
  function open(m: Memory) {
    setSelected(m);
    setView("story");
    modal.current?.scrollTo(0, 0);
    setCopied(false);
  }
  function begin(parent?: Memory) {
    setDraft({
      ...empty,
      replyTo: parent?.id,
      speaker: parent?.speaker || "",
      locale: parent?.locale || "ta-IN",
    });
    setConsent(false);
    setView("new");
    setSeconds(0);
  }
  function stop(discard = false) {
    clearInterval(timer.current);
    const r = recorder.current;
    if (r) {
      if (discard) r.onstop = null;
      if (r.state !== "inactive") r.stop();
      r.stream.getTracks().forEach((t) => t.stop());
    }
    recorder.current = null;
    setRecording(false);
  }
  function close() {
    if (busy) return;
    stop(true);
    setView(null);
    setDraft(empty);
    setSelected(samples[0]);
  }
  async function run(label: string, action: () => Promise<void>) {
    setError("");
    setBusy(label);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy("");
    }
  }
  async function load(b: Blob) {
    await run("Preparing your clip", async () => {
      const clip = await wave(b);
      setDraft((d) => ({ ...d, clip, transcript: "", words: [] }));
      setSeconds(0);
    });
  }
  async function record() {
    if (recording) {
      stop();
      return;
    }
    await run("Waiting for your microphone", async () => {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw Error(
          "Recording is unavailable here. Try uploading a voice note.",
        );
      const stream = await navigator.mediaDevices
        .getUserMedia({ audio: true })
        .catch(() => {
          throw Error(
            "Allow microphone access, or upload a voice note instead.",
          );
        });
      try {
        const r = new MediaRecorder(stream),
          chunks: Blob[] = [];
        recorder.current = r;
        r.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        r.onstop = () => {
          clearInterval(timer.current);
          stream.getTracks().forEach((t) => t.stop());
          setRecording(false);
          void load(new Blob(chunks, { type: r.mimeType }));
        };
        r.start();
        setRecording(true);
        setSeconds(0);
        const start = Date.now();
        timer.current = setInterval(() => {
          const sec = (Date.now() - start) / 1000;
          setSeconds(Math.floor(sec));
          if (sec >= 24.7) stop();
        }, 100);
      } catch {
        stream.getTracks().forEach((t) => t.stop());
        throw Error("Try uploading an audio file instead.");
      }
    });
  }
  function transcribe() {
    if (!draft.clip || !consent) return;
    const clip = draft.clip;
    void run("Transcribing with Saaras", async () => {
      const r = await request("transcribe?locale=" + draft.locale, clip);
      setDraft({ ...draft, ...r });
      setView("review");
    });
  }
  function enrich() {
    void run("Translating and finding a question", async () => {
      const r = await request(
        "story",
        JSON.stringify({ locale: draft.locale, transcript: draft.transcript }),
      );
      setDraft({ ...draft, ...r });
      setView("confirm");
    });
  }
  function store() {
    void run("Saving on this device", async () => {
      const m = {
        ...draft,
        speaker: draft.speaker.trim(),
        created: Date.now(),
        id: crypto.randomUUID(),
      };
      await save(m);
      await refresh();
      setDraft(empty);
      open(m);
    });
  }
  async function copy(q: string) {
    try {
      await navigator.clipboard.writeText(q);
      setCopied(true);
    } catch {
      setError("Select the question to copy it manually.");
    }
  }
  const parent = all.find(
    (x) => x.id === (view === "story" ? selected : draft).replyTo,
  );
  const replies = memories.filter((x) => x.replyTo === selected.id);
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => navigate("journal")}>
            <Mark />
            EchoRoots
          </button>
          <nav>
            <button
              aria-pressed={tab === "journal"}
              onClick={() => navigate("journal")}
            >
              <BookOpen />
              Journal
            </button>
            <button
              aria-pressed={tab === "ask"}
              onClick={() => navigate("ask")}
            >
              <Search />
              Ask
            </button>
            <button
              aria-pressed={tab === "calls"}
              onClick={() => navigate("calls")}
            >
              <Phone />
              Next calls
            </button>
          </nav>
          <button className="primary" onClick={() => begin()}>
            <Mic />
            Record<span className="wide"> a memory</span>
          </button>
        </div>
      </header>
      <main className="wrap">
        {storageError && (
          <p role="alert">
            Device storage is unavailable. Open in a regular browser window to
            save memories.
          </p>
        )}
        {tab === "ask" ? (
          <Ask
            key={memories.map((m) => m.id).join(",")}
            memories={memories}
            live={live}
            begin={() => begin()}
            covered={!!view}
          />
        ) : tab === "calls" ? (
          <>
            <div className="section">
              <div>
                <div className="kicker">Conversation starters</div>
                <h1>Next calls</h1>
              </div>
              <Phone size={33} />
            </div>
            <p>
              Take a question into your next conversation. Save a separate voice
              note afterward.
            </p>
            {openQuestions.map((m) => (
              <button key={m.id} className="callrow" onClick={() => open(m)}>
                <Cover m={m} />
                <span>
                  <small>
                    {m.speaker} · {m.title}
                    {isSample(m) ? " · Sample" : ""}
                  </small>
                  <strong>{m.question}</strong>
                </span>
                <ArrowUpRight />
              </button>
            ))}
          </>
        ) : (
          <>
            <section className="hero">
              <div
                className="picture"
                role="img"
                aria-label="A grandmother in a blue sari looking out over the sea"
              >
                <span>
                  <Feather size={15} />
                  {isSample(main) ? "Sample story" : "Latest memory"}
                </span>
              </div>
              <div className="feature">
                <div className="kicker">
                  <i /> {main.speaker}’s story
                </div>
                <h1>{main.title}</h1>
                <p
                  lang={main.locale === "en-IN" ? "en" : "ta"}
                  className="tamil"
                >
                  {main.transcript}
                </p>
                <p
                  className="meaning"
                  lang={main.locale === "en-IN" ? "ta" : "en"}
                >
                  {main.translated}
                </p>
                <button className="ink" onClick={() => open(main)}>
                  {isSample(main) ? "Explore the story" : "Open memory"}
                  <ArrowRight />
                </button>
              </div>
            </section>
            <div className="section">
              <h2>Family journal</h2>
              <button className="text" onClick={() => setView("privacy")}>
                <LockKeyhole />
                On this device
              </button>
            </div>
            <section className="grid">
              <button className="add" onClick={() => begin()}>
                <span>
                  <Plus size={22} />
                </span>
                <strong>New memory</strong>
                <small>Record or upload a voice note</small>
              </button>
              {rest.map((m) => (
                <button className="card" key={m.id} onClick={() => open(m)}>
                  <div>
                    <Cover m={m} />
                    <ArrowUpRight size={19} />
                  </div>
                  <strong>{m.title}</strong>
                  <small>
                    {m.speaker} · {isSample(m) ? "Sample" : lang(m.locale)}
                  </small>
                </button>
              ))}
            </section>
          </>
        )}
        <footer>
          <span>EchoRoots &nbsp; / &nbsp; Tamil + English</span>
          <button onClick={() => setView("privacy")}>
            <ShieldCheck /> Privacy &amp; storage
          </button>
        </footer>
      </main>
      <dialog
        ref={modal}
        aria-labelledby="heading"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === modal.current) close();
        }}
      >
        <div className="sheet">
          <div className="bar">
            <div className="kicker">
              <Mark />
              EchoRoots
            </div>
            <button
              className="round"
              disabled={!!busy}
              aria-label="Close"
              onClick={close}
            >
              <X />
            </button>
          </div>
          {view === "privacy" && (
            <>
              <h2 id="heading">Your voice, your choice</h2>
              <p>
                Saved stories stay in this browser on this device. Anyone with
                access to this browser profile can read them. Clearing site data
                erases them.
              </p>
              <p>
                Recordings are previewed locally. When you choose to transcribe,
                the audio passes through our server to Sarvam. After review, the
                transcript goes to Sarvam for translation and a suggested
                question. Asking a question shares the question, selected
                transcripts and speaker labels with Sarvam. Voice search also
                sends your spoken question for English transcription after you
                pause or stop. It is never added to your journal. In
                conversation mode, the mic mutes between questions. Up to four
                recent answered questions and their matching passages go to
                Sarvam for context. Ending the conversation clears this context.
                The audio excerpt is cut on this device. EchoRoots does not
                store these on its server.
              </p>
              <p>
                Only use material you have permission to share with Sarvam. We
                never record calls. Journal samples are fictional. Ask uses a
                licensed Tamil speech sample. Deleting a story removes its local
                copy only.
              </p>
            </>
          )}
          {view === "story" && (
            <>
              <div className="by">
                {selected.speaker} · {lang(selected.locale)}{" "}
                {isSample(selected)
                  ? " · Fictional sample"
                  : " · " + new Date(selected.created).toLocaleDateString()}
              </div>
              <h2 id="heading">{selected.title}</h2>
              {parent && (
                <button className="text" onClick={() => open(parent)}>
                  <ChevronLeft />
                  {parent.title}
                </button>
              )}
              <Player key={selected.id} m={selected} />
              <div className="by">
                <Languages size={15} />{" "}
                {selected.locale === "en-IN" ? "Tamil" : "English"} translation
              </div>
              <p>{selected.translated}</p>
              <aside>
                <div className="kicker">
                  <Phone size={15} />{" "}
                  {replies.length ? "You asked" : "On your next call"}
                </div>
                <strong>{selected.question}</strong>
                {selected.id === "sample0" && (
                  <p lang="ta">பாட்டி, ஏன் நீல நிறத்தைத் தேர்ந்தெடுத்தீங்க?</p>
                )}
                <div className="actions">
                  <button
                    className="text"
                    onClick={() => copy(selected.question)}
                  >
                    {copied ? <Check /> : <Copy />}
                    {copied ? "Copied" : "Copy question"}
                  </button>
                  <button className="text" onClick={() => begin(selected)}>
                    <Mic />
                    Add reply
                  </button>
                </div>
              </aside>
              {replies.map((r) => (
                <button key={r.id} className="linkrow" onClick={() => open(r)}>
                  <MessageCircle />
                  {r.title}
                  <ArrowRight />
                </button>
              ))}
              {selected.id === "sample0" && (
                <button className="linkrow" onClick={() => setView("reply")}>
                  See Paati’s sample reply <ArrowRight />
                </button>
              )}
              {!isSample(selected) && (
                <button
                  className="text danger"
                  onClick={() => setView("delete")}
                >
                  <Trash2 />
                  Delete memory
                </button>
              )}
            </>
          )}
          {view === "reply" && (
            <>
              <h2 id="heading">Why blue?</h2>
              <p className="by">Paati · Fictional follow-up</p>
              <p lang="ta">
                அம்மாவுக்கு கடல் ரொம்பப் பிடிக்கும். அந்த நீலம் கடலை ஞாபகப்படுத்திச்சு.
              </p>
              <p>
                My mother loved the sea. That shade of blue reminded her of it.
              </p>
              <button className="ink" onClick={() => setView("story")}>
                <ChevronLeft />
                Back to the story
              </button>
            </>
          )}
          {view === "delete" && (
            <>
              <h2 id="heading">Delete this memory?</h2>
              <p>
                This removes the audio and story from this browser. Separate
                replies stay in your journal.
              </p>
              <div className="actions">
                <button onClick={() => setView("story")}>Cancel</button>
                <button
                  className="primary"
                  disabled={!!busy}
                  onClick={() =>
                    run("Removing memory", async () => {
                      await remove(selected.id);
                      await refresh();
                      setSelected(samples[0]);
                      setView(null);
                    })
                  }
                >
                  Delete permanently
                </button>
              </div>
            </>
          )}
          {(view === "new" || view === "review" || view === "confirm") && (
            <fieldset disabled={!!busy}>
              {view === "new" && (
                <>
                  <h2 id="heading">
                    {parent ? "Record a reply" : "New memory"}
                  </h2>
                  {parent && <p>{parent.question}</p>}
                  <label>
                    Who’s speaking?
                    <input
                      value={draft.speaker}
                      placeholder="e.g. Paati"
                      maxLength={36}
                      onChange={(e) =>
                        setDraft({ ...draft, speaker: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Language
                    <select
                      value={draft.locale}
                      onChange={(e) =>
                        setDraft({ ...draft, locale: e.target.value })
                      }
                    >
                      {languages.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="rec">
                    {draft.clip ? (
                      <>
                        <Player m={{ ...draft, transcript: "", words: [] }} />
                        <button
                          className="text"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              clip: undefined,
                              transcript: "",
                              words: [],
                            })
                          }
                        >
                          Discard and start over
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className={
                            "primary " + (recording ? "recording" : "")
                          }
                          onClick={record}
                        >
                          {recording ? (
                            <>
                              <Square />
                              Stop · {seconds}s
                            </>
                          ) : (
                            <>
                              <Mic />
                              Start recording
                            </>
                          )}
                        </button>
                        {!recording && (
                          <button
                            className="text"
                            onClick={() => file.current?.click()}
                          >
                            <Upload />
                            Upload audio
                          </button>
                        )}
                        <input
                          type="file"
                          hidden
                          accept="audio/*,.m4a,.webm"
                          ref={file}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void load(f);
                            e.target.value = "";
                          }}
                        />
                        <small>Up to 25 seconds · 8 MB</small>
                      </>
                    )}
                  </div>
                  {live && (
                    <label className="consent">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                      />
                      I have permission to send this audio and transcript to
                      Sarvam for processing.
                    </label>
                  )}
                  {!live && (
                    <p className="notice">
                      Preview mode · The server needs a Sarvam key for live
                      processing. Record and write your own transcript locally
                      or explore a sample.
                    </p>
                  )}
                  {live && (
                    <button
                      className="ink full"
                      disabled={
                        !draft.clip || !consent || !draft.speaker.trim()
                      }
                      onClick={transcribe}
                    >
                      Transcribe with Saaras <ArrowRight />
                    </button>
                  )}
                  {draft.clip && (
                    <button
                      className={live ? "linkrow" : "ink full"}
                      disabled={!draft.speaker.trim()}
                      onClick={() => setView("review")}
                    >
                      Write a transcript on device <ArrowRight />
                    </button>
                  )}
                  {!live && (
                    <button
                      className="linkrow"
                      onClick={() => open(samples[0])}
                    >
                      Explore sample instead <ArrowRight />
                    </button>
                  )}
                </>
              )}
              {view === "review" && (
                <>
                  <h2 id="heading">Check the words</h2>
                  <p>
                    Correct names or phrases before translation. Edited
                    transcripts keep full playback without word jumps.
                  </p>
                  <audio
                    controls
                    ref={(el) => {
                      if (!el || !draft.clip) return;
                      const url = URL.createObjectURL(draft.clip);
                      el.src = url;
                      return () => URL.revokeObjectURL(url);
                    }}
                  />
                  <label>
                    Transcript
                    <textarea
                      maxLength={1500}
                      rows={5}
                      value={draft.transcript}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          transcript: e.target.value,
                          words: [],
                        })
                      }
                    />
                  </label>
                  {live && consent && (
                    <button
                      className="ink full"
                      disabled={draft.transcript.trim().length < 2}
                      onClick={enrich}
                    >
                      Translate &amp; suggest a question <ArrowRight />
                    </button>
                  )}
                  <button
                    className="linkrow"
                    disabled={draft.transcript.trim().length < 2}
                    onClick={() => setView("confirm")}
                  >
                    Write my own translation and question <ArrowRight />
                  </button>
                </>
              )}
              {view === "confirm" && (
                <>
                  <h2 id="heading">Make it yours</h2>
                  <label>
                    Story title
                    <input
                      maxLength={85}
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                    />
                  </label>
                  <p>{draft.transcript}</p>
                  <label>
                    Translation
                    <textarea
                      rows={3}
                      value={draft.translated}
                      onChange={(e) =>
                        setDraft({ ...draft, translated: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Next call question
                    <textarea
                      rows={2}
                      value={draft.question}
                      onChange={(e) =>
                        setDraft({ ...draft, question: e.target.value })
                      }
                    />
                  </label>
                  <button
                    className="ink full"
                    disabled={
                      ![draft.title, draft.translated, draft.question].every(
                        (t) => t.trim(),
                      )
                    }
                    onClick={store}
                  >
                    Save on this device <Check />
                  </button>
                </>
              )}
              {view !== "new" && (
                <button
                  className="linkrow"
                  onClick={() => setView(view === "review" ? "new" : "review")}
                >
                  <ChevronLeft />
                  Back
                </button>
              )}
            </fieldset>
          )}
          {busy && (
            <div role="status">
              <LoaderCircle />
              {busy}…
            </div>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
