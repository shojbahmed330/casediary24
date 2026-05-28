import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { buildICS } from "@/utils/icsExport";

export const Route = createFileRoute("/api/public/calendar/$firmId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        // Accept "<uuid>.ics" or raw uuid
        const firmId = params.firmId.replace(/\.ics$/i, "");
        if (!/^[0-9a-f-]{36}$/i.test(firmId)) return new Response("not found", { status: 404 });

        const { data, error } = await supabaseAdmin
          .from("court_dates")
          .select("id, date_time, court_name, status, recurrence_rule, cases(title, case_number)")
          .eq("firm_id", firmId)
          .neq("status", "cancelled")
          .gte("date_time", new Date(Date.now() - 30 * 86400_000).toISOString())
          .order("date_time", { ascending: true })
          .limit(500);

        if (error) return new Response("server error", { status: 500 });

        const events = (data ?? []).map((row: any) => ({
          uid: row.id,
          title: `${row.cases?.case_number ? row.cases.case_number + " — " : ""}${row.cases?.title ?? "Hearing"}`,
          location: row.court_name ?? "",
          startISO: row.date_time,
          durationMins: 60,
          rrule: row.recurrence_rule || undefined,
        }));

        const ics = buildICS("CaseDiary Hearings", events);
        return new Response(ics, {
          status: 200,
          headers: {
            "Content-Type": "text/calendar; charset=utf-8",
            "Cache-Control": "public, max-age=300",
          },
        });
      },
    },
  },
});