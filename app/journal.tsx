"use client";
import { useCopy } from "./ui";

import {WalkTools} from "./first-walk";
import Proof, { operations, type ProofItem } from "./proof";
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
  Play,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import { Translation, forgetDub } from "./translation";
import Ask from "./ask";

import { wave } from "../lib/audio";
import { list, remove, save, type Memory } from "../lib/archive";
import Trail, { samples, useSamples } from "./trail";
import useWalk from "./use-walk";
import {
  ChartNoAxesColumn,
  Flower2,
  UsersRound,
  Headphones,
  Sparkles,
} from "lucide-react";
import { useSharedDays } from "./growth";
import Together from "./together";
import Field from "./field";
import FamilyWeek from "./family-week";
import { readPlan, planKey } from "../lib/fitness.mjs";
import Parent from "./parent";
import "./shell.css";
import Tour from "./tour";
import Minute from "./minute";
import DeviceCheck from "./device-check";
import FutureSelf from "./future-self";
import Childhood, { trailWords } from "./childhood";
import FirstTwenty from "./first-twenty";
import Conversation,{conversationTitle} from "./conversation";
import { LanguageProvider, useLanguage, LanguageControl } from "./ui";
import { FamilySheet, PairCard, useFamily } from "./family";
import Relay, { ready } from "./relay";
import { Footprints, HeartHandshake, MessagesSquare } from "lucide-react";
import { eligible } from "../lib/evidence.mjs";
import {
  languages as automatic,
  supported,
  nameOf,
  htmlLanguage,
} from "../lib/locales.mjs";
import { captureQuestion, QuietMic } from "../lib/question";
const languages = [...automatic, ["other", "Other · manual"]];
const lang = nameOf;
import {isDemoStory as isSample} from "../lib/journey.mjs";
import {guides} from "../lib/guides";
import WalkStories from "./walk-stories";
import {queueFor} from "../lib/family-stories";
import {FamilyNames, useFamilyName} from "./family-name";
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
  "new" | "review" | "confirm" | "story" | "privacy" | "delete";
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
  return (
    <div className="cover original">
      {m.relayStart !== undefined ? <HeartHandshake /> : <AudioLines />}
    </div>
  );
}
function Player({ m }: { m: Memory }) {
  const ui = useCopy();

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
      <p className="transcript" lang={htmlLanguage(m.locale)}>
        {m.transcript}
      </p>
      {url && !!m.words.length && (
        <details>
          <summary>{ui("Jump to a word")}</summary>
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
  return { ...data, proof: operations(r) };
}
export default function Journal(props: { live: boolean; voice: boolean }) {
  return (
    <LanguageProvider>
      <FamilyNames><JournalBody {...props} /></FamilyNames>
    </LanguageProvider>
  );
}
function JournalBody({ live, voice }: { live: boolean; voice: boolean }) {
  const ui = useCopy();

  const [memories, setMemories] = useState<Memory[]>([]),
    [tab, setTab] = useState("walk"),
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
  const [focus, setFocus] = useState("");
  const { language: guideCode, change: chooseGuide } = useLanguage();
  const {brand, edit:editName}=useFamilyName();
  const [workoutPlan,planWorkout]=useState<{minutes:number;voice:string}|null>(null);
  const mine = memories.filter((m) => m.relayStart === undefined);
  const demoIds=queueFor(guideCode).map(s=>s.id);
  const ids=[...mine.map(m=>m.id),...demoIds];
  const walk=useWalk(ids,demoIds);
  const stock=useSamples(guideCode, Object.values(walk.days).flatMap(d=>d.unlocked));
  const usable = memories.filter((m) => ready(m, walk.total));
  const all = [...usable, ...stock];
  const available = all.filter(
    (m) =>
      eligible(m) &&
      (isSample(m)
        ? (walk.demo && focus === "amma0" && m.id === focus) ||
          walk.day.unlocked.includes(m.id) ||
          (!walk.demo &&
            Object.values(walk.days).some((d) => d.unlocked.includes(m.id)))
        : !walk.demo),
  );
  const auto = live && supported(draft.locale);
  const dictation = useRef<AbortController | null>(null);
  const [diaryNotice, setDiaryNotice] = useState("");
  const [listening, setListening] = useState(false);
  useEffect(() => {
    function cancel() {
      if (document.hidden) dictation.current?.abort();
    }
    document.addEventListener("visibilitychange", cancel);
    return () => {
      document.removeEventListener("visibilitychange", cancel);
      dictation.current?.abort();
    };
  }, []);
  function askStory(m: Memory) {
    close();
    navigate("ask");
    setFocus(m.id);
  }
  function navigate(next: string) {
    history.replaceState(
      null,
      "",
      location.pathname + location.search + (next === "walk" ? "" : "#" + next),
    );
    setFocus("");
    setTab(next);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const sync = () => {
      // The field sheet overlays a walk. Preserve the active player and
      // the walker’s autoplay choice while they start an observation.
      if (location.hash === "#field") return;
      if(location.hash==="#tomorrow"){
        try { sessionStorage.setItem("amma:open-tomorrow","1"); }catch{}
        history.replaceState(null,"",location.pathname+location.search+"#beside");
        window.dispatchEvent(new Event("amma:tomorrow"));
      } else if(["#walk","#beside","#conversation","#childhood","#future","#together"].includes(location.hash)) {
        window.scrollTo({top:0,behavior:"instant"});
      }
      setTab(
        location.hash.startsWith("#pocket=") || location.hash === "#pocket" || location.hash === "#impact" ? "insights" :
        location.hash.startsWith("#circle=") || location.hash === "#generations" || location.hash === "#beside"
          ? "together"
          : [
                "#ask",
                "#relay",
                "#journal",
                "#conversation",
                "#childhood",
                "#future",
                "#together",
                "#insights",
                "#garden",
                "#studio",
                "#amma",
              ].includes(location.hash)
            ? location.hash.slice(1)
            : "walk",
      );
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    function solo(e: Event) {
      if (e.target instanceof HTMLAudioElement)
        document.querySelectorAll<HTMLAudioElement>("audio").forEach((a) => {
          if (a !== e.target && !a.paused) a.pause();
        });
    }
    document.addEventListener("play", solo, true);
    return () => document.removeEventListener("play", solo, true);
  }, []);
  const refresh = async () => {
    try {
      setMemories(await list());
    } catch {
      setStorageError(true);
    }
  };

  const [special, openSpecial] = useState<"minute" | "stories" | "check" | "twenty" | null>(null);
  function launchSample(mode: "minute" | "stories" | "check" | "twenty") {
    walk.pause();
    document
      .querySelectorAll<HTMLMediaElement>("main audio,main video")
      .forEach((a) => a.pause());
    openSpecial(mode);
  }
  useEffect(() => {
    const receive = (e: Event) => {
      chooseGuide((e as CustomEvent).detail);
      setTab("amma");
    };
    window.addEventListener("amma-invite", receive);
    return () => window.removeEventListener("amma-invite", receive);
  }, []);
  const [dailyGoal, setDailyGoal] = useState(1500),
    [tour, setTour] = useState(false);
  useEffect(() => {
    function restore() {
      try { setDailyGoal(readPlan(localStorage.getItem(planKey)).goal); } catch {}
    }
    restore();
    window.addEventListener("storage", restore);
    return () => window.removeEventListener("storage", restore);
  }, []);
  const family = useFamily(
    walk.days,
    walk.today,
    walk.total,
    dailyGoal,
    refresh,
  );
  useSharedDays(walk.days, walk.today, family.partner?.steps);
  useEffect(() => {
    const solo = (event: Event) => {
      event.preventDefault();
      if (walk.demo) walk.toggleDemo();
      navigate("walk");
      if (!walk.active && !walk.loading) void walk.start();
    };
    window.addEventListener("amma:start-solo", solo);
    return () => window.removeEventListener("amma:start-solo", solo);
  });
  function showTour() {
    document
      .querySelectorAll<HTMLMediaElement>("main audio,main video")
      .forEach((a) => a.pause());
    setTour(true);
  }
  useEffect(() => {
    const launch = () => {
      if(location.hash==="#twenty"){
        history.replaceState(null, "", location.pathname+location.search);
        launchSample("twenty");
      } else if (location.hash === "#stories" || location.hash === "#check" || location.hash === "#minute") {
        const mode = location.hash==="#stories" ? "stories" : location.hash === "#minute" ? "minute" : "check";
        history.replaceState(null, "", location.pathname + location.search);
        launchSample(mode);
      } else if (location.hash === "#experience") {
        history.replaceState(null, "", location.pathname);
        showTour();
      }
    };
    launch();
    window.addEventListener("hashchange", launch);
    return () => window.removeEventListener("hashchange", launch);
  }, []);
  useEffect(() => {
    if (family.visible)
      document
        .querySelectorAll<HTMLMediaElement>("main audio")
        .forEach((a) => a.pause());
  }, [family.visible]);
  useEffect(() => {
    void refresh();
    return () => {
      clearInterval(timer.current);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    if (view) {
      document
        .querySelectorAll<HTMLAudioElement>("main audio")
        .forEach((a) => a.pause());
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
  const [promptText, setPromptText] = useState("");
  function begin(parent?: Memory, guide?: string, topic = "") {
    setPromptText(topic);
    setDiaryNotice("");
    guide ||= guideCode;
    setDraft({
      ...empty,
      replyTo: parent?.id,
      speaker: parent?.speaker || "",
      locale:
        parent?.locale ||
        (guide && supported(guide + "-IN") ? guide + "-IN" : "ta-IN"),
    });
    setConsent(false);
    if (walk.demo) walk.toggleDemo();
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
    if (busy) {
      dictation.current?.abort();
      return;
    }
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
      setDraft((d) => ({
        ...d,
        clip,
        transcript: "",
        words: [],
        diary: undefined,
      }));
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
  async function diary() {
    if (!auto || !consent || busy || recording || !draft.speaker.trim()) return;
    setDiaryNotice("");
    await run("Preparing diary", async () => {
      let clip = draft.clip;
      if (!clip) {
        const ctl = new AbortController();
        dictation.current = ctl;
        setListening(true);
        try {
          const ctx = new AudioContext();
          try {
            void ctx.resume().catch(() => {});
            setBusy("Waiting for the microphone");
            const blob = await captureQuestion(ctx, ctl.signal, ({ elapsed }) =>
              setBusy("Listening · " + elapsed + "s · Pause to finish"),
            );
            ctl.signal.throwIfAborted();
            clip = await wave(blob);
            ctl.signal.throwIfAborted();
            setDraft({
              ...draft,
              clip,
              diary: undefined,
              words: [],
              transcript: "",
            });
          } finally {
            void ctx.close();
          }
        } catch (e) {
          if (ctl.signal.aborted) return;
          if (e instanceof QuietMic)
            throw Error("No speech detected. Try dictating again.");
          throw Error(
            "Couldn’t record. Allow the microphone or upload a voice note.",
          );
        } finally {
          dictation.current = null;
          setListening(false);
        }
      }
      setBusy(
        "Writing a diary note with Dictate and timing the recording with Saaras",
      );
      const [note, timing] = await Promise.allSettled([
        request("dictate?locale=" + draft.locale, clip),
        request("transcribe?locale=" + draft.locale, clip),
      ]);
      if (note.status === "rejected" && timing.status === "rejected")
        throw note.reason;
      const timed =
        timing.status === "fulfilled"
          ? timing.value
          : { transcript: "", words: [] };
      const clean = note.status === "fulfilled" ? note.value : null;
      setDraft({
        ...draft,
        clip,
        ...timed,
        proof: [...(timed.proof || []), ...(clean?.proof || [])],
        diary: clean?.diary,
      });
      setDiaryNotice(
        [
          clean
            ? clean.raw
              ? "Dictate returned raw text. Review the wording."
              : ""
            : "Dictate unavailable. Your timed transcript is still here.",
          timed.words?.length
            ? ""
            : "Timing unavailable. Enter the transcript below for full playback.",
        ]
          .filter(Boolean)
          .join(" "),
      );
      setView("review");
    });
  }
  function transcribe() {
    setDiaryNotice("");
    if (!draft.clip || !consent) return;
    const clip = draft.clip;
    void run("Transcribing with Saaras", async () => {
      const r = await request("transcribe?locale=" + draft.locale, clip);
      setDraft({ ...draft, ...r, proof: [...(draft.proof || []), ...r.proof] });
      setView("review");
    });
  }
  function enrich() {
    void run("Translating and finding a question", async () => {
      const r = await request(
        "story",
        JSON.stringify({ locale: draft.locale, transcript: draft.transcript, uiLanguage: guideCode }),
      );
      setDraft({ ...draft, ...r, proof: [...(draft.proof || []), ...r.proof] });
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
  const replies = usable.filter((x) => x.replyTo === selected.id);
  if (tab === "amma")
    return (
      <Parent
        w={walk}
        family={family}
        stories={usable}
        stock={stock}
        refresh={refresh}
        live={live}
        initial={guideCode}
        onLanguage={chooseGuide}
        exit={() => navigate("walk")}
      />
    );
  const area =
    tab === "future" ? "walk" :
    tab === "ask" || tab === "studio" || tab === "conversation" || tab === "childhood"
      ? "journal"
      : tab === "relay"
        ? "together"
        : tab;
  const navItems = [
    ["walk", "Today", Footprints],
    ["together", "Together", UsersRound],
    ["journal", "Memories", BookOpen],
    ["garden", "Garden", Flower2],
    ["insights", "Insights", ChartNoAxesColumn],
  ] as const;
  const memoryItems = [
    ["journal", "Stories", BookOpen],
    ["ask", "Ask", MessagesSquare],
    ["studio", "Studio", Sparkles],
  ] as const;
  return (
    <>
      <header className="appHead">
        <div className="wrap top">
          <button className="brand" onClick={() => navigate("walk")}>
            <Mark />
            <span className="familyBrand" translate="no">{brand}</span>
          </button>
          <nav aria-label={ui("Main")}>
            {navItems.map(([id, label, Icon]) => (
              <button
                key={id}
                aria-pressed={id === area}
                onClick={() => navigate(id)}
              >
                <Icon />
                {ui(label)}
              </button>
            ))}
          </nav>
          <div className="headTools">
            <button
              className="parentSwitch"
              onClick={() => {
                if (walk.demo) walk.toggleDemo();
                navigate("amma");
              }}
            >
              <Headphones size={17} /> {ui("Amma mode")}
            </button>
            <button className="ink" onClick={() => begin()}>
              <Mic />
              <span>{ui("Record")}</span>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <WalkTools tab={tab} goal={dailyGoal} walk={walk} onGoal={setDailyGoal} />
        {tab !== "walk" && (tab !== "childhood" || walk.demo) &&
          (tab !== "together" || walk.demo || !family.partner) &&
          (walk.active || walk.demo) && (
            <div className="walkstatus">
              {walk.demo
                ? ui("Demo · simulated steps")
                : ui("Walking · ") + walk.day.steps + ui(" steps")}{" "}
              <button
                onClick={() => {
                  if (walk.demo) walk.toggleDemo();
                  else walk.pause();
                  navigate("walk");
                }}
              >
                {walk.demo ? ui("Exit demo") : ui("Pause walk")}
              </button>
            </div>
          )}
        {storageError && (
          <p role="alert">
            {ui(
              "Device storage is unavailable. Open in a regular browser window to save memories.",
            )}
          </p>
        )}
        {area === "journal" && tab !== "childhood" && (
          <div className="memoryNav" aria-label={ui("Memory tools")}>
            {memoryItems.map(([id, label, Icon]) => (
              <button
                key={id}
                aria-pressed={id === tab}
                onClick={() => navigate(id)}
              >
                <Icon size={17} />
                {ui(label)}
              </button>
            ))}
          </div>
        )}
        {family.incomingQuestion && (area === "walk" || tab === "together") && (
          <div className="askRibbon">
            <MessagesSquare />
            <div>
              <small>{family.partner?.name} asked</small>
              <strong>{family.incomingQuestion}</strong>
            </div>
            <button
              className="ink"
              onClick={() =>
                begin(undefined, guideCode, family.incomingQuestion)
              }
            >
              {ui("Record reply")}
            </button>
            <button
              aria-label={ui("Dismiss question")}
              onClick={family.dismissQuestion}
            >
              <X />
            </button>
          </div>
        )}
        {tab === "future" ? (
          <FutureSelf walk={walk} goal={dailyGoal} back={()=>navigate("walk")}
            covered={!!view || tour || !!special || family.visible}/>
        ) : tab === "childhood" ? (
          <Childhood walk={walk} goal={dailyGoal} mine={mine} live={live}
            covered={!!view || tour || !!special || family.visible}
            record={()=>begin(undefined,guideCode)}
            back={()=>navigate("walk")} />
        ) : tab === "conversation" ? (
          <Conversation key={guideCode} language={guideCode}/>
        ) : tab === "together" ? (
          <>
            {family.session?.outgoing && (
              <div className="askRibbon">
                <MessagesSquare />
                <div>
                  <small>{ui("Your latest question · Shared on sync")}</small>
                  <strong>{family.session.outgoing.text}</strong>
                </div>
                <button onClick={() => family.changeQuestion()}>
                  {ui("Clear question")}
                </button>
              </div>
            )}
            <Together
              today={walk.today} days={walk.days} onGoal={setDailyGoal}
              notice={walk.notice}
              family={family}
              total={walk.total}
              active={walk.active}
              onWalk={() => {
                if (walk.demo) walk.toggleDemo();
                if (walk.active) walk.pause();
                else void walk.start();
              }}
            />
            <button className="linkrow" onClick={() => navigate("relay")}>
              <HeartHandshake />
              {ui("Relay · Send or receive a file")}
              <ArrowRight />
            </button>
          </>
        ) : ["walk", "garden", "insights", "studio"].includes(tab) ? (
          <Trail
            workoutPlan={workoutPlan} onWorkoutHandled={()=>planWorkout(null)}
            screen={tab}
            navigate={navigate}
            chooseGuide={chooseGuide}
            language={guideCode}
            check={() => launchSample("check")}
            family={family}
            dailyGoal={dailyGoal}
            onGoal={setDailyGoal}
            tour={() => launchSample("minute")}
            voice={voice}
            walk={walk}
            live={live}
            covered={!!view || tour || !!special || family.visible}
            library={[...memories, ...stock]}
            ids={ids}
            ask={askStory}
            relay={() => navigate("relay")}
            begin={(guide, topic) => begin(undefined, guide, topic)}
          />
        ) : tab === "relay" ? (
          <Relay
            pairCard={<PairCard f={family} />}
            tour={() => location.assign("/judge")}
            sampleAsk={() => {
              if (!walk.demo) walk.toggleDemo();
              askStory(stock.find(m=>m.id==="amma0")!);
            }}
            memories={memories}
            total={walk.total}
            today={walk.days[walk.today]?.steps || 0}
            refresh={refresh}
            begin={() => begin()}
            open={open}
            home={() => navigate("walk")}
            erase={(m) => {
              setSelected(m);
              setView("delete");
            }}
          />
        ) : tab === "ask" ? (
          available.length ? (
            <Ask
              family={family}
              key={guideCode + focus + available.some(m=>m.id===focus) + usable.map((m) => m.id).join(",")}
              focus={focus}
              memories={available}
              live={live}
              begin={() => begin()}
              covered={!!view || tour || !!special || family.visible}
            />
          ) : (
            <section className="relay">
              <div className="kicker">
                <MessagesSquare /> {ui("Voice search")}
              </div>
              <h1>{ui("Ask a story")}</h1>
              <p>
                {ui(
                  "Walk 500 steps to unlock your first sample, or record a story in any of the 11 supported languages.",
                )}
              </p>
              <div className="actions">
                <button className="ink" onClick={() => navigate("walk")}>
                  <Footprints />
                  {ui("Today’s walk")}
                </button>
                <button
                  onClick={() => {
                    walk.toggleDemo();
                    navigate("walk");
                  }}
                >
                  <Play />
                  {ui("Try demo")}
                </button>
              </div>
            </section>
          )
        ) : (
          <section className="relay">
            <div className="kicker">
              <BookOpen />
              {ui("On this device")}
            </div>
            <h1>{ui("Family stories")}</h1>
            <button className="journeyLink" onClick={()=>navigate("childhood")}><Footprints size={20}/>{trailWords(guideCode).title}<ArrowRight size={17}/></button>
            <button className="journeyLink" onClick={()=>navigate("conversation")}><Languages size={20}/>{conversationTitle(guideCode)}<ArrowRight size={17}/></button>
            <p>
              {ui(
                "Record a voice note to put it first on your next walk. Save separate replies after a family call.",
              )}
            </p>
            <div className="grid">
              <button className="add" onClick={() => begin()}>
                <span>
                  <Plus size={22} />
                </span>
                <strong>{ui("New story")}</strong>
                <small>{ui("Record or upload a voice note")}</small>
              </button>
              {usable.map((m) => (
                <button className="card" key={m.id} onClick={() => open(m)}>
                  <div>
                    <Cover m={m} />
                    <ArrowUpRight size={19} />
                  </div>
                  <strong>{m.title}</strong>
                  <small>
                    {m.speaker} · {lang(m.locale)}
                    {m.relayStart !== undefined ? ui(" · Relay") : ""}
                    {m.dub ? " · " + lang(m.dub.lang) + " dub" : ""}
                  </small>
                </button>
              ))}
            </div>
            <button className="linkrow" onClick={() => navigate("relay")}>
              {ui("Receive a family walk")} <ArrowRight />
            </button>
          </section>
        )}
        <footer>
          <LanguageControl />
          <button onClick={editName}><HeartHandshake size={16}/>{ui("What do you call her?")}</button>
          <a className="fnProof" href="/cowork" target="_blank" rel="noreferrer">{ui("View Cowork run")} <ArrowUpRight size={15}/></a>
          <button onClick={showTour}>
            <Play size={16} /> {ui("Experience the walk")}
          </button>
          <a className="fnProof" href="/judge">
            <Play size={16} /> {ui("Watch the film")}
          </a>
          <FamilyWeek family={family} days={walk.days} today={walk.today} goal={dailyGoal} />
          <Field goal={dailyGoal} day={walk.today} paired={!!family.partner} walking={walk.active && !walk.demo} steps={walk.days[walk.today]?.steps??0} go={()=>{if(walk.demo)walk.toggleDemo();navigate("together")}}/>
          <button onClick={() => setView("privacy")}>
            <ShieldCheck /> {ui("Privacy & storage")}
          </button>
        </footer>
      </main>
      {special === "twenty" && <FirstTwenty language={guideCode} paired={!!family.partner}
        onClose={()=>openSpecial(null)}
        onFamily={()=>{
          openSpecial(null);
          if(walk.demo)walk.toggleDemo();
          navigate("together");
          if(!family.partner)family.open();
        }}
        onContinue={()=>{
          openSpecial(null);
          if(walk.demo)walk.toggleDemo();
          navigate("walk");
          void walk.start();
        }}
      />}
      {special === "stories" && <WalkStories
          close={()=>openSpecial(null)}
          total={walk.total}
          record={(prompt)=>{openSpecial(null); begin(undefined,guideCode,prompt)}}
          onPin={()=>{openSpecial(null);navigate("walk");}}
          preview={()=>{openSpecial(null);navigate("walk");if(!walk.demo)walk.toggleDemo()}}
      />}
      {special === "minute" && (
        <Minute
          language={guideCode}
          close={() => openSpecial(null)}
          onWorkout={(minutes,voice) => {
            openSpecial(null);
            navigate("walk");
            planWorkout({minutes,voice});
          }}
          onSunday={() => {
            openSpecial("stories");
          }}
        />
      )}
      {special === "check" && (
        <DeviceCheck
          close={() => openSpecial(null)}
          onPair={() => {
            openSpecial(null);
            navigate("together");
          }}
        />
      )}
      {tour && (
        <Tour
          close={() => setTour(false)}
          pair={() => {
            setTour(false);
            family.open();
          }}
          film={() => location.assign("/judge")}
          walk={() => {
            setTour(false);
            navigate("walk");
            if (!walk.demo) walk.toggleDemo();
          }}
        />
      )}
      {family.visible && (
        <FamilySheet
          f={family}
          stories={memories}
          record={() => begin()}
          relay={() => navigate("relay")}
        />
      )}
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
              aria-label={ui("Close")}
              onClick={close}
            >
              <X />
            </button>
          </div>
          {view === "privacy" && (
            <>
              <h2 id="heading">{ui("Your voice, your choice")}</h2>
              <p>
                {ui(
                  "This browser stores your steps and saved stories on this device. Motion is processed locally without GPS. A family relay exports one readable file when you choose to share. Deleting the local story cannot recall exported copies. Anyone with access to this browser profile can read them. Clearing site data erases them.",
                )}
              </p>
              <p>
                {ui(
                  "Guided workout voice cues send a language and cue ID. The optional AI coach sends your goal, active-day count, rounded median when available, effort and time choice to Sarvam only when requested. The 30-day calendar stores your plan and shared achievement dates locally. Exported reports include your own activity.",
                )}
              </p>
              <p>
                {ui(
                  "Pairing shares your nickname, daily goal and step totals starting on the day you join. Voice notes require another opt-in. The app encrypts these items on your device. Your private invite contains the key. Only share it directly with someone you trust and compare your pairing codes. Either device can end the connection. Pairing expires after 30 days. Delivered notes and shared files remain on the receiving phone.",
                )}
              </p>
              <p>
                {ui(
                  "Voice cheers replace the sender’s last cheer and expire within a day. A shared question replaces the previous one. It can be cleared in Together. Marathon members see nicknames and contributions from joining. A marathon ends after 30 days or when the host closes it. Step file imports are local and count toward shared totals. Optional storyboarding sends the selected text to Sarvam. Films and postcards are made on this device.",
                )}
              </p>
              <p>
                {ui(
                  "For a Sunday Letter, you choose which excerpts to include with your weekly totals, ending date and language. Sending the copied request in Sarvam Cowork shares that text with Sarvam. The app never attaches your audio or diary. Saved letters, pinned challenges, downloaded files and Cowork chats are separate copies. Remove them separately.",
                )}
              </p>
              <p>
                Recordings are previewed locally. When you choose to transcribe,
                the audio goes to Sarvam. The optional diary sends the clip to
                Dictate and Saaras when you pause or choose a recorded clip.
                Diary notes stay out of relay files. Bulbul reads only built-in
                prompts and walking cues. After review, the transcript goes to
                Sarvam for translation and a suggested question. Asking a
                question shares the question, selected transcripts and speaker
                labels with Sarvam, including Prism for passage verification.
                Voice search also sends your spoken question for transcription
                after you pause or stop. It is never added to your journal. In
                conversation mode, the mic mutes between questions. Up to four
                recent answered questions and their matching passages go to
                Sarvam for context. Ending the conversation clears this context.
                The audio excerpt is cut on this device. EchoRoots does not
                store these on its server.
              </p>
              <p>
                {ui(
                  "Only use material you have permission to share with Sarvam. Mira chats are excluded from your journal. Sarvam may retain live chat audio and transcripts. Amma is a fictional AI narrator. Optional dubbing sends only the chosen recording and language settings to Sarvam Content Studio. It uses a preset voice. Dubbed audio stays out of relays and search. Deleting a story removes its local copy only.",
                )}
              </p>
            </>
          )}
          {view === "story" && (
            <>
              <div className="by">
                {selected.speaker} · {lang(selected.locale)}{" "}
                {isSample(selected)
                  ? ui(" · Fictional sample")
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
              {family.status?.status === "active" &&
                selected.clip &&
                selected.relayStart === undefined &&
                !isSample(selected) && (
                  <button
                    className="pairLink"
                    onClick={() => {
                      close();
                      family.openStory(selected.id);
                    }}
                  >
                    <HeartHandshake size={18} />
                    {ui("Share in our family walk")}
                  </button>
                )}
              {live && !isSample(selected) && (
                <Translation
                  key={"dub" + selected.id}
                  story={selected}
                  refresh={refresh}
                />
              )}
              {selected.diary && (
                <div className="diaryBox">
                  <small>{ui("Walk diary · Only on this device")}</small>
                  <span lang={htmlLanguage(selected.locale)}>
                    {selected.diary}
                  </span>
                </div>
              )}
              <div className="by">
                <Languages size={15} />{" "}
                {selected.translationLocale ? guides[htmlLanguage(selected.translationLocale)]?.native : selected.locale === "en-IN" ? ui("Tamil") : ui("English")}{" "}
                {ui("Translation")}
              </div>
              <p>{selected.translated}</p>
              <Proof items={selected.proof || []} />
              {eligible(selected) && !walk.demo && (
                <button className="text" onClick={() => askStory(selected)}>
                  <MessagesSquare />
                  {ui("Ask about this story")}
                </button>
              )}
              <aside>
                <div className="kicker">
                  <Phone size={15} />{" "}
                  {replies.length ? ui("You asked") : ui("On your next call")}
                </div>
                <strong>{selected.question}</strong>
                <div className="actions">
                  <button
                    className="text"
                    onClick={() => copy(selected.question)}
                  >
                    {copied ? <Check /> : <Copy />}
                    {copied ? ui("Copied") : ui("Copy question")}
                  </button>
                  <button className="text" onClick={() => begin(selected)}>
                    <Mic />
                    {ui("Add reply")}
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
              {!isSample(selected) && (
                <button
                  className="text danger"
                  onClick={() => setView("delete")}
                >
                  <Trash2 />
                  {ui("Delete memory")}
                </button>
              )}
            </>
          )}
          {view === "delete" && (
            <>
              <h2 id="heading">{ui("Delete this memory?")}</h2>
              <p>
                {ui(
                  "This removes the audio and story from this browser. Separate replies stay in your journal.",
                )}
              </p>
              <div className="actions">
                <button
                  onClick={() =>
                    ready(selected, walk.total) ? setView("story") : close()
                  }
                >
                  {ui("Cancel")}
                </button>
                <button
                  className="primary"
                  disabled={!!busy}
                  onClick={() =>
                    run("Removing memory", async () => {
                      await remove(selected.id);
                      forgetDub(selected.id);
                      await refresh();
                      setSelected(samples[0]);
                      setView(null);
                    })
                  }
                >
                  {ui("Delete permanently")}
                </button>
              </div>
            </>
          )}
          {(view === "new" || view === "review" || view === "confirm") && (
            <fieldset disabled={!!busy}>
              {view === "new" && (
                <>
                  <h2 id="heading">
                    {parent ? ui("Record a reply") : ui("New memory")}
                  </h2>
                  {parent && <p>{parent.question}</p>}
                  {promptText && <p>{promptText}</p>}
                  <label>
                    {ui("Who’s speaking?")}
                    <input
                      value={draft.speaker}
                      placeholder={ui("e.g. Paati")}
                      maxLength={36}
                      onChange={(e) =>
                        setDraft({ ...draft, speaker: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    {ui("Language")}
                    <select
                      value={draft.locale}
                      onChange={(e) => {
                        setConsent(false);
                        setDraft({
                          ...draft,
                          locale: e.target.value,
                          diary: undefined,
                          words: [],
                          transcript: "",
                        });
                      }}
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
                              diary: undefined,
                              transcript: "",
                              words: [],
                            })
                          }
                        >
                          {ui("Discard and start over")}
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
                              {ui("Stop ·")} {seconds}
                              {ui("s")}
                            </>
                          ) : (
                            <>
                              <Mic />
                              {ui("Start recording")}
                            </>
                          )}
                        </button>
                        {!recording && (
                          <button
                            className="text"
                            onClick={() => file.current?.click()}
                          >
                            <Upload />
                            {ui("Upload audio")}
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
                        <small>{ui("Up to 25 seconds · 8 MB")}</small>
                      </>
                    )}
                  </div>
                  {auto && (
                    <label className="consent">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                      />
                      {ui(
                        "I have permission to send this audio and transcript to Sarvam for processing.",
                      )}
                    </label>
                  )}
                  {!auto && (
                    <p className="notice">
                      {ui(
                        "Record in any language and write your transcript, translation and question locally. Automatic processing supports ten Indian languages and English with a live connection.",
                      )}
                    </p>
                  )}
                  {auto && (
                    <button
                      className="ink full"
                      disabled={
                        !draft.clip || !consent || !draft.speaker.trim()
                      }
                      onClick={transcribe}
                    >
                      {ui("Transcribe with Saaras")} <ArrowRight />
                    </button>
                  )}
                  {auto && !recording && (
                    <div className="diaryBox">
                      <small>{ui("Walk diary · Sarvam Dictate")}</small>
                      <button
                        className="text"
                        disabled={!consent || !draft.speaker.trim()}
                        onClick={diary}
                      >
                        <Mic />
                        {draft.clip
                          ? ui("Make a diary note")
                          : ui("Dictate a walk")}
                      </button>
                      <p>
                        {draft.clip
                          ? ui("Turn this clip into an editable note.")
                          : ui(
                              "Speak for up to 20 seconds. Pause to send automatically.",
                            )}{" "}
                        {ui(
                          "Dictate cleans up the note. Saaras keeps the original words for playback.",
                        )}
                      </p>
                    </div>
                  )}
                  {draft.clip && (
                    <button
                      className={auto ? "linkrow" : "ink full"}
                      disabled={!draft.speaker.trim()}
                      onClick={() => setView("review")}
                    >
                      {ui("Write a transcript on device")} <ArrowRight />
                    </button>
                  )}
                </>
              )}
              {view === "review" && (
                <>
                  <h2 id="heading">{ui("Check the words")}</h2>
                  <p>
                    {ui(
                      "Correct names or phrases before translation. Edited transcripts keep full playback without word jumps.",
                    )}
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
                  {diaryNotice && <p role="status">{ui(diaryNotice)}</p>}
                  {draft.diary !== undefined && (
                    <div className="diaryBox">
                      <label>
                        {ui("Private diary note · Dictate")}
                        <textarea
                          lang={htmlLanguage(draft.locale)}
                          maxLength={1500}
                          rows={3}
                          value={draft.diary}
                          onChange={(e) =>
                            setDraft({ ...draft, diary: e.target.value })
                          }
                        />
                      </label>
                      <small>
                        {ui(
                          "Editable without changing audio search. Excluded from family relay files.",
                        )}
                      </small>
                    </div>
                  )}
                  <label>
                    {ui("Transcript")}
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
                  {auto && consent && (
                    <button
                      className="ink full"
                      disabled={draft.transcript.trim().length < 2}
                      onClick={enrich}
                    >
                      {ui("Translate & suggest a question")} <ArrowRight />
                    </button>
                  )}
                  <button
                    className="linkrow"
                    disabled={draft.transcript.trim().length < 2}
                    onClick={() => setView("confirm")}
                  >
                    {ui("Write my own translation and question")} <ArrowRight />
                  </button>
                </>
              )}
              {view === "confirm" && (
                <>
                  <h2 id="heading">{ui("Make it yours")}</h2>
                  {auto && consent && (
                    <p>
                      {ui(
                        "Check the suggested title, translation and question before saving. Names and local expressions can be mistranslated.",
                      )}
                    </p>
                  )}
                  <label>
                    {ui("Story title")}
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
                    {ui("Translation")}
                    <textarea
                      rows={3}
                      maxLength={3000}
                      value={draft.translated}
                      onChange={(e) =>
                        setDraft({ ...draft, translated: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    {ui("Next call question")}
                    <textarea
                      rows={2}
                      maxLength={1000}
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
                    {ui("Save on this device")} <Check />
                  </button>
                </>
              )}
              {view !== "new" && (
                <button
                  className="linkrow"
                  onClick={() => setView(view === "review" ? "new" : "review")}
                >
                  <ChevronLeft />
                  {ui("Back")}
                </button>
              )}
            </fieldset>
          )}
          {listening && (
            <button className="text" onClick={() => dictation.current?.abort()}>
              {ui("Cancel dictation")}
            </button>
          )}
          {busy && (
            <div role="status">
              <LoaderCircle />
              {ui(busy)}…
            </div>
          )}
          {error && <p role="alert">{ui(error)}</p>}
        </div>
      </dialog>
    </>
  );
}
