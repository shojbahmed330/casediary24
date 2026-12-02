import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase-config";

// Firm-scoped tables snapshotted per backup. Kept in sync with settings.backup.tsx.
const TABLES = [
  "firm_profiles", "user_profiles", "clients", "cases", "court_dates",
  "tasks", "client_documents", "invoices", "invoice_items",
  "case_expenses", "payments", "activity_log", "notifications",
  "voice_notes", "ai_conversations", "firm_settings", "subscriptions",
] as const;

type SB = ReturnType<typeof createClient<any, any, any>>;

async function selectFirmRows(
  sb: SB,
  table: string,
  firmId: string,
): Promise<{ data: any[] | null; error: any }> {
  if (table === "firm_profiles") return sb.from(table).select("*").eq("id", firmId);
  if (table === "user_profiles") return sb.from(table).select("*").eq("firm_id", firmId);
  if (table === "invoice_items") {
    const { data: invoices } = await sb.from("invoices").select("id").eq("firm_id", firmId);
    const ids = (invoices ?? []).map((r: { id: string }) => r.id);
    if (!ids.length) return { data: [], error: null };
    return sb.from(table).select("*").in("invoice_id", ids);
  }
  return sb.from(table).select("*").eq("firm_id", firmId);
}

async function snapshotFirm(sb: SB, firmId: string) {
  const tables: Record<string, unknown[]> = {};
  let rowCount = 0;
  for (const t of TABLES) {
    const { data, error } = await selectFirmRows(sb, t, firmId);
    if (error) { tables[t] = []; continue; }
    tables[t] = data ?? [];
    rowCount += (data ?? []).length;
  }
  return { tables, rowCount };
}

async function backupOneFirm(sb: SB, firmId: string, trigger: "cron" | "manual") {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const path = `${firmId}/casediary-backup-${stamp}.json`;
  const { tables, rowCount } = await snapshotFirm(sb, firmId);
  const payload = {
    version: 1,
    created_at: new Date().toISOString(),
    firm_id: firmId,
    trigger,
    tables,
  };
  const body = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(body);
  const { error: upErr } = await sb.storage
    .from("firm-backups")
    .upload(path, bytes, { contentType: "application/json", upsert: false });
  if (upErr) throw new Error(`upload: ${upErr.message}`);
  const { error: insErr } = await sb.from("firm_backups").insert({
    firm_id: firmId,
    storage_path: path,
    size_bytes: bytes.byteLength,
    row_count: rowCount,
    status: "success",
    trigger,
  });
  if (insErr) throw new Error(`log: ${insErr.message}`);
  return { path, bytes: bytes.byteLength, rowCount };
}

async function pruneOldStorage(sb: SB) {
  // Delete storage objects for firm_backups rows removed by prune_firm_backups().
  // Strategy: for each firm, list objects and keep only the 8 most recent.
  const { data: firms } = await sb.from("firm_profiles").select("id");
  for (const f of firms ?? []) {
    const firmId = (f as { id: string }).id;
    const { data: objs } = await sb.storage.from("firm-backups").list(firmId, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
    if (!objs || objs.length <= 8) continue;
    const toDelete = objs.slice(8).map((o) => `${firmId}/${o.name}`);
    if (toDelete.length) await sb.storage.from("firm-backups").remove(toDelete);
  }
}

export const Route = createFileRoute("/api/public/run-backup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.BACKUP_CRON_SECRET;
        const serviceKey = process.env.CASEDIARY_SUPABASE_SERVICE_ROLE_KEY;
        if (!secret || !serviceKey) {
          return new Response("Backup not configured", { status: 500 });
        }
        if (request.headers.get("x-cron-secret") !== secret) {
          return new Response("Unauthorized", { status: 401 });
        }

        let body: { trigger?: "cron" | "manual"; firm_id?: string } = {};
        try { body = (await request.json()) as typeof body; } catch { /* empty */ }
        const trigger = body.trigger ?? "cron";

        const sb = createClient(SUPABASE_URL, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });

        // Determine firms to back up
        let firmIds: string[];
        if (body.firm_id) {
          firmIds = [body.firm_id];
        } else {
          const { data, error } = await sb.from("firm_profiles").select("id");
          if (error) return new Response(`list firms: ${error.message}`, { status: 500 });
          firmIds = (data ?? []).map((r) => (r as { id: string }).id);
        }

        const results: Array<{ firm_id: string; ok: boolean; error?: string; path?: string; bytes?: number; rows?: number }> = [];
        for (const firmId of firmIds) {
          try {
            const r = await backupOneFirm(sb, firmId, trigger);
            results.push({ firm_id: firmId, ok: true, path: r.path, bytes: r.bytes, rows: r.rowCount });
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            await sb.from("firm_backups").insert({
              firm_id: firmId, storage_path: "", status: "failed", error: msg, trigger,
            });
            results.push({ firm_id: firmId, ok: false, error: msg });
          }
        }

        // Prune old backup rows + storage objects
        try {
          await sb.rpc("prune_firm_backups");
          await pruneOldStorage(sb);
        } catch { /* non-fatal */ }

        return Response.json({ ok: true, count: results.length, results });
      },
    },
  },
});
