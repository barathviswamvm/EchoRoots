"use client";
import {storyById,storyFor} from "../lib/family-stories";
import { useCopy } from "./ui";

import Proof, { operations, type ProofItem } from "./proof";
import { useState, useRef, useEffect } from "react";
import {
  X,
  Mic,
  Footprints,
  Headphones,
  MailOpen,
  ChevronRight,
  ArrowRight,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import type { Memory } from "../lib/archive";
import { languages } from "../lib/locales.mjs";
import Sunday from "./sunday";
import Mira from "./mira";
type Game = { title: string; notice: string; question: string };
type Pin = Game & { start: number; lang: string };
type Choice =
  | "Amma’s Sunday Letter"
  | "Talk to Mira"
  | "Read a letter"
  | "Make a challenge";
const choices = [
  ["Talk to Mira", Headphones, "Rehearse a voice note"],
  ["Read a letter", MailOpen, "Bring a page on your walk"],
  ["Make a challenge", Footprints, "Try a story in 500 steps"],
] as const;

const pinKey = "amma:challenge:v1";
async function pageImage(blob: Blob) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(blob.type) ||
    blob.size > 12000000
  )
    throw Error("Choose one JPEG, PNG or WebP under 12 MB.");
  const image = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
    const c = document.createElement("canvas");
    c.width = Math.round(image.width * scale);
    c.height = Math.round(image.height * scale);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(image, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, no) =>
      c.toBlob(
        (b) =>
          b && b.size <= 2400000 ? ok(b) : no(Error("Try a smaller picture.")),
        "image/jpeg",
        0.85,
      ),
    );
  } finally {
    image.close();
  }
}
export default function Companion({
  compact,
  language,
  total,
  days,
  stories,
  record,
  quiet,
  voice,
  live,
  weekSteps,
  today,
  weekly,
}: {
  language: string;
  total: number;
  days: number;
  stories: Memory[];
  record: (lang: string, topic: string) => void;
  quiet: () => void;
  voice: boolean;
  compact?: boolean;
  live: boolean;
  weekSteps: number;
  today: string;
  weekly: Memory[];
}) {
  const ui = useCopy();

  const [choice, set] = useState<Choice | null>(null),
    [pin, setPin] = useState<Pin | null>(null),
    [warning, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = () => {
      if (location.hash === "#sunday") set("Amma’s Sunday Letter");
    };
    open();
    window.addEventListener("hashchange", open);
    const sync=()=>{try {
      const p = JSON.parse(localStorage.getItem(pinKey) || "null");
      if (
        p &&
        Number.isSafeInteger(p.start) &&
        p.start >= 0 &&
        [p.title, p.notice, p.question, p.lang].every(
          (v) => typeof v === "string",
        )
      )
        setPin(p);
    } catch {}};
    sync();
    window.addEventListener("walk-pin",sync);
    return () => {window.removeEventListener("walk-pin",sync);window.removeEventListener("hashchange", open)};
  }, []);
  useEffect(() => {
    if (choice) dialog.current?.showModal();
  }, [choice]);
  function save(p: Pin | null) {
    setPin(p);
    warn("");
    try {
      if (p) localStorage.setItem(pinKey, JSON.stringify(p));
      else localStorage.removeItem(pinKey);
    } catch {
      warn("Storage unavailable. Changes only apply to this page.");
    }
  }
  function close() {
    dialog.current?.close();
    if (location.hash === "#sunday")
      history.replaceState(null, "", location.pathname + location.search);
    set(null);
  }
  function capture(text: string, lang = language) {
    close();
    quiet();
    record(lang, text);
  }
  const progress = pin ? Math.max(0, Math.min(500, total - pin.start)) : 0;
  return (
    <>
      {!compact && (
        <>
          {" "}
          <button
            className="envelope"
            onClick={() => {
              quiet();
              set("Amma’s Sunday Letter");
            }}
          >
            <MailOpen />
            <span>
              {ui("Amma’s Sunday Letter")}
              <small>{ui("Keep your week · Plan your next walk")}</small>
            </span>
            <ChevronRight />
          </button>
          {live && (
            <div className="companions" aria-label={ui("Walk ideas")}>
              {choices.map(([name, Icon, subtitle]) =>
                name === "Talk to Mira" && !voice ? null : (
                  <button
                    key={name}
                    onClick={() => {
                      quiet();
                      set(name);
                    }}
                  >
                    <Icon />
                    <span>
                      {ui(name)}
                      <small>{ui(subtitle)}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ),
              )}
            </div>
          )}
        </>
      )}
      {warning && <small role="status">{ui(warning)}</small>}
      {pin && (
        <section className="dailyGame">
          <div className="bar">
            <span className="kicker">
              <Footprints />
              {progress} / 500 {ui("steps")}
            </span>
            <button
              aria-label={ui("Remove challenge")}
              onClick={() => save(null)}
            >
              <Trash2 size={18} />
            </button>
          </div>
          <progress value={progress} max={500} />
          <h2 lang={pin.lang}>{pin.title}</h2>
          <p lang={pin.lang}>{progress === 500 ? pin.question : pin.notice}</p>
          {progress === 500 ? (
            <button
              className="ink"
              onClick={() => capture(pin.question, pin.lang)}
            >
              <Mic />
              {ui("Record a reflection")}
            </button>
          ) : (
            <small>
              {ui(
                "Use Start walking above. Only new steps count. Stop somewhere safe before recording.",
              )}
            </small>
          )}
        </section>
      )}
      {choice && (
        <dialog
          ref={dialog}
          aria-label={choice || ui("Walk ideas")}
          onCancel={close}
        >
          {choice && (
            <div className="sheet idea">
              <div className="bar">
                <span className="kicker">
                  {choice === "Amma’s Sunday Letter"
                    ? ui("Sarvam Cowork")
                    : choice === "Talk to Mira"
                      ? ui("Sarvam Voice Agents")
                      : choice === "Read a letter"
                        ? ui("Sarvam Document AI")
                        : ui("Sarvam Token Factory")}
                </span>
                <button
                  className="round"
                  aria-label={ui("Close walk idea")}
                  onClick={close}
                >
                  <X />
                </button>
              </div>
              {choice === "Amma’s Sunday Letter" ? (
                today && (
                  <Sunday
                    today={today}
                    steps={weekSteps}
                    flowers={days}
                    stories={weekly}
                    language={language}
                    pinned={!!pin}
                    pin={({ notice, question }, lang) => {
                      save({
                        title: "Sunday walk",
                        notice,
                        question,
                        lang,
                        start: total,
                      });
                      close();
                    }}
                  />
                )
              ) : choice === "Talk to Mira" ? (
                <Mira record={capture} />
              ) : (
                <Ideas
                  letter={choice === "Read a letter"}
                  {...{ language, stories, days }}
                  capture={capture}
                  pinned={!!pin}
                  accept={(g) => {
                    save({ ...g, lang: language, start: total });
                    close();
                  }}
                />
              )}
            </div>
          )}
        </dialog>
      )}
    </>
  );
}

