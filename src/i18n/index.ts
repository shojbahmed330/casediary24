import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import bn from "./locales/bn/common.json";
import bnSA from "./locales/bn/superadmin.json";
import en from "./locales/en/common.json";
import enSA from "./locales/en/superadmin.json";
import hi from "./locales/hi/common.json";
import es from "./locales/es/common.json";
import fa from "./locales/fa/common.json";
import de from "./locales/de/common.json";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧", dir: "ltr" },
  { code: "bn", label: "বাংলা", flag: "🇧🇩", dir: "ltr" },
  { code: "hi", label: "हिन्दी", flag: "🇮🇳", dir: "ltr" },
  { code: "es", label: "Español", flag: "🇪🇸", dir: "ltr" },
  { code: "fa", label: "فارسی", flag: "🇮🇷", dir: "rtl" },
  { code: "de", label: "Deutsch", flag: "🇩🇪", dir: "ltr" },
] as const;

export type LangCode = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export const LANG_STORAGE_KEY = "casediary_lang";
export const LANG_COOKIE_KEY = "casediary_lang";
const CODES = SUPPORTED_LANGUAGES.map((l) => l.code) as string[];
const DEFAULT_LANG: LangCode = "bn"; // Primary market: Bangladesh — used only if nothing else is detected.

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

/** Resolve the initial language before i18n init.
 *  Order: cookie → localStorage → navigator.language prefix → DEFAULT_LANG.
 *  On server, checks a pre-populated global set by the SSR shell (see __root). */
export function resolveInitialLanguage(): LangCode {
  // SSR: honour the language stashed on globalThis by the request handler.
  const ssrLang = (globalThis as { __CD_LANG__?: string }).__CD_LANG__;
  if (ssrLang && CODES.includes(ssrLang)) return ssrLang as LangCode;

  if (typeof window === "undefined") return DEFAULT_LANG;

  const fromCookie = readCookie(LANG_COOKIE_KEY);
  if (fromCookie && CODES.includes(fromCookie)) return fromCookie as LangCode;

  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored && CODES.includes(stored)) return stored as LangCode;
  } catch { /* ignore */ }

  const nav = window.navigator?.language ?? "";
  const prefix = nav.split("-")[0].toLowerCase();
  if (CODES.includes(prefix)) return prefix as LangCode;

  return DEFAULT_LANG;
}

const initialLang = resolveInitialLanguage();

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources: {
        bn: { common: bn, superadmin: bnSA },
        en: { common: en, superadmin: enSA },
        hi: { common: hi },
        es: { common: es },
        fa: { common: fa },
        de: { common: de },
      },
      lng: initialLang,
      // English-only fallback. Never fall back to Bengali — that leaks
      // Bengali strings into other locales when a key is missing.
      fallbackLng: "en",
      supportedLngs: CODES,
      defaultNS: "common",
      ns: ["common", "superadmin"],
      interpolation: { escapeValue: false },
      // When a key is missing in the active locale, humanize the last
      // segment instead of leaking dotted keys to users.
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

i18n.on("languageChanged", (lng) => {
  applyDirection(lng);
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(LANG_STORAGE_KEY, lng); } catch { /* ignore */ }
  writeCookie(LANG_COOKIE_KEY, lng);
});

if (typeof document !== "undefined") applyDirection(i18n.language || initialLang);

export default i18n;