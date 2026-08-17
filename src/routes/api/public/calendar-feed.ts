import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { buildICS } from "@/utils/icsExport";

const SUPABASE_URL = "https://jkvsclmllkxpzpcvmhyt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImprdnNjbG1sbGt4cHpwY3ZtaHl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3ODM4ODUsImV4cCI6MjA5NTM1OTg4NX0.TJ759h92-X1zarBdpvwpMEhPLz2nE7M8TXiE0cevpBE";

type FeedRow = {
  id: string;
  hearing_date: string;
  hearing_time: string | null;
  court_name: string | null;
  case_title: string | null;
  case_number: string | null;
  status: string;
  firm_name: string | null;
};

/**
 * Public, token-protected iCalendar feed.
 * Subscribe URL: /api/public/calendar-feed?token=<firm calendar_feed_token>
 * Works with Google Calendar "From URL", Outlook and Apple Calendar.
 */
export const Route = createFileRoute("/api/public/calendar-feed")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const token = new URL(request.url).searchParams.get("token");
        if (!token || !/^[0-9a-f-]{36}$/i.test(token)) {
          return new Response("Invalid token", { status: 400 });
        }
        const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await sb.rpc("calendar_feed", { p_token: token });
        if (error) return new Response("Feed unavailable", { status: 500 });
        const rows = (data ?? []) as FeedRow[];
        if (rows.length === 0) {
          // Unknown token or no hearings — return an empty valid calendar.
          return icsResponse(buildICS("CaseDiary Hearings", []));
        }
        const events = rows.map((r) => {
          const time = (r.hearing_time ?? "10:00").slice(0, 5);
          return {
            uid: r.id,
            title: `${r.case_number ? r.case_number + " — " : ""}${r.case_title ?? "Hearing"}`,
            description: r.status,
            location: r.court_name ?? "",
            startISO: new Date(`${r.hearing_date}T${time}:00+06:00`).toISOString(),
            durationMins: 60,
          };
        });
        const name = `${rows[0]?.firm_name ?? "CaseDiary"} — Hearings`;
        return icsResponse(buildICS(name, events));
      },
    },
  },
});

function icsResponse(body: string) {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "cache-control": "public, max-age=900",
      "content-disposition": 'inline; filename="casediary.ics"',
    },
  });
}
