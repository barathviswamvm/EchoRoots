"use client";

import { useEffect, useRef, useState } from "react";
import { Languages } from "lucide-react";
import { guides } from "../lib/guides";
import labels from "../lib/conversation-copy.json";
import { translateDraft } from "../lib/paired-caption.mjs";
import { useLanguage } from "./ui";
import css from "./paired-caption.module.css";

export type Caption = Awaited<ReturnType<typeof translateDraft>>["caption"];
const approximate = {
  en: "AI translation · may contain errors",
  ta: "AI மொழிபெயர்ப்பில் பிழைகள் இருக்கலாம்",
  hi: "AI अनुवाद में गलती हो सकती है",
  te: "AI అనువాదంలో పొరపాట్లు ఉండవచ్చు",
  kn: "AI ಅನುವಾದದಲ್ಲಿ ತಪ್ಪುಗಳಿರಬಹುದು",
  ml: "AI പരിഭാഷയിൽ പിശകുകൾ ഉണ്ടാകാം",
  mr: "AI भाषांतरात चुका असू शकतात",
  bn: "AI অনুবাদে ভুল থাকতে পারে",
  gu: "AI અનુવાદમાં ભૂલો હોઈ શકે છે",
  pa: "AI ਅਨੁਵਾਦ ਵਿੱਚ ਗਲਤੀਆਂ ਹੋ ਸਕਦੀਆਂ ਹਨ",
  or: "AI ଅନୁବାଦରେ ଭୁଲ ଥାଇପାରେ",
};
export function NoteCaption({ caption }: { caption: Caption }) {
  const { language } = useLanguage();
  return (
    <div className={css.caption} role="status">
      <small>
        <Languages size={15} aria-hidden="true" /> {guides[caption.from].native}{" "}
        → {guides[caption.to].native} ·{" "}
        {approximate[language as keyof typeof approximate] ?? approximate.en}
      </small>
      <div lang={caption.to} dir="auto">
        {caption.translated}
      </div>
    </div>
  );
}
export function CaptionEditor({
  draft,
  update,
  busy,
  start,
  locked,
  reply,
}: {
  draft: string;
  update: (value: Caption | null) => void;
  busy: boolean;
  start: (v: boolean) => void;
  locked: boolean;
  reply: Caption | null;
}) {
  const { language, copy: ui } = useLanguage();
  const w = labels[language as keyof typeof labels] ?? labels.en;
  const [from, setFrom] = useState<string>(reply?.to ?? language);
  const [to, setTo] = useState<string>(
    reply?.from ?? (language === "en" ? "ta" : "en"),
  );
  const [consent, agree] = useState(false);
  const [issue, warn] = useState(false);
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof translateDraft>>>();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  function clear() {
    request.current?.abort();
    request.current = null;
    start(false);
    warn(false);
    update(null);
    setResult(undefined);
    agree(false);
  }
  async function translate() {
    if (!consent || request.current || locked || from === to) return;
    const controller = new AbortController();
    request.current = controller;
    start(true);
    warn(false);
    try {
      const next = await translateDraft({
        from,
        to,
        draft,
        consent,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setResult(next);
        update(next.caption);
      }
    } catch {
      if (!controller.signal.aborted) warn(true);
    } finally {
      if (request.current === controller) {
        request.current = null;
        start(false);
      }
    }
  }
  return (
    <details
      className={css.editor}
      onToggle={(e) => {
        if (!e.currentTarget.open && !locked && !result) clear();
      }}
    >
      <summary>
        <Languages size={17} aria-hidden="true" />
        {w.title}
        {result ? " ✓" : ""}
      </summary>
      <div className={css.pair}>
        {[from, to].map((key, i) => (
          <label key={i}>
            {i ? w.to : w.from}
            <select
              value={key}
              disabled={locked || busy}
              onChange={(e) => {
                clear();
                const code = e.target.value;
                if (i === 1) {
                  if (code === from) setFrom(to);
                  setTo(code);
                } else {
                  if (code === to) setTo(from);
                  setFrom(code);
                }
              }}
            >
              {Object.entries(guides).map(([id, g]) => (
                <option key={id} lang={id} value={id}>
                  {g.native}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {!result && !busy && (
        <label className={css.opt}>
          <input
            type="checkbox"
            checked={consent}
            disabled={locked}
            onChange={(e) => agree(e.target.checked)}
          />
          {w.private}
        </label>
      )}
      {result ? (
        <>
          <div className={css.original} lang={from}>
            {result.transcript}
          </div>
          <NoteCaption caption={result.caption} />
          <small>{ui("Review AI suggestions first.")}</small>
        </>
      ) : null}
      {issue && (
        <p role="alert">
          {ui(
            "Could not complete this. Check microphone, storage or connection and try again.",
          )}
        </p>
      )}
      {busy || result ? (
        <button
          type="button"
          className={css.action}
          disabled={locked}
          onClick={clear}
        >
          {busy ? "… " : ""}
          {ui("Cancel")}
        </button>
      ) : (
        <button
          type="button"
          className={css.action}
          disabled={locked || !consent}
          onClick={translate}
        >
          {ui("Translate")} · {guides[to].native}
        </button>
      )}
    </details>
  );
}
