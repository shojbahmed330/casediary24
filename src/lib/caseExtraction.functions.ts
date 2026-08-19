import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { buildSystemPrompt, createLovableAiGatewayProvider } from "./ai-gateway.server";
import { generateText } from "ai";

const extractionSchema = z.object({
  case_title: z.string().nullable().optional(),
  case_number: z.string().nullable().optional(),
  case_type: z.string().nullable().optional(),
  court_name: z.string().nullable().optional(),
  bench_number: z.string().nullable().optional(),
  judge_name: z.string().nullable().optional(),
  filing_date: z.string().nullable().optional(),
  opposite_party: z.string().nullable().optional(),
  act_section: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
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
    const system = buildSystemPrompt("extraction", data.lang || "en");

    const { text: aiResponse } = await generateText({
      model: provider("google/gemini-2.0-flash-001"),
      system,
      prompt: `Extract details from this legal document text into JSON:\n\n${data.text}\n\nSchema: { case_title, case_number, case_type, court_name, bench_number, judge_name, filing_date, opposite_party, act_section, description }`,
      temperature: 0,
    });

    try {
      const start = aiResponse.indexOf("{");
      const end = aiResponse.lastIndexOf("}");
      if (start === -1 || end === -1) throw new Error("No JSON found");
      const jsonStr = aiResponse.substring(start, end + 1);
      const parsed = JSON.parse(jsonStr);
      
      // Basic cleaning: remove empty strings or "null" strings
      const clean = Object.fromEntries(
        Object.entries(parsed).map(([k, v]) => [
          k, 
          (typeof v === 'string' && (v.trim() === '' || v.toLowerCase() === 'unknown' || v.toLowerCase() === 'n/a')) ? null : v
        ])
      );

      return extractionSchema.parse(clean);
    } catch (e) {
      console.error("AI extraction parse error:", aiResponse, e);
      return {};
    }
  });
