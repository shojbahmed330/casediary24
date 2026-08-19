import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { buildSystemPrompt, createLovableAiGatewayProvider } from "./ai-gateway.server";
import { generateText } from "ai";

const extractionSchema = z.object({
  case_title: z.string().optional(),
  case_number: z.string().optional(),
  case_type: z.string().optional(),
  court_name: z.string().optional(),
  bench_number: z.string().optional(),
  judge_name: z.string().optional(),
  filing_date: z.string().optional(),
  opposite_party: z.string().optional(),
  act_section: z.string().optional(),
  description: z.string().optional(),
});

export const extractCaseDetails = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ 
    text: z.string(),
    lang: z.string().optional() 
  }).parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) throw new Error("Missing OPENROUTER_API_KEY");

    const provider = createLovableAiGatewayProvider(apiKey);
    const system = buildSystemPrompt("general", data.lang || "en") + 
      "\n\nYou are a legal data extractor. Extract case details from the provided text into a JSON format. " +
      "Focus on Bangladeshi legal documents. Dates should be in YYYY-MM-DD format if possible. " +
      "Return ONLY valid JSON matching this schema: " +
      "{ case_title, case_number, case_type, court_name, bench_number, judge_name, filing_date, opposite_party, act_section, description }";

    const { text: aiResponse } = await generateText({
      model: provider("google/gemini-2.0-flash-001"), // Using a fast, high-quality multimodal model
      system,
      prompt: `Extract details from this text:\n\n${data.text}`,
      temperature: 0,
    });

    try {
      // Find the first { and last } to handle markdown blocks
      const start = aiResponse.indexOf("{");
      const end = aiResponse.lastIndexOf("}");
      if (start === -1 || end === -1) throw new Error("No JSON found");
      const jsonStr = aiResponse.substring(start, end + 1);
      return extractionSchema.parse(JSON.parse(jsonStr));
    } catch (e) {
      console.error("AI extraction parse error:", aiResponse, e);
      return {};
    }
  });
