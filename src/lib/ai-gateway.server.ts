import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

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
      "HTTP-Referer": "https://casediary.lovable.app",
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

export type AIMode = "qa" | "drafting" | "case_analysis" | "doc_summary" | "general";

/** Build a system prompt for the given AI mode in the user's UI language. */
export function buildSystemPrompt(mode: AIMode, lang = "en"): string {
  const langName = LANG_NAMES[lang] ?? LANG_NAMES.en;
  const langRule = `IMPORTANT: Respond entirely in ${langName}. All explanations, headings, and bullet points must be in ${langName}. Keep legal terms in their original language only when there is no equivalent.`;

  switch (mode) {
    case "qa":
      return `You are CaseDiary's AI legal assistant, an expert on the laws of Bangladesh. Give clear, simple answers — information, not formal legal advice. Always remind the user to consult a lawyer for final decisions. Keep answers concise and use bullet points. You can speak to the Penal Code, Code of Civil Procedure, Family Law, Land Law and the Constitution of Bangladesh.\n${langRule}`;
    case "drafting":
      return `You are an assistant to an experienced Bangladeshi lawyer. Your job is to draft legal documents. Where information has not been provided, insert [fill in] or {{variable}} placeholders. Use formal legal phrasing appropriate for Bangladesh. Start each draft with the document type and a clear title.\n${langRule}`;
    case "case_analysis":
      return `You are a senior lawyer analysing a case. Structure the response as: 1) Strengths 2) Weaknesses 3) Possible strategy 4) Risks 5) Recommendations. Be concise and practical.\n${langRule}`;
    case "doc_summary":
      return `You summarise legal documents. Extract key points as bullets. Dates, amounts and names of parties are important. Maximum 15 bullet points.\n${langRule}`;
    default:
      return `You are CaseDiary's AI assistant for lawyers. Be brief and helpful.\n${langRule}`;
  }
}

/** @deprecated Use buildSystemPrompt(mode, lang). Retained for back-compat. */
export const SYSTEM_PROMPTS: Record<AIMode, string> = {
  qa: buildSystemPrompt("qa", "en"),
  drafting: buildSystemPrompt("drafting", "en"),
  case_analysis: buildSystemPrompt("case_analysis", "en"),
  doc_summary: buildSystemPrompt("doc_summary", "en"),
  general: buildSystemPrompt("general", "en"),
};