"use client";
import { useCopy } from "./ui";

import Proof, { operations, type ProofItem } from "./proof";
import { useEffect, useRef, useState } from "react";
import { Languages, LoaderCircle, AudioLines, Trash2 } from "lucide-react";
import { languages, nameOf } from "../lib/locales.mjs";
import { updateDub, type Memory } from "../lib/archive";

type Pending = { started: number; ticket: Promise<string>; lang: string };
const pending = new Map<string, Pending>();
export function forgetDub(id: string) {
  pending.delete(id);
}
async function call(url: string, body: Blob | string) {
  const start = typeof body !== "string";
  const res = await fetch("/api/dub" + url, {
    method: "POST",
    headers: {
      "x-echo-request": "story",
      "Content-Type": start ? "audio/wav" : "text/plain",
      ...(start ? { "x-dub-permission": "granted" } : {}),
    },
    body,
    signal: AbortSignal.timeout(55000),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw Object.assign(
      new Error(msg.error || "Could not reach Content Studio."),
      { status: res.status },
    );
  }
  return res;
}

export function Translation({
  story,
  refresh,
}: {
  story: Memory;
  refresh: () => Promise<void>;
}) {
  const ui = useCopy();

  const { id, locale, clip } = story;
  const [dub, setDub] = useState(story.dub);
  const [lang, setLang] = useState(
    pending.get(id)?.lang ||
      dub?.lang ||
      (locale === "en-IN" ? "ta-IN" : "en-IN"),
  );
  const [agreed, agree] = useState(false),
    [url, setUrl] = useState(""),
    [error, fail] = useState("");
  const [job, setJob] = useState<Pending | undefined>(pending.get(id));
  const [status, show] = useState(""),
    [progress, setProgress] = useState(0);
  const [more, open] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!dub) {
      setUrl("");
      return;
    }
    const u = URL.createObjectURL(dub.audio);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [dub]);
  useEffect(() => {
    if (!job) return;
    let closed = false,
      timer: ReturnType<typeof setTimeout>,
      tries = 0;
    async function poll(item: Pending) {
      try {
        const ticket = await item.ticket;
        if (closed) return;
        const res = await call("", ticket);
        if (closed) return;
        if (res.status === 202) {
          const result = await res.json();
          if (closed) return;
          setProgress(result.progress);
          show(
            result.progress === 99
              ? "Preparing audio…"
              : "Translating into " + nameOf(item.lang) + "…",
          );
          if (++tries >= 45)
            throw Error("Still processing. Check again in a few minutes.");
          timer = setTimeout(() => poll(item), 10000);
          return;
        }
        if (res.headers.get("content-type") !== "audio/wav")
          throw Error("Audio unavailable. Check again.");
        const audio = await res.blob();
        if (closed) return;
        const next = {
          audio,
          lang: item.lang,
          ms: performance.now() - item.started,
        };
        await updateDub(id, next);
        forgetDub(id);
        await refresh();
        if (closed) return;
        setDub(next);
        setJob(undefined);
        show("");
        agree(false);
        open(false);
      } catch (e) {
        if (closed) return;
        if (
          e instanceof Error &&
          "status" in e &&
          (e.status === 403 || e.message.includes("could not finish"))
        )
          forgetDub(id);
        fail(e instanceof Error ? e.message : "Check the translation again.");
        show("");
        setJob(undefined);
      }
    }
    show("Checking translation…");
    timer = setTimeout(() => poll(job), 1800);
    return () => {
      closed = true;
      clearTimeout(timer);
    };
  }, [job, id]);
  async function start() {
    if (!clip || !agreed || status || job) return;
    fail("");
    show("Sending this recording…");
    setProgress(0);
    if (pending.has(id)) {
      setJob(pending.get(id));
      return;
    }
    const next: Pending = {
      lang,
      started: performance.now(),
      ticket: call("?from=" + locale + "&to=" + lang, clip).then(async (r) => {
        const { ticket } = await r.json();
        if (!ticket) throw Error("Missing translation ticket.");
        return ticket;
      }),
    };
    pending.set(id, next);
    setJob(next);
    try {
      await next.ticket;
    } catch (e) {
      if (pending.get(id) === next) forgetDub(id);
      if (mounted.current) {
        setJob(undefined);
        show("");
        fail(e instanceof Error ? e.message : "Please try again.");
      }
    }
  }
  if (!clip || clip.size < 32044 || ["other", "mixed"].includes(locale))
    return null;
  return (
    <details className="dubPanel" open={!!job || !!dub || undefined}>
      <summary>
        <Languages size={19} />
        {ui("Hear in another language")}
      </summary>
      <div className="studioForm">
        {dub && url && (
          <>
            <b>
              {nameOf(dub.lang)} {ui("· AI translation")}
            </b>
            {dub.ms !== undefined && (
              <Proof items={[{ service: "Content Studio", ms: dub.ms }]} />
            )}
            <audio aria-label={ui("Translated story")} controls src={url} />
            <small>
              {ui(
                "Only on this device. Answers and shared walks use the original.",
              )}
            </small>
            <div className="actions">
              <button className="text" onClick={() => open(!more)}>
                {more ? ui("Keep translation") : ui("Change language")}
              </button>
              <button
                aria-label={ui("Remove translation")}
                disabled={!!status || !!job}
                onClick={async () => {
                  try {
                    await updateDub(id, undefined);
                    setDub(undefined);
                    agree(false);
                    await refresh();
                  } catch {
                    fail("Could not remove the translation.");
                  }
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </>
        )}
        {error && <div role="alert">{ui(error)}</div>}
        {status || job ? (
          <div role="status">
            <LoaderCircle size={16} className="turning" /> {ui(status)}{" "}
            {progress > 0 ? progress + "%" : ""}
            <progress max={100} value={progress || undefined} />
            <small>
              {ui(
                "Usually a few minutes. Reopen this story in this tab to check again. Closing it won’t cancel the job. Avoid reloading until it finishes.",
              )}
            </small>
          </div>
        ) : pending.has(id) ? (
          <button
            className="text"
            onClick={() => {
              fail("");
              setJob(pending.get(id));
            }}
          >
            {ui("Check translation")}
          </button>
        ) : (
          (!dub || more) && (
            <>
              <label>
                {ui("Translate from")} {nameOf(locale)} {ui("to")}
                <select
                  aria-label={ui("Translation language")}
                  value={lang}
                  onChange={(e) => {
                    setLang(e.target.value);
                    agree(false);
                  }}
                >
                  {languages
                    .filter(([code]) => code !== locale && code !== "mixed")
                    .map(([code, name]) => (
                      <option value={code} key={code}>
                        {name}
                      </option>
                    ))}
                </select>
              </label>
              <small>
                {ui(
                  "Sarvam Content Studio uses a preset narrator. No cloning. The audio may be retained by Sarvam. Check translations against the original.",
                )}
              </small>
              <label className="consent">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => agree(e.target.checked)}
                />
                {ui(
                  "I have the speaker’s permission to send this recording to Sarvam for dubbing.",
                )}
              </label>
              <button className="ink full" disabled={!agreed} onClick={start}>
                <AudioLines size={17} />
                {dub ? ui("Replace translation") : ui("Create translation")}
              </button>
            </>
          )
        )}
      </div>
    </details>
  );
}
