import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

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

if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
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
      fallbackLng: ["bn", "en"],
      supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
      defaultNS: "common",
      ns: ["common"],
      interpolation: { escapeValue: false },
      detection: {
        order: ["localStorage", "navigator", "htmlTag"],
        caches: ["localStorage"],
        lookupLocalStorage: "casediary_lang",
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
if (typeof document !== "undefined") applyDirection(i18n.language || "bn");

export default i18n;