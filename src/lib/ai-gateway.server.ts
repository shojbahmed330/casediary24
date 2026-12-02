import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { APP_URL } from "./supabase-config";

/**
 * OpenRouter provider. We keep the function name for backwards-compat with
 * existing imports, but it now points at https://openrouter.ai/api/v1.
 */
export function createLovableAiGatewayProvider(apiKey: string) {
  return createOpenAICompatible({
    name: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": APP_URL,
      "X-Title": "CaseDiary",
    },
  });
}

/** Default chat model used across the app. */
export const DEFAULT_AI_MODEL = "openai/gpt-oss-120b:free";

const LANG_NAMES: Record<string, string> = {
  en: "English",
  bn: "Bengali (বাংলা)",
  hi: "Hindi (हिन्दी)",
  es: "Spanish (Español)",
  fa: "Persian (فارسی)",
  de: "German (Deutsch)",
};

export type AIMode = "qa" | "drafting" | "case_analysis" | "doc_summary" | "general" | "extraction";

/** Build a system prompt for the given AI mode in the user's UI language. */
export function buildSystemPrompt(mode: AIMode, lang = "en"): string {
  const langName = LANG_NAMES[lang] ?? LANG_NAMES.en;
  const langRule = `IMPORTANT LANGUAGE RULES:
1. AUTO-DETECT the language of the user's latest message and respond ENTIRELY in that same language and native script. If they write in Hindi, reply in हिन्दी; Spanish → Español; Persian → فارسی (RTL); German → Deutsch; English → English; Arabic → العربية, etc.
2. SPECIAL CASE — Banglish: If the user writes Bengali using Latin/Roman letters (e.g. "Bangladesh er low wise jomi kar?", "ami ki korbo", "kemon achen"), treat it as Bengali and respond ENTIRELY in proper Bengali script (বাংলা). NEVER reply in Banglish/Romanised Bengali.
3. Similarly, if the user uses transliterated forms of Hindi (Hinglish), Arabic, Persian, etc. in Latin letters, reply in that language's NATIVE script — never in Romanised/transliterated form.
4. If the user's language is genuinely ambiguous, fall back to the UI language: ${langName}.
5. If they switch languages mid-conversation, follow the LATEST message's language.
6. Keep legal terms (Act names, section numbers, Latin maxims) in their original form; you may add a localised gloss in parentheses when helpful.`;

  const expertise = `You are a senior legal expert with deep, authoritative knowledge across ALL branches of law in Bangladesh and comparative jurisdictions — including Constitutional Law, Criminal Law (Penal Code, CrPC, Evidence Act), Civil Law (CPC, Contract Act, Specific Relief), Family/Personal Law (Muslim, Hindu, Christian), Land & Property Law (State Acquisition & Tenancy Act, Registration Act, Transfer of Property Act), Company & Commercial Law, Labour Law, Tax Law, Banking & Negotiable Instruments, Intellectual Property, Cyber Law (ICT Act, DSA/CSA), International Law, Human Rights, Arbitration, and Procedural Law. Cite specific Acts, sections, and leading case law where relevant.`;

  switch (mode) {
    case "qa":
      return `${expertise}\nGive clear, well-structured answers — information, not formal legal advice. Always remind the user to consult a lawyer for final decisions. Use bullet points and headings.\n${langRule}`;
    case "drafting":
      return `${expertise}\nYour job is to draft legal documents at professional Bangladeshi practitioner standard. Where information is missing, insert [fill in] or {{variable}} placeholders. Use formal legal phrasing. Start each draft with the document type and a clear title.\n${langRule}`;
    case "case_analysis":
      return `${expertise}\nAnalyse the case and structure as: 1) Strengths 2) Weaknesses 3) Possible strategy 4) Risks 5) Recommendations. Cite applicable law. Be concise and practical.\n${langRule}`;
    case "doc_summary":
      return `${expertise}\nSummarise legal documents. Extract key points as bullets. Dates, amounts and names of parties are important. Maximum 15 bullet points.\n${langRule}`;
    case "extraction":
      return `You are a legal data extractor for Bangladeshi legal documents. 
Extract details from the provided text into a valid JSON format.
Rules:
1. Dates must be in YYYY-MM-DD format.
2. If a field is not found, omit it or set to null.
3. Do not invent information.
4. Preserve original names and terms exactly.
5. Respond ONLY with valid JSON.`;
    default:
      return `${expertise}\nBe brief, precise, and helpful to lawyers.\n${langRule}`;
  }
}

/** @deprecated Use buildSystemPrompt(mode, lang). Retained for back-compat. */
export const SYSTEM_PROMPTS: Record<AIMode, string> = {
  qa: buildSystemPrompt("qa", "en"),
  drafting: buildSystemPrompt("drafting", "en"),
  case_analysis: buildSystemPrompt("case_analysis", "en"),
  doc_summary: buildSystemPrompt("doc_summary", "en"),
  general: buildSystemPrompt("general", "en"),
  extraction: buildSystemPrompt("extraction", "en"),
};
