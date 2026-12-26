"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useMemo,
  type ReactNode,
} from "react";
import { Languages } from "lucide-react";
import { guides } from "../lib/guides";
import { localizer } from "../lib/localizer.mjs";

type Copy = (key: string) => string;
type Dictionary = Record<string, string>;
const catalogs: Record<string, () => Promise<{ default: Dictionary }>> = {
  ta: () => import("../lib/ui/ta.json"),
  te: () => import("../lib/ui/te.json"),
  hi: () => import("../lib/ui/hi.json"),
  bn: () => import("../lib/ui/bn.json"),
  kn: () => import("../lib/ui/kn.json"),
  ml: () => import("../lib/ui/ml.json"),
  gu: () => import("../lib/ui/gu.json"),
  mr: () => import("../lib/ui/mr.json"),
  or: () => import("../lib/ui/or.json"),
  pa: () => import("../lib/ui/pa.json"),
};
const Language = createContext<{
  language: string;
  change: (code: string) => void;
  copy: Copy;
}>({ language: "en", change: () => {}, copy: (key) => key });
export const useLanguage = () => useContext(Language);
export const useCopy = () => useLanguage().copy;

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, select] = useState("en");
  const [loaded, store] = useState<{ code: string; copy: Copy } | null>(null);
  const change = useCallback((code: string) => {
    if (!Object.hasOwn(guides, code)) return;
    select(code);
    try {
      localStorage.setItem("amma:guide", code);
    } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", code);
      history.replaceState(history.state, "", url);
    }
  }, []);
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get("lang");
    let saved = null;
    try {
      saved = localStorage.getItem("amma:guide");
    } catch {}
    const code =
      requested && Object.hasOwn(guides, requested) ? requested : saved;
    if (code && Object.hasOwn(guides, code)) select(code);
  }, []);
  useEffect(() => {
    let active = true;
    document.documentElement.lang = language;
    if (Object.hasOwn(catalogs, language)) {
      catalogs[language]()
        .then(({ default: labels }) => {
          if (active) store({ code: language, copy: localizer(labels) });
        })
        .catch(() => {
          if (active) select("en");
        });
    }
    return () => {
      active = false;
    };
  }, [language]);
  const value = useMemo(
    () => ({
      language,
      change,
      copy: loaded?.code === language ? loaded.copy : (s: string) => s,
    }),
    [language, change, loaded],
  );
  return <Language.Provider value={value}>{children}</Language.Provider>;
}
export function LanguageControl() {
  const { language, change, copy } = useLanguage();
  return (
    <label className="footLanguage">
      <Languages size={16} />
      {copy("App language")}
      <select
        aria-label={copy("Change app language")}
        value={language}
        onChange={(e) => change(e.target.value)}
      >
        {Object.entries(guides).map(([id, g]) => (
          <option key={id} lang={id} value={id}>
            {g.native}
          </option>
        ))}
      </select>
    </label>
  );
}

export function displayLocale() {
  const code =
    typeof document === "undefined" ? "en" : document.documentElement.lang;
  return code === "en" ? "en-GB" : code + "-IN-u-nu-latn";
}
