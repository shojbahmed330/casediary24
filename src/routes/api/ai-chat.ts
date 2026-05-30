import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createLovableAiGatewayProvider, buildSystemPrompt, DEFAULT_AI_MODEL, type AIMode } from "@/lib/ai-gateway.server";

type Body = { messages?: UIMessage[]; mode?: AIMode; context?: string; lang?: string };

export const Route = createFileRoute("/api/ai-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages, mode = "general", context, lang = "en" } = (await request.json()) as Body;
        if (!Array.isArray(messages)) return new Response("Messages required", { status: 400 });
        const key = process.env.OPENROUTER_API_KEY;
        if (!key) return new Response("Missing OPENROUTER_API_KEY", { status: 500 });

        const gateway = createLovableAiGatewayProvider(key);
        const model = gateway(DEFAULT_AI_MODEL);
        const baseSystem = buildSystemPrompt(mode, lang);
        const system = context ? `${baseSystem}\n\nContext:\n${context}` : baseSystem;

        try {
          const result = streamText({
            model,
            system,
            messages: await convertToModelMessages(messages),
          });
          return result.toUIMessageStreamResponse({ originalMessages: messages });
        } catch (e: any) {
          const msg = e?.message ?? "AI error";
          const status = e?.statusCode ?? 500;
          return new Response(msg, { status });
        }
      },
    },
  },
});