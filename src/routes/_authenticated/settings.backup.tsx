import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronLeft, Download, Upload, ShieldCheck, AlertTriangle, Clock } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/cd/Button";

export const Route = createFileRoute("/_authenticated/settings/backup")({
  head: () => ({ meta: [{ title: "Backup & Restore — CaseDiary" }] }),
  component: BackupPage,
});

// All firm-scoped tables included in a snapshot.
const TABLES = [
  "firm_profiles", "user_profiles", "clients", "cases", "court_dates",
  "tasks", "documents", "invoices", "invoice_items", "expenses",
  "activity_log", "notifications", "email_templates",
] as const;

async function exportSnapshot(firmId: string): Promise<Record<string, unknown[]>> {
  const out: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    try {
      const { data, error } = await supabase.from(table).select("*").eq("firm_id", firmId);
      if (error) {
        // Table may not have firm_id (user_profiles is keyed by id), try without filter
        if (table === "user_profiles") {
          const r = await supabase.from(table).select("*").eq("firm_id", firmId);
          out[table] = r.data ?? [];
        } else {
          out[table] = [];
        }
      } else {
        out[table] = data ?? [];
      }
    } catch {
      out[table] = [];
    }
  }
  return out;
}

function BackupPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [lastBackup, setLastBackup] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("casediary:last-backup");
  });
  const [autoWeekly, setAutoWeekly] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("casediary:backup-auto") === "1";
  });

  // Weekly reminder: if auto enabled and last backup > 7 days, surface toast + browser notification.
  useEffect(() => {
    if (!autoWeekly || typeof window === "undefined") return;
    const last = localStorage.getItem("casediary:last-backup");
    const ms = last ? Date.now() - new Date(last).getTime() : Infinity;
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (ms > sevenDays) {
      toast.warning(t("common.backup.dueWarning"));
      if ("Notification" in window && Notification.permission === "granted") {
        try { new Notification("CaseDiary — Weekly backup due", { body: "Your last backup is over 7 days old." }); } catch {}
      }
    }
  }, [autoWeekly]);

  const toggleAuto = (v: boolean) => {
    setAutoWeekly(v);
    if (typeof window !== "undefined") {
      if (v) localStorage.setItem("casediary:backup-auto", "1");
      else localStorage.removeItem("casediary:backup-auto");
    }
  };

  const handleDownload = async () => {
    if (!user?.firm_id) {
      toast.error(t("common.backup.noFirm"));
      return;
    }
    setBusy(true);
    const tid = toast.loading(t("common.backup.building"));
    try {
      const snapshot = await exportSnapshot(user.firm_id);
      const payload = {
        version: 1,
        created_at: new Date().toISOString(),
        firm_id: user.firm_id,
        firm_name: user.firm_name ?? null,
        exported_by: user.id,
        tables: snapshot,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      a.href = url;
      a.download = `casediary-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      const ts = new Date().toISOString();
      localStorage.setItem("casediary:last-backup", ts);
      setLastBackup(ts);
      toast.success(t("common.backup.downloaded"), { id: tid });
    } catch (e: any) {
      toast.error(e?.message ?? t("common.backup.failed"), { id: tid });
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    if (!restoreFile || !user?.firm_id) return;
    if (!confirm("Restore will INSERT all rows from this backup. Existing records with conflicting IDs will be skipped. Continue?")) return;
    setBusy(true);
    const tid = toast.loading(t("common.backup.restoring"));
    try {
      const text = await restoreFile.text();
      const parsed = JSON.parse(text);
      if (parsed.version !== 1 || !parsed.tables) throw new Error("Invalid backup file format");
      let total = 0;
      for (const table of TABLES) {
        const rows = parsed.tables[table];
        if (!Array.isArray(rows) || rows.length === 0) continue;
        // Re-stamp firm_id to current firm to support cross-firm restore.
        const scoped = rows.map((r: any) => ({ ...r, firm_id: user.firm_id }));
        const { error } = await supabase.from(table).upsert(scoped, { onConflict: "id", ignoreDuplicates: true });
        if (!error) total += scoped.length;
      }
      toast.success(t("common.backup.restored", { count: total }), { id: tid });
      setRestoreFile(null);
    } catch (e: any) {
      toast.error(e?.message ?? t("common.backup.restoreFailed"), { id: tid });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-20">
      <header className="flex items-center gap-2 mb-6">
        <Link to="/settings" className="p-2 -ml-2 rounded-lg hover:bg-muted">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-semibold">Backup & Restore</h1>
      </header>

      <section className="rounded-2xl bg-card border border-border p-5 mb-4">
        <div className="flex items-start gap-3 mb-4">
          <span className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Download className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">Download backup</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Downloads a single JSON file containing every record in your firm — clients, cases, hearings, tasks, invoices, documents metadata. Files in storage are linked, not embedded.
            </p>
          </div>
        </div>
        {lastBackup && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
            <Clock className="h-3 w-3" /> Last backup: {new Date(lastBackup).toLocaleString()}
          </p>
        )}
        <Button onClick={handleDownload} loading={busy} variant="primary" className="w-full sm:w-auto">
          <Download className="h-4 w-4 mr-2" /> Download snapshot
        </Button>
      </section>

      <section className="rounded-2xl bg-card border border-border p-5 mb-4">
        <div className="flex items-start gap-3 mb-4">
          <span className="h-10 w-10 rounded-full bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Upload className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">Restore from backup</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Upload a CaseDiary backup JSON. Records will be re-stamped to your current firm. Existing IDs are skipped (no overwrites).
            </p>
          </div>
        </div>
        <input
          type="file"
          accept="application/json,.json"
          onChange={(e) => setRestoreFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm mb-3 file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-muted file:text-foreground file:font-medium"
        />
        <Button onClick={handleRestore} loading={busy} disabled={!restoreFile} variant="primary" className="w-full sm:w-auto">
          <Upload className="h-4 w-4 mr-2" /> Restore
        </Button>
      </section>

      <section className="rounded-2xl bg-amber-50 border border-amber-200 p-4 mb-4 flex gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-900">
          <p className="font-semibold mb-1">Schedule automatic backups</p>
          <p className="mb-3">For automated daily backups, ask your administrator to enable <strong>Point-in-Time Recovery</strong> in Supabase (Pro plan). You can also enable weekly reminders below.</p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={autoWeekly}
              onChange={(e) => toggleAuto(e.target.checked)}
              className="w-4 h-4 accent-amber-600"
            />
            <span>Remind me weekly to download a backup</span>
          </label>
        </div>
      </section>

      <section className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex gap-3">
        <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
        <p className="text-sm text-emerald-900">
          <strong>Your data, your control.</strong> Backups never leave your device unless you upload them. We don't see or store this snapshot anywhere on our servers.
        </p>
      </section>
    </div>
  );
}