function Ideas({
  letter,
  language,
  stories,
  days,
  capture,
  accept,
  pinned,
}: {
  letter: boolean;
  language: string;
  stories: Memory[];
  days: number;
  capture: (topic: string, lang?: string) => void;
  accept: (game: Game) => void;
  pinned: boolean;
}) {
  const ui = useCopy();

  const [image, picture] = useState<Blob | null>(null),
    [url, preview] = useState(""),
    [locale, choose] = useState(language + "-IN"),
    [mode, kind] = useState("mixed");
  const episode=storyFor(language);
  const sample=episode?.words.map(w=>w.text).join(" ")||"On our way to school, we folded paper boats and raced them along the edge of the lane after the first rain.";
  const [excerpt, edit] = useState(letter ? "" : sample),
    [partial, cut] = useState(false),
    [game, result] = useState<Game | null>(null);
  const [busy, wait] = useState(""),
    [error, fail] = useState("");
  const scope = useRef(new AbortController());
  useEffect(() => {
    const ctrl = new AbortController();
    scope.current = ctrl;
    return () => ctrl.abort();
  }, []);
  useEffect(() => {
    if (!image) {
      preview("");
      return;
    }
    const src = URL.createObjectURL(image);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [image]);
  async function run(label: string, work: () => Promise<void>) {
    wait(label);
    fail("");
    try {
      await work();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Try again.");
    } finally {
      wait("");
    }
  }
  const [proof, mark] = useState<ProofItem[]>([]);
  async function send(path: string, body: Blob | string) {
    const r = await fetch("/api/" + path, {
      method: "POST",
      body,
      signal: scope.current.signal,
      headers: {
        "x-echo-request": "story",
        "Content-Type":
          typeof body === "string" ? "application/json" : "image/jpeg",
      },
    });
    const data = await r
      .json()
      .catch(() => ({ error: "No response. Please retry." }));
    if (!r.ok || data.error) throw Error(data.error || "Please retry.");
    mark((old) => [
      ...old.filter(
        (item) => path === "challenge" && item.service === "Document AI",
      ),
      ...operations(r),
    ]);
    return data;
  }
  function prepare(file?: File) {
    void run("Preparing page…", async () => {
      mark([]);
      picture(null);
      edit("");
      cut(false);
      const input =
        file ||
        (await fetch("/letter.jpg", { signal: scope.current.signal }).then(
          (r) => r.blob(),
        ));
      if (!file) {
        choose("en-IN");
        kind("mixed");
      }
      if (!input) throw Error("Choose another photo.");
      picture(await pageImage(input));
    });
  }
  return (
    <>
      <h2>
        {game
          ? game.title
          : letter
            ? ui("From a family letter")
            : ui("Your next 500 steps")}
      </h2>
      {error && <p role="alert">{ui(error)}</p>}
      {busy && (
        <p role="status" className="by">
          <LoaderCircle className="turning" />
          {ui(busy)}
        </p>
      )}
      <Proof items={proof} />
      <fieldset disabled={!!busy}>
        {game ? (
          <>
            <p lang={language}>{game.notice}</p>
            <aside>
              <small>{ui("After 500 steps")}</small>
              <p lang={language}>{game.question}</p>
            </aside>
            <p className="smallprint">
              {ui(
                "AI suggestion. Use a familiar, safe path and go at your own pace. Only the challenge and progress stay on this device.",
              )}
            </p>
            <button className="ink full" onClick={() => accept(game)}>
              {pinned ? ui("Replace my challenge") : ui("Pin to Today")}
              <ArrowRight />
            </button>
            <button className="linkrow" onClick={() => result(null)}>
              {ui("Change the memory")}
            </button>
          </>
        ) : (
          <>
            {letter ? (
              <>
                <p>
                  {ui(
                    "Choose one page you have permission to use. Crop out addresses and private details first.",
                  )}
                </p>
                <label>
                  {ui("Photo of a letter")}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) prepare(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button className="text" onClick={() => prepare()}>
                  {ui("Try Amma’s sample letter")} <ArrowRight size={16} />
                </button>
                {url && (
                  <>
                    <img
                      src={url}
                      className="letterPage"
                      alt={ui("Selected letter preview")}
                    />
                    <div className="pageOptions">
                      <label>
                        {ui("Page language")}
                        <select
                          value={locale}
                          onChange={(e) => choose(e.target.value)}
                        >
                          {languages
                            .filter(([l]) => l !== "mixed")
                            .map(([l, name]) => (
                              <option key={l} value={l}>
                                {name}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label>
                        {ui("Writing")}
                        <select
                          value={mode}
                          onChange={(e) => kind(e.target.value)}
                        >
                          <option value="mixed">Mixed</option>
                          <option value="handwritten">Handwritten</option>
                          <option value="printed">Printed</option>
                        </select>
                      </label>
                    </div>
                    <p className="smallprint">
                      {ui(
                        "Read page sends this image to Sarvam Document AI. Review the words before recording.",
                      )}
                    </p>
                    <button
                      className="ink full"
                      onClick={() =>
                        run("Reading the page…", async () => {
                          const r = await send(
                            "letter?" +
                              new URLSearchParams({ language: locale, mode }),
                            image!,
                          );
                          edit(r.excerpt);
                          cut(r.partial);
                        })
                      }
                    >
                      {ui("Read page")}
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <p>
                  {ui(
                    "Choose a memory. Get something to notice along the way and a question to answer at the finish.",
                  )}
                </p>
                <label>
                  {ui("Story")}
                  <select
                    onChange={(e) =>
                      edit(
                        (
                          stories.find((m) => m.id === e.target.value)
                            ?.transcript ?? sample
                        ).slice(0, 1200),
                      )
                    }
                  >
                    <option value="">{ui("Fictional voice")} · {episode?.title || "Paper boats"}</option>
                    {stories.map((m) => (
                      <option value={m.id} key={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {partial && (
              <p role="status">
                {ui("Partial page. Review the first 1,200 characters or less.")}
              </p>
            )}
            <label>
              {letter
                ? ui("Check the words or type a few lines")
                : ui("Choose the words to share")}
              <textarea
                rows={letter ? 6 : 4}
                maxLength={1200}
                value={excerpt}
                onChange={(e) => edit(e.target.value)}
              />
            </label>
            {letter && (
              <button
                className="primary full"
                disabled={excerpt.trim().length < 5}
                onClick={() => capture(excerpt.trim(), locale.slice(0, 2))}
              >
                <Mic />
                {ui("Read in my own voice")}
              </button>
            )}
            <p className="smallprint">
              {ui(
                "Make challenge sends the text above, guide language and number of active days in the last week (",
              )}
              {days}
              {ui(") to Gemma 4 on Sarvam Token Factory.")}
            </p>
            <button
              className="ink full"
              disabled={excerpt.trim().length < 5}
              onClick={() =>
                run("Designing your walk…", async () =>
                  result(
                    await send(
                      "challenge",
                      JSON.stringify({
                        excerpt,
                        days,
                        language: language + "-IN",
                      }),
                    ),
                  ),
                )
              }
            >
              {ui("Make challenge")}
              <ArrowRight size={17} />
            </button>
          </>
        )}
      </fieldset>
    </>
  );
}
