"use client";
import { useCopy } from "./ui";
import { ParentFilm } from "./first-walk";
import { isDemoStory } from "../lib/journey.mjs";
import { useEffect, useState, useRef } from "react";
import {
  Mic,
  Camera,
  Footprints,
  Volume2,
  ArrowLeft,
  Headphones,
  Square,
  Check,
} from "lucide-react";
import { parentCopy } from "../lib/parent";
import { guides } from "../lib/guides";
import { wave } from "../lib/audio";
import { save, type Memory } from "../lib/archive";
import { useSpoken } from "./spoken";
import { operations } from "./proof";
import type useWalk from "./use-walk";
import type { Family } from "./family";
import "./parent.css";
import "./parent-access.css";
import meet from "../lib/meet-halfway.json";
import { storyFor } from "../lib/family-stories";
import { welcomeCopy } from "../lib/welcome-copy";

type Lang = keyof typeof parentCopy;
type Props = {
  initial: string;
  onLanguage: (code: string) => void;
  w: ReturnType<typeof useWalk>;
  family: Family;
  stories: Memory[];
  stock: Memory[];
  refresh: () => Promise<void>;
  live: boolean;
  exit: () => void;
};
function Recording({ clip }: { clip?: Blob }) {
  const [src, url] = useState("");
  useEffect(() => {
    if (clip) {
      const s = URL.createObjectURL(clip);
      url(s);
      return () => URL.revokeObjectURL(s);
    }
  }, [clip]);
  return src ? <audio controls src={src} /> : null;
}
export default function Parent({
  initial,
  onLanguage,
  w,
  family: f,
  stories,
  stock,
  refresh,
  live,
  exit,
}: Props) {
  const lang = Object.hasOwn(parentCopy, initial) ? (initial as Lang) : "ta";
  const [page, open] = useState<"home" | "mic" | "listen">("home");
  const t = parentCopy[lang],
    g = guides[lang],
    [name, rename] = useState(""),
    [ok, agree] = useState(false),
    [permit, grant] = useState(false),
    [share, allow] = useState(false);
  const [capturing, recording] = useState(false),
    [loading, busy] = useState(false),
    [audio, clip] = useState<Blob>(),
    [words, caption] = useState(""),
    [timed, timing] = useState<Memory["words"]>([]),
    [proof, mark] = useState<Memory["proof"]>(),
    [review, check] = useState(false);
  const [id, pick] = useState(""),
    [error, fail] = useState(false),
    [saved, keep] = useState(false),
    [confirm, remove] = useState(false),
    [sending, send] = useState(false);
  const mic = useRef<MediaRecorder | null>(null),
    tick = useRef(0),
    livePage = useRef(false);
  const {
    speak,
    stop,
    busy: speaking,
    error: voiceError,
  } = useSpoken(lang, false);
  const [photo, setPhoto] = useState("");
  const [showGuide, displayGuide] = useState(false);
  const sample = storyFor(lang);
  const copy = useCopy();
  const requested = useRef(false);
  useEffect(() => {
    if (w.notice || page !== "home") {
      requested.current = false;
      stop();
      return;
    }
    if (w.active && requested.current) {
      requested.current = false;
      if (live) void speak("start");
    }
  }, [w.active, w.notice, live, page, speak, stop]);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const choosePhoto = meet[lang][2],
    removePhoto = meet[lang][3];
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [page]);
  const steps = w.days[w.today]?.steps || 0;
  const prev = useRef(steps);
  useEffect(() => {
    if (
      w.active &&
      page === "home" &&
      Math.floor(steps / 500) > Math.floor(prev.current / 500)
    )
      void speak("again");
    prev.current = steps;
  }, [steps, page, w.active, speak]);
  const items = [
    ...stories,
    ...stock.filter((m) => w.days[w.today]?.unlocked.includes(m.id)),
  ];
  const note = items.find((m) => m.id === id) || items[0];
  const pairing = f.invite && !f.session;
  const waiting = f.status?.status === "confirm";
  function finish() {
    clearTimeout(tick.current);
    const r = mic.current;
    if (r && r.state !== "inactive") r.stop();
    r?.stream.getTracks().forEach((t) => t.stop());
    mic.current = null;
  }
  useEffect(() => {
    livePage.current = true;
    const hide = () => {
      if (document.hidden) finish();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      livePage.current = false;
      document.removeEventListener("visibilitychange", hide);
      if (mic.current) mic.current.onstop = null;
      finish();
    };
  }, []);
  async function start() {
    if (loading || capturing) return;
    stop();
    fail(false);
    busy(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!livePage.current || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream),
        chunks: Blob[] = [];
      mic.current = r;
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = async () => {
        recording(false);
        busy(true);
        r.stream.getTracks().forEach((t) => t.stop());
        try {
          clip(await wave(new Blob(chunks, { type: r.mimeType })));
        } catch {
          fail(true);
        } finally {
          busy(false);
        }
      };
      r.start();
      recording(true);
      tick.current = window.setTimeout(finish, 24000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      fail(true);
    } finally {
      busy(false);
    }
  }
  async function transcribe() {
    if (!audio || loading) return;
    fail(false);
    busy(true);
    try {
      if (permit && live) {
        const r = await fetch("/api/transcribe?locale=" + lang + "-IN", {
          method: "POST",
          headers: { "Content-Type": "audio/wav", "x-echo-request": "story" },
          body: audio,
          signal: AbortSignal.timeout(35000),
        });
        if (!r.ok) throw Error();
        const data = await r.json();
        caption(data.transcript);
        timing(data.words || []);
        mark(operations(r));
      }
      check(true);
    } catch {
      fail(true);
      grant(false);
    } finally {
      busy(false);
    }
  }
  async function store() {
    if (!audio || !words.trim()) return;
    fail(false);
    busy(true);
    try {
      const id = crypto.randomUUID(),
        s = words.trim();
      await save({
        id,
        clip: audio,
        created: Date.now(),
        speaker: f.session?.name || name.trim() || t.title,
        transcript: s,
        translated: "",
        locale: lang + "-IN",
        title: s.slice(0, 60),
        words: timed,
        proof,
        question: g.prompts[0],
      });
      await refresh();
      pick(id);
      reset();
      keep(true);
      open("listen");
    } catch {
      fail(true);
    } finally {
      busy(false);
    }
  }
  function reset() {
    stop();
    allow(false);
    grant(false);
    check(false);
    clip(undefined);
    caption("");
    timing([]);
    mark(undefined);
    fail(false);
    keep(false);
    send(false);
  }
  function back() {
    reset();
    open("home");
  }
  const locked = capturing || loading;
  return (
    <main lang={lang} className="parentView">
      <div className="parentTools">
        <button
          disabled={locked || !!pairing}
          onClick={() => {
            if (page === "home") {
              f.close();
              exit();
            } else back();
          }}
        >
          <ArrowLeft size={20} />
          {page === "home" ? t.back : t.close}
        </button>
        <select
          aria-label={copy("Change app language")}
          disabled={locked || !!audio}
          value={lang}
          onChange={(e) => onLanguage(e.target.value)}
        >
          {Object.keys(parentCopy).map((l) => (
            <option key={l} value={l}>
              {guides[l].native}
            </option>
          ))}
        </select>
      </div>
      {pairing ? (
        <section>
          <h1>{t.join}</h1>
          <label>
            {t.name}
            <input
              value={name}
              maxLength={24}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={ok}
              onChange={(e) => agree(e.target.checked)}
            />
            {t.pair}
          </label>
          <button
            className="ink"
            disabled={!ok || !name.trim() || f.busy}
            onClick={() => f.start(name)}
          >
            {t.join}
          </button>
          <button
            onClick={() => {
              f.close();
              exit();
            }}
          >
            {t.close}
          </button>
        </section>
      ) : waiting ? (
        <section>
          <h2>{t.check}</h2>
          <h1>{f.status?.code}</h1>
          <p>{t.wait}</p>
        </section>
      ) : page === "home" ? (
        <>
          <div className="parentLand">
            <div>
              <h1 tabIndex={-1} ref={heading}>
                {t.title}
              </h1>
              <p>{t.daily}</p>
              <b>{steps.toLocaleString("en-IN")}</b>
            </div>
            {photo && (
              <span
                className="parentPortrait"
                aria-hidden="true"
                style={{ backgroundImage: "url(" + photo + ")" }}
              />
            )}
          </div>
          <button
            className="parentGuide parentInstructions"
            aria-pressed={speaking}
            onClick={() => {
              fail(false);
              if (speaking) {
                stop();
                return;
              }
              displayGuide(true);
              if (live) void speak("parent");
            }}
          >
            {speaking ? <Square /> : <Volume2 />}
            {speaking ? t.stop : t.hear}
          </button>
          {showGuide && (
            <div className="parentCue" role="status">
              {voiceError && <strong>{t.retry} · </strong>}
              {t.talk}
              <button
                onClick={() => {
                  stop();
                  displayGuide(false);
                }}
              >
                {t.clear}
              </button>
            </div>
          )}
          {f.incomingQuestion && (
            <section>
              <strong>
                {f.partner?.name} · {t.msg}
              </strong>
              <p>{f.incomingQuestion}</p>
              <button onClick={f.dismissQuestion}>{t.clear}</button>
            </section>
          )}
          <div className="threeTasks">
            <button
              aria-pressed={w.active}
              disabled={w.loading}
              onClick={() => {
                displayGuide(false);
                if (w.active) {
                  w.pause();
                  stop();
                } else {
                  stop();
                  requested.current = true;
                  void w.start();
                }
              }}
            >
              <Footprints />
              {w.active ? t.pause : t.walk}
            </button>
            <button
              onClick={() => {
                w.pause();
                reset();
                open("mic");
              }}
            >
              <Mic />
              {t.record}
            </button>
            <button
              onClick={() => {
                reset();
                open("listen");
              }}
            >
              <Headphones />
              {t.listen}
            </button>
          </div>
          <p className="parentStatus" role="status">
            {w.notice ? t.problem : w.active ? t.help : g.intro}
          </p>
          <div className="parentExtras">
            <ParentFilm />
            <input
              type="file"
              ref={input}
              hidden
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (
                  !["image/jpeg", "image/png", "image/webp"].includes(file.type)
                ) {
                  fail(true);
                  return;
                }
                setPhoto(URL.createObjectURL(file));
              }}
            />
            <button
              className="parentGuide"
              onClick={() => (photo ? setPhoto("") : input.current?.click())}
            >
              <Camera size={20} />
              {photo ? removePhoto : choosePhoto}
            </button>
          </div>
          {f.session ? (
            <section>
              <b>{f.partner?.name || t.wait}</b>
              <button onClick={() => remove(!confirm)}>
                {confirm ? t.close : t.ends}
              </button>
              {confirm && (
                <button
                  className="ink"
                  disabled={f.busy}
                  onClick={() => {
                    f.end();
                    remove(false);
                  }}
                >
                  {t.end}
                </button>
              )}
            </section>
          ) : (
            <p>{t.how}</p>
          )}
        </>
      ) : page === "mic" ? (
        <section>
          <h1 ref={heading} tabIndex={-1}>
            {t.record}
          </h1>
          <p>{t.pre}</p>
          {f.incomingQuestion && <p>{f.incomingQuestion}</p>}
          {!f.session && (
            <label>
              {t.name}
              <input
                placeholder={t.title}
                maxLength={24}
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
          )}
          {!audio ? (
            <button
              className="primary"
              disabled={loading}
              onClick={capturing ? finish : start}
            >
              {capturing ? <Square /> : <Mic />}
              {capturing ? t.stop : t.start}
            </button>
          ) : (
            <>
              <Recording clip={audio} />
              {!review ? (
                <>
                  {live && (
                    <label>
                      <input
                        type="checkbox"
                        checked={permit}
                        onChange={(e) => grant(e.target.checked)}
                      />
                      {t.permission}
                    </label>
                  )}
                  <button
                    className="ink"
                    disabled={locked}
                    onClick={transcribe}
                  >
                    {t.next}
                  </button>
                </>
              ) : (
                <>
                  <label>
                    {t.review}
                    <textarea
                      rows={4}
                      maxLength={1500}
                      value={words}
                      onChange={(e) => {
                        caption(e.target.value);
                        timing([]);
                      }}
                    />
                  </label>
                  <button
                    className="ink"
                    disabled={locked || !words.trim()}
                    onClick={store}
                  >
                    <Check />
                    {t.save}
                  </button>
                </>
              )}
              <button disabled={locked} onClick={reset}>
                {t.retry}
              </button>
            </>
          )}
          <small>{t.local}</small>
        </section>
      ) : (
        <section>
          <h1 ref={heading} tabIndex={-1}>
            {t.listen}
          </h1>
          {saved && <b>{t.saved}</b>}
          {note ? (
            <>
              <label>
                {t.select}
                <select
                  value={note.id}
                  onChange={(e) => {
                    pick(e.target.value);
                    allow(false);
                    keep(false);
                    send(false);
                  }}
                >
                  {items.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id.startsWith("amma")
                        ? t.sample + " " + (1 + Number(m.id.slice(-1)))
                        : isDemoStory(m)
                          ? t.sample + " · " + m.title
                          : m.title}
                    </option>
                  ))}
                </select>
              </label>
              <Recording key={note.id} clip={note.clip} />
              <p>{note.transcript}</p>
              {f.partner &&
                !isDemoStory(note) &&
                note.relayStart === undefined &&
                (steps < 500 ? (
                  <p>
                    {t.remaining} · {500 - steps}
                  </p>
                ) : f.status?.pending || (sending && !f.error) ? (
                  <p role="status">
                    {t.sent} · {t.notice}
                  </p>
                ) : (
                  <>
                    <label>
                      <input
                        type="checkbox"
                        checked={share}
                        onChange={(e) => allow(e.target.checked)}
                      />
                      {t.send}
                    </label>
                    <button
                      className="ink"
                      disabled={f.busy || !share}
                      onClick={async () => {
                        await f.send(note);
                        send(true);
                        allow(false);
                      }}
                    >
                      {t.shared} · {f.partner.name}
                    </button>
                  </>
                ))}
            </>
          ) : (
            <>
              <p>{t.no}</p>
              {sample && (
                <>
                  <strong>{sample.title}</strong>
                  <small>
                    {welcomeCopy(lang).sample} · {Math.ceil(sample.seconds)}s
                  </small>
                  <audio
                    key={lang}
                    aria-label={sample.title}
                    preload="none"
                    controls
                    src={sample.audio}
                  />
                  <p>{sample.words.map((w) => w.text).join(" ")}</p>
                </>
              )}
            </>
          )}
        </section>
      )}
      {loading && <p role="status">{t.processing}</p>}
      {(error || f.error) && <p role="alert">{t.failed}</p>}
    </main>
  );
}
