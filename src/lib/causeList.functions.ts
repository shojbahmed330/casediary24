import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

export interface CauseListEntry {
  serial_no: string | null;
  case_number: string | null;
  case_type: string | null;
  parties: string | null;
  court_name: string | null;
  bench_number: string | null;
  judge_name: string | null;
  hearing_date: string | null;
  next_date: string | null;
  purpose: string | null;
  order_text: string | null;
}

const entrySchema = z.object({
  serial_no: z.union([z.string(), z.number()]).nullable().optional(),
  case_number: z.string().nullable().optional(),
  case_type: z.string().nullable().optional(),
  parties: z.string().nullable().optional(),
  court_name: z.string().nullable().optional(),
  bench_number: z.union([z.string(), z.number()]).nullable().optional(),
  judge_name: z.string().nullable().optional(),
  hearing_date: z.string().nullable().optional(),
  next_date: z.string().nullable().optional(),
  purpose: z.string().nullable().optional(),
  order_text: z.string().nullable().optional(),
});

const SYSTEM = `You parse Bangladeshi court CAUSE LISTS (দৈনিক কার্যতালিকা) and cause-list style order sheets.
The text comes from a PDF, web page or OCR of a scanned list, so columns may be misaligned.
Return ONLY valid JSON of the shape: { "list_date": "YYYY-MM-DD|null", "court_name": "string|null", "entries": [ ... ] }
Each entry: { serial_no, case_number, case_type, parties, court_name, bench_number, judge_name, hearing_date, next_date, purpose, order_text }
Rules:
1. serial_no is the item/serial number in the list (ক্রমিক নং). Keep it as printed.
2. case_number must keep its printed form exactly (e.g. "Writ Petition No. 1234 of 2023", "সি.আর. মামলা নং ৫৬/২০২৪").
3. All dates in YYYY-MM-DD. Convert Bengali digits/months to Gregorian ISO. If the year is missing, use the list date's year.
4. hearing_date = the date this list is for. next_date = a later/adjourned date if the row mentions one.
5. order_text = any order/result text printed for that row, otherwise null.
6. Never invent rows or values. Unknown fields must be null.
7. Respond with JSON only — no markdown fences, no commentary.`;

export const parseCauseList = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        text: z.string().min(10),
        listDate: z.string().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) throw new Error("Missing OPENROUTER_API_KEY");

    const provider = createLovableAiGatewayProvider(apiKey);
    const { text: aiResponse } = await generateText({
      model: provider("google/gemini-2.0-flash-001"),
      system: SYSTEM,
      prompt: `${data.listDate ? `The list date is ${data.listDate}.\n\n` : ""}Cause list text:\n\n${data.text}`,
      temperature: 0,
    });

    const start = aiResponse.indexOf("{");
    const end = aiResponse.lastIndexOf("}");
    if (start === -1 || end === -1) {
      return { list_date: null, court_name: null, entries: [] as CauseListEntry[] };
    }

    let parsed: any;
    try {
      parsed = JSON.parse(aiResponse.slice(start, end + 1));
    } catch {
      return { list_date: null, court_name: null, entries: [] as CauseListEntry[] };
    }

    const norm = (v: unknown): string | null => {
      if (v === null || v === undefined) return null;
      const s = String(v).trim();
      if (!s || /^(null|n\/a|unknown|-|—)$/i.test(s)) return null;
      return s;
    };

    const entries: CauseListEntry[] = Array.isArray(parsed?.entries)
      ? parsed.entries
          .map((raw: unknown) => {
            const e = entrySchema.safeParse(raw);
            if (!e.success) return null;
            const v = e.data;
            return {
              serial_no: norm(v.serial_no),
              case_number: norm(v.case_number),
              case_type: norm(v.case_type),
              parties: norm(v.parties),
              court_name: norm(v.court_name) ?? norm(parsed?.court_name),
              bench_number: norm(v.bench_number),
              judge_name: norm(v.judge_name),
              hearing_date: norm(v.hearing_date) ?? norm(parsed?.list_date) ?? data.listDate ?? null,
              next_date: norm(v.next_date),
              purpose: norm(v.purpose),
              order_text: norm(v.order_text),
            } satisfies CauseListEntry;
          })
          .filter((e: CauseListEntry | null): e is CauseListEntry => !!e && (!!e.case_number || !!e.parties))
      : [];

    return {
      list_date: norm(parsed?.list_date) ?? data.listDate ?? null,
      court_name: norm(parsed?.court_name),
      entries,
    };
  });
