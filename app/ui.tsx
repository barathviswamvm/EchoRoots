"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { showFirstWalk } from "../lib/welcome.mjs";
import { FamilyNames } from "./family-name";
import { Welcome } from "./welcome";
import { Footprints, Languages } from "lucide-react";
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
  const [loaded, store] = useState<{ language: string; copy: Copy } | null>(
    null,
  );
  const [welcome, showWelcome] = useState(false);
  const [pending, setPending] = useState(false);
  const version = useRef(0);
  const change = useCallback(async (code: string, persist = true) => {
    if (!Object.hasOwn(guides, code)) return;
    const token = ++version.current;
    setPending(true);
    let copy: Copy = (key) => key;
    try {
      if (Object.hasOwn(catalogs, code)) {
        const labels = await catalogs[code]();
        copy = localizer(labels.default);
      }
    } catch {
      if (token !== version.current) return;
      setPending(false);
      store((current) => current || { language: "en", copy });
      return;
    }
    if (token !== version.current) return;
    if (persist) {
      try {
        localStorage.setItem("amma:guide", code);
      } catch {}
      const url = new URL(location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", code);
        history.replaceState(history.state, "", url);
      }
    }
    document.documentElement.lang = code;
    store({ language: code, copy });
    setPending(false);
  }, []);
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get("lang");
    let saved = null;
    try {
      saved = localStorage.getItem("amma:guide");
    } catch {}
    const code =
      requested && Object.hasOwn(guides, requested) ? requested : saved;
    void change(code && Object.hasOwn(guides, code) ? code : "en", false);
    showWelcome(
      showFirstWalk(location.hash, (key: string) => localStorage.getItem(key)),
    );
    const visit = () =>
      showWelcome(["#welcome", "#personal"].includes(location.hash));
    window.addEventListener("hashchange", visit);
    return () => {
      version.current++;
      window.removeEventListener("hashchange", visit);
    };
  }, [change]);
  const finish = () => {
    if (["#welcome", "#personal"].includes(location.hash))
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    try {
      localStorage.setItem("amma:welcomed", "1");
    } catch {}
    showWelcome(false);
  };
  const value = useMemo(
    () => loaded && { ...loaded, change },
    [loaded, change],
  );
  if (!value)
    return (
      <div className="homeLoad" aria-busy="true" role="status">
        <Footprints size={44} />
      </div>
    );
  return (
    <Language.Provider value={value}>
      <FamilyNames>
        {children}
        {welcome && <Welcome {...value} close={finish} pending={pending} />}
      </FamilyNames>
    </Language.Provider>
  );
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
