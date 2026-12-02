import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-config";

type Body = {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  reply_to?: string;
  from?: string;
};

export const Route = createFileRoute("/api/send-email")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("authorization");
        if (!auth?.startsWith("Bearer ")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const token = auth.slice(7);

        // Validate the user via their Supabase JWT.
        const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        });
        const { data: userData, error: userErr } = await sb.auth.getUser(token);
        if (userErr || !userData?.user) {
          return new Response("Unauthorized", { status: 401 });
        }

        const RESEND_API_KEY = process.env.RESEND_API_KEY;
        if (!RESEND_API_KEY) {
          return new Response("Email not configured", { status: 500 });
        }

        let body: Body;
        try {
          body = (await request.json()) as Body;
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }
        const { to, subject, html, text, reply_to, from } = body;
        if (!to || !subject || (!html && !text)) {
          return new Response("Missing required fields (to, subject, html|text)", { status: 400 });
        }

        const recipients = Array.isArray(to) ? to : [to];
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        for (const r of recipients) {
          if (typeof r !== "string" || !emailRe.test(r)) {
            return new Response(`Invalid recipient: ${r}`, { status: 400 });
          }
        }
        if (subject.length > 250) {
          return new Response("Subject too long", { status: 400 });
        }

        const payload: Record<string, unknown> = {
          from: from || process.env.RESEND_FROM || "CaseDiary <onboarding@resend.dev>",
          to: recipients,
          subject,
        };
        if (html) payload.html = html;
        if (text) payload.text = text;
        if (reply_to) payload.reply_to = reply_to;

        // Direct Resend API — no Lovable connector dependency, works on Render.
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${RESEND_API_KEY}`,
          },
          body: JSON.stringify(payload),
        });

        const respText = await res.text();
        if (!res.ok) {
          return new Response(
            JSON.stringify({ error: "Resend API error", status: res.status, body: respText }),
            { status: res.status, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(respText, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
