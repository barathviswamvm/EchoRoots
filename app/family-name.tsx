"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { Heart, PencilLine, X, Headphones, ArrowRight } from "lucide-react";
import { useLanguage } from "./ui";
import { storyFor } from "../lib/family-stories";
import "./family-name.css";
import { storyCopy } from "../lib/story-copy";

const FamilyName = createContext({
  brand: "Walk with Amma",
  mom: "Amma",
  edit: () => {},
});
export const useFamilyName = () => useContext(FamilyName);
const clean = (s: string) =>
  Array.from(s.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, "").trim())
    .slice(0, 28)
    .join("");
export function FamilyNames({ children }: { children: ReactNode }) {
  const { language, copy: ui } = useLanguage();
  const story = storyFor(language);
  const key = "amma:family-name:v1:" + language;
  const [names, update] = useState<Record<string, string>>({});
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState("");
  useEffect(() => {
    try {
      const value = localStorage.getItem(key);
      if (value) update((n) => ({ ...n, [key]: clean(value) }));
    } catch {}
  }, [key]);
  const words = storyCopy(language);
  const base = story?.mom || "Amma",
    mom = names[key] || base;
  const label = (n: string) => {
    const value = n || base;
    if (!story || value === base) return story?.brand || "Walk with Amma";
    if (language === "bn") return value + "র সঙ্গে হাঁটি";
    if (language === "ta") return value + " உடன் நடப்போம்";
    if (language === "ml") return value + " ഒപ്പം നടക്കാം";
    return story.brand.replace(base, () => value);
  };
  const brand = label(mom);
  useEffect(() => {
    document.title = brand;
  }, [brand]);
  function edit() {
    setDraft(mom);
    dialog.current?.showModal();
  }
  function save(value: string) {
    const name = clean(value);
    update((n) => ({ ...n, [key]: name }));
    try {
      if (name && name !== base) localStorage.setItem(key, name);
      else localStorage.removeItem(key);
    } catch {}
    dialog.current?.close();
  }
  return (
    <FamilyName.Provider value={{ brand, mom, edit }}>
      {children}
      <dialog
        ref={dialog}
        className="fnDialog"
        aria-labelledby="fnTitle"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(draft);
          }}
        >
          <div className="bar">
            <span className="kicker">
              <Heart size={17} />
              {ui("Your family")}
            </span>
            <button
              type="button"
              className="round"
              aria-label={ui("Close")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <h2 id="fnTitle">{ui("What do you call her?")}</h2>
          <input
            dir="auto"
            aria-label={ui("Name")}
            autoComplete="off"
            value={draft}
            placeholder={base}
            maxLength={28}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(e) => e.target.select()}
          />
          <div className="fnNames">
            {[base, words.one, words.two].map((v) => (
              <button
                type="button"
                key={v}
                aria-pressed={draft === v}
                onClick={() => setDraft(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <strong translate="no">{label(clean(draft))}</strong>
          <p>
            {ui(
              "Only on this device. Your recordings keep their original names.",
            )}
          </p>
          <div className="bar">
            <button className="text" type="button" onClick={() => save("")}>
              {ui("Use default")}
            </button>
            <button type="submit" className="ink">
              {ui("Save name")}
            </button>
          </div>
        </form>
      </dialog>
    </FamilyName.Provider>
  );
}
export function FamilyStory({ preview }: { preview: () => void }) {
  const { language, copy: ui } = useLanguage();
  const item = storyFor(language),
    { edit, mom } = useFamilyName();
  if (!item) return null;
  return (
    <section className="fnStory">
      <div>
        <span className="fnIcon">
          <Headphones size={22} />
        </span>
        <span>
          <small>
            {ui("Fictional voice")} · 3 × 500 {ui("steps")}
          </small>
          <strong>{storyCopy(language).home}</strong>
        </span>
      </div>
      <button onClick={preview} className="fnTry">
        {storyCopy(language).walk} <ArrowRight size={16} />
      </button>
      <button className="fnEdit" aria-label={ui("Change name")} onClick={edit}>
        <PencilLine size={15} />
        <bdi translate="no">{mom}</bdi>
      </button>
    </section>
  );
}
