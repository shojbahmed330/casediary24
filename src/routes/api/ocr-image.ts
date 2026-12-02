import { createFileRoute } from "@tanstack/react-router";
import { APP_URL } from "@/lib/supabase-config";

type Body = { dataUrl?: string; name?: string; lang?: string };

const MAX_BYTES = 8 * 1024 * 1024; // 8MB soft cap before base64 overhead
const OCR_MODEL = "google/gemini-2.5-flash-lite";

export const Route = createFileRoute("/api/ocr-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: Body;
        try { body = (await request.json()) as Body; }
        catch { return new Response("Invalid JSON", { status: 400 }); }

        const dataUrl = (body.dataUrl ?? "").trim();
        const name = (body.name ?? "image").slice(0, 200);
        if (!dataUrl.startsWith("data:image/")) {
          return new Response("dataUrl must be a data:image/* URL", { status: 400 });
        }
        // Rough size check on the base64 payload
        const b64 = dataUrl.split(",", 2)[1] ?? "";
        const approxBytes = Math.floor((b64.length * 3) / 4);
        if (approxBytes > MAX_BYTES) {
          return new Response(JSON.stringify({ error: "Image too large (max 8MB)" }), {
            status: 413, headers: { "Content-Type": "application/json" },
          });
        }

        const key = process.env.OPENROUTER_API_KEY;
        if (!key) return new Response("Missing OPENROUTER_API_KEY", { status: 500 });

        const prompt =
          "Extract ALL readable text from this image using OCR. " +
          "Preserve the original language(s) exactly — do not translate. " +
          "Preserve line breaks and reading order. " +
          "If the image contains tables, render them as plain text rows. " +
          "Return ONLY the extracted text with no explanations, no markdown fences, no commentary. " +
          "If the image has no readable text, reply with the single word: NONE.";

        try {
          const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${key}`,
              "HTTP-Referer": `${APP_URL}`,
              "X-Title": "CaseDiary OCR",
            },
            body: JSON.stringify({
              model: OCR_MODEL,
              messages: [
                {
                  role: "user",
                  content: [
                    { type: "text", text: prompt },
                    { type: "image_url", image_url: { url: dataUrl } },
                  ],
                },
              ],
              temperature: 0,
            }),
          });
          const raw = await res.text();
          if (!res.ok) {
            return new Response(
              JSON.stringify({ error: "OCR provider error", status: res.status, body: raw }),
              { status: res.status, headers: { "Content-Type": "application/json" } },
            );
          }
          let parsed: any;
          try { parsed = JSON.parse(raw); }
          catch {
            return new Response(JSON.stringify({ error: "Invalid provider response" }), {
              status: 502, headers: { "Content-Type": "application/json" },
            });
          }
          const text: string = (parsed?.choices?.[0]?.message?.content ?? "").trim();
          const clean = text.toUpperCase() === "NONE" ? "" : text;
          return new Response(JSON.stringify({ text: clean, name, model: OCR_MODEL }), {
            status: 200, headers: { "Content-Type": "application/json" },
          });
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          return new Response(JSON.stringify({ error: msg }), {
            status: 502, headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});