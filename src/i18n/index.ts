import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import bn from "./locales/bn/common.json";
import en from "./locales/en/common.json";
import hi from "./locales/hi/common.json";
import es from "./locales/es/common.json";
import fa from "./locales/fa/common.json";
import de from "./locales/de/common.json";

export const SUPPORTED_LANGUAGES = [
  { code: "bn", label: "বাংলা", flag: "🇧🇩", dir: "ltr" },
  { code: "en", label: "English", flag: "🇬🇧", dir: "ltr" },
  { code: "hi", label: "हिन्दी", flag: "🇮🇳", dir: "ltr" },
  { code: "es", label: "Español", flag: "🇪🇸", dir: "ltr" },
  { code: "fa", label: "فارسی", flag: "🇮🇷", dir: "rtl" },
  { code: "de", label: "Deutsch", flag: "🇩🇪", dir: "ltr" },
] as const;

export type LangCode = (typeof SUPPORTED_LANGUAGES)[number]["code"];

const LANG_STORAGE_KEY = "casediary_lang";

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources: {
        bn: { common: bn },
        en: { common: en },
        hi: { common: hi },
        es: { common: es },
        fa: { common: fa },
        de: { common: de },
      },
      // Always init with "bn" so SSR and first client render match (no hydration mismatch).
      // Stored preference is applied post-hydration in the effect below.
      lng: "bn",
      fallbackLng: ["bn", "en"],
      supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
      defaultNS: "common",
      ns: ["common"],
      interpolation: { escapeValue: false },
      // Polish: when a key is missing in the active locale, humanize the last
      // segment instead of leaking dotted keys to users (e.g. "audit.empty" → "Empty").
      parseMissingKeyHandler: (key: string, defaultValue?: string) => {
        if (defaultValue) return defaultValue;
        const tail = key.split(".").pop() ?? key;
        return tail
          .replace(/[_-]+/g, " ")
          .replace(/([a-z])([A-Z])/g, "$1 $2")
          .replace(/\b\w/g, (c) => c.toUpperCase());
      },
    });
}

export function applyDirection(lang: string) {
  if (typeof document === "undefined") return;
  const entry = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
  document.documentElement.dir = entry?.dir ?? "ltr";
  document.documentElement.lang = lang;
}

i18n.on("languageChanged", applyDirection);
i18n.on("languageChanged", (lng) => {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(LANG_STORAGE_KEY, lng); } catch { /* ignore */ }
});
if (typeof document !== "undefined") applyDirection(i18n.language || "bn");

// After hydration, switch to the user's stored language preference.
if (typeof window !== "undefined") {
  // Defer to next tick so React hydration completes first.
  setTimeout(() => {
    try {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (stored && stored !== i18n.language && SUPPORTED_LANGUAGES.some((l) => l.code === stored)) {
        i18n.changeLanguage(stored);
      }
    } catch { /* ignore */ }
  }, 0);
}

export default i18n;