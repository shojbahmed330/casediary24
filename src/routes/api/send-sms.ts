import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://jkvsclmllkxpzpcvmhyt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImprdnNjbG1sbGt4cHpwY3ZtaHl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3ODM4ODUsImV4cCI6MjA5NTM1OTg4NX0.TJ759h92-X1zarBdpvwpMEhPLz2nE7M8TXiE0cevpBE";

type Body = { to: string; message: string };

function normalizePhone(raw: string): string {
  const s = raw.trim().replace(/[\s()-]/g, "");
  if (s.startsWith("+")) return s;
  // Assume BD when 11-digit local starting with 0
  if (/^0\d{10}$/.test(s)) return "+88" + s;
  if (/^\d{11,15}$/.test(s)) return "+" + s;
  return s;
}

async function sendViaTwilio(sid: string, token: string, from: string, to: string, message: string) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
  const body = new URLSearchParams({ To: to, From: from, Body: message });
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(`${sid}:${token}`),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${text}`);
  return text;
}

async function sendViaSslWireless(apiToken: string, senderId: string, to: string, message: string) {
  const msisdn = to.replace(/^\+/, "");
  const res = await fetch("https://smsplus.sslwireless.com/api/v3/send-sms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_token: apiToken,
      sid: senderId,
      msisdn,
      sms: message,
      csms_id: crypto.randomUUID().replace(/-/g, "").slice(0, 20),
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`SSL Wireless ${res.status}: ${text}`);
  return text;
}

async function sendViaCustom(url: string, apiKey: string | null, to: string, message: string) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ to, message }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Custom SMS ${res.status}: ${text}`);
  return text;
}

export const Route = createFileRoute("/api/send-sms")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("authorization");
        if (!auth?.startsWith("Bearer ")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const token = auth.slice(7);

        const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        });
        const { data: userData, error: userErr } = await sb.auth.getUser(token);
        if (userErr || !userData?.user) return new Response("Unauthorized", { status: 401 });

        let body: Body;
        try { body = (await request.json()) as Body; }
        catch { return new Response("Invalid JSON", { status: 400 }); }

        const to = (body.to ?? "").toString();
        const message = (body.message ?? "").toString();
        if (!to || !message) return new Response("Missing to/message", { status: 400 });
        if (message.length > 1000) return new Response("Message too long", { status: 400 });

        // Load firm settings using the user's JWT (RLS-scoped)
        const { data: profile } = await sb.from("user_profiles").select("firm_id").eq("id", userData.user.id).maybeSingle();
        const firmId = (profile as { firm_id?: string } | null)?.firm_id;
        if (!firmId) return new Response("No firm", { status: 400 });

        const { data: settings, error: sErr } = await sb
          .from("firm_settings")
          .select("sms_enabled, sms_provider, sms_api_key, sms_sender_id, sms_account_sid, sms_from_number, sms_custom_url")
          .eq("firm_id", firmId)
          .maybeSingle();
        if (sErr) return new Response(sErr.message, { status: 500 });
        const s = settings as {
          sms_enabled: boolean; sms_provider: string | null;
          sms_api_key: string | null; sms_sender_id: string | null;
          sms_account_sid: string | null; sms_from_number: string | null;
          sms_custom_url: string | null;
        } | null;
        if (!s?.sms_enabled) return new Response(JSON.stringify({ error: "SMS disabled" }), { status: 400, headers: { "Content-Type": "application/json" } });

        const dest = normalizePhone(to);
        try {
          let providerResp = "";
          if (s.sms_provider === "twilio") {
            if (!s.sms_account_sid || !s.sms_api_key || !s.sms_from_number) {
              return new Response(JSON.stringify({ error: "Twilio not configured" }), { status: 400, headers: { "Content-Type": "application/json" } });
            }
            providerResp = await sendViaTwilio(s.sms_account_sid, s.sms_api_key, s.sms_from_number, dest, message);
          } else if (s.sms_provider === "custom") {
            if (!s.sms_custom_url) {
              return new Response(JSON.stringify({ error: "Custom URL not set" }), { status: 400, headers: { "Content-Type": "application/json" } });
            }
            providerResp = await sendViaCustom(s.sms_custom_url, s.sms_api_key, dest, message);
          } else {
            // Default: ssl_wireless
            if (!s.sms_api_key || !s.sms_sender_id) {
              return new Response(JSON.stringify({ error: "SSL Wireless not configured" }), { status: 400, headers: { "Content-Type": "application/json" } });
            }
            providerResp = await sendViaSslWireless(s.sms_api_key, s.sms_sender_id, dest, message);
          }
          return new Response(JSON.stringify({ ok: true, to: dest, provider: s.sms_provider, response: providerResp }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          return new Response(JSON.stringify({ error: msg }), { status: 502, headers: { "Content-Type": "application/json" } });
        }
      },
    },
  },
});