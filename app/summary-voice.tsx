"use client";
import { useCopy } from "./ui";

import { useEffect, useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { guides } from "../lib/guides";

// No activity stats are sent to an external TTS provider. Only offer voices
// whose browser-reported localService flag is true.
const summaries: Record<string, (steps: number, m: number) => string> = {
  en: (s, m) => `You walked ${s} steps. About ${m} metres.`,
  ta: (s, m) => `நீங்கள் ${s} அடிகள் நடந்தீர்கள். தோராயமாக ${m} மீட்டர்.`,
  hi: (s, m) => `आप ${s} कदम चले। लगभग ${m} मीटर।`,
  te: (s, m) => `మీరు ${s} అడుగులు నడిచారు. దాదాపు ${m} మీటర్లు.`,
  ml: (s, m) => `നിങ്ങൾ ${s} ചുവടുകൾ നടന്നു. ഏകദേശം ${m} മീറ്റർ.`,
  kn: (s, m) => `ನೀವು ${s} ಹೆಜ್ಜೆ ನಡೆದಿದ್ದೀರಿ. ಸುಮಾರು ${m} ಮೀಟರ್.`,
  bn: (s, m) => `আপনি ${s} পা হেঁটেছেন। প্রায় ${m} মিটার।`,
  mr: (s, m) => `तुम्ही ${s} पावले चाललात. अंदाजे ${m} मीटर.`,
  gu: (s, m) => `તમે ${s} પગલાં ચાલ્યા. આશરે ${m} મીટર.`,
  pa: (s, m) => `ਤੁਸੀਂ ${s} ਕਦਮ ਤੁਰੇ। ਲਗਭਗ ${m} ਮੀਟਰ।`,
  or: (s, m) => `ଆପଣ ${s} ପାଦ ଚାଲିଛନ୍ତି। ପ୍ରାୟ ${m} ମିଟର।`,
};
export default function SummaryVoice({
  language,
  steps,
  metres,
  narration,
}: {
  language: string;
  steps: number;
  metres: number;
  narration?: (language: string) => string;
}) {
  const ui = useCopy();

  const [voices, change] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, set] = useState(false),
    [error, warn] = useState(false);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  function stop() {
    if (speech.current) {
      speech.current = null;
      window.speechSynthesis?.cancel();
      set(false);
    }
  }
  function interrupt(e: Event) {
    if (!(e.target instanceof Element && e.target.closest(".summaryVoice")))
      stop();
  }
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => change(synth.getVoices().filter((v) => v.localService));
    load();
    synth.addEventListener("voiceschanged", load);
    document.addEventListener("visibilitychange", stop);
    document.addEventListener("play", stop, true);
    document.addEventListener("click", interrupt, true);
    return () => {
      stop();
      synth.removeEventListener("voiceschanged", load);
      document.removeEventListener("visibilitychange", stop);
      document.removeEventListener("play", stop, true);
      document.removeEventListener("click", interrupt, true);
    };
  }, []);
  const find = (key: string) =>
    voices.find((v) => v.lang.split(/[-_]/)[0] === key);
  const lang =
    Object.hasOwn(summaries, language) && find(language) ? language : "en";
  const text = narration ? narration(lang) : summaries[lang](steps, metres);
  const voice = find(lang);
  function speak() {
    if (!voice || speaking) return;
    try {
      document
        .querySelectorAll<HTMLMediaElement>("main audio")
        .forEach((a) => a.pause());
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice.lang;
      u.voice = voice;
      u.onend = () => {
        if (speech.current === u) {
          set(false);
          speech.current = null;
        }
      };
      u.onerror = () => {
        if (speech.current === u) {
          warn(true);
          set(false);
          speech.current = null;
        }
      };
      speech.current = u;
      set(true);
      warn(false);
      window.speechSynthesis.speak(u);
    } catch {
      warn(true);
      set(false);
      speech.current = null;
    }
  }
  return (
    <div className="summaryVoice">
      {voice && !error ? (
        <button className="paceEdit" onClick={speaking ? stop : speak}>
          {speaking ? (
            <>
              <Square size={16} /> {ui("Stop summary")}
            </>
          ) : (
            <>
              <Volume2 size={17} /> {ui("Hear summary ·")} {guides[lang].native}
            </>
          )}
        </button>
      ) : (
        <small role="status">
          {language === "en" || !Object.hasOwn(guides, language) ? (
            "Install an English voice to hear the summary."
          ) : (
            <>
              {ui("Spoken summary needs an installed")}{" "}
              {guides[language].native} {ui("or English voice.")}
            </>
          )}
        </small>
      )}
    </div>
  );
}
