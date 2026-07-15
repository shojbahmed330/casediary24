import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { buildPushPayload, type PushSubscription, type VapidKeys, type PushMessage } from "@block65/webcrypto-web-push";

const SUPABASE_URL = "https://jkvsclmllkxpzpcvmhyt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImprdnNjbG1sbGt4cHpwY3ZtaHl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3ODM4ODUsImV4cCI6MjA5NTM1OTg4NX0.TJ759h92-X1zarBdpvwpMEhPLz2nE7M8TXiE0cevpBE";

type Body = {
  recipientId: string;
  title: string;
  body?: string;
  url?: string;
  tag?: string;
  icon?: string;
};

export const Route = createFileRoute("/api/send-push")({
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
        if (userErr || !userData?.user) {
          return new Response("Unauthorized", { status: 401 });
        }

        const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
        const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
        const VAPID_SUBJECT = process.env.VAPID_SUBJECT ?? "mailto:support@casediary.app";
        if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
          return new Response("Push not configured", { status: 500 });
        }

        let body: Body;
        try {
          body = (await request.json()) as Body;
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }
        const { recipientId, title, body: msgBody = "", url = "/dashboard", tag, icon } = body;
        if (!recipientId || !title) {
          return new Response("Missing recipientId or title", { status: 400 });
        }

        // Authorization: caller must share a firm with the recipient (RLS-enforced query below).
        // Fetch caller firm.
        const { data: callerRow } = await sb
          .from("user_profiles")
          .select("firm_id")
          .eq("id", userData.user.id)
          .maybeSingle();
        const callerFirmId = (callerRow as { firm_id?: string } | null)?.firm_id;
        if (!callerFirmId) {
          return new Response("Forbidden", { status: 403 });
        }

        // Fetch recipient subscriptions scoped to the caller's firm.
        const { data: subs, error: subsErr } = await sb
          .from("push_subscriptions")
          .select("endpoint, p256dh, auth")
          .eq("user_id", recipientId)
          .eq("firm_id", callerFirmId);
        if (subsErr) {
          return new Response(subsErr.message, { status: 500 });
        }

        const vapid: VapidKeys = {
          subject: VAPID_SUBJECT,
          publicKey: VAPID_PUBLIC_KEY,
          privateKey: VAPID_PRIVATE_KEY,
        };

        const message: PushMessage = {
          data: JSON.stringify({
            notification: {
              title,
              body: msgBody,
              icon: icon ?? "/icons/icon-192.png",
              tag: tag ?? "casediary",
            },
            data: { url },
          }),
          options: { ttl: 60 * 60 * 24 },
        };

        const results = await Promise.allSettled(
          (subs ?? [])
            .filter((s) => s.endpoint && !s.endpoint.startsWith("local-") && s.p256dh && s.auth)
            .map(async (s) => {
              const sub: PushSubscription = {
                endpoint: s.endpoint!,
                expirationTime: null,
                keys: { p256dh: s.p256dh!, auth: s.auth! },
              };
              const payload = await buildPushPayload(message, sub, vapid);
              const res = await fetch(sub.endpoint, payload as unknown as RequestInit);
              if (res.status === 404 || res.status === 410) {
                // Endpoint gone — clean up.
                await sb.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
              }
              return { endpoint: sub.endpoint, status: res.status };
            }),
        );

        const sent = results.filter((r) => r.status === "fulfilled").length;
        return new Response(
          JSON.stringify({ sent, total: results.length }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      },
    },
  },
});