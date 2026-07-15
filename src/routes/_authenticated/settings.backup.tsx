import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronLeft, Download, Upload, ShieldCheck, AlertTriangle, Clock, CalendarClock, FileArchive, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/cd/Button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/settings/backup")({
  head: () => ({ meta: [{ title: "Backup & Restore — CaseDiary" }] }),
  component: BackupPage,
});

type ScheduledBackup = {
  id: string;
  storage_path: string;
  size_bytes: number;
  row_count: number;
  status: string;
  trigger: string;
  error: string | null;
  created_at: string;
};

function formatBytes(n: number): string {
  if (!n) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(n) / Math.log(1024));
  return `${(n / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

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
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [scheduled, setScheduled] = useState<ScheduledBackup[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [lastBackup, setLastBackup] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("casediary:last-backup");
  });
  const [autoWeekly, setAutoWeekly] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("casediary:backup-auto") === "1";
  });

  const loadScheduled = async () => {
    if (!user?.firm_id) return;
    setLoadingList(true);
    const { data } = await supabase
      .from("firm_backups")
      .select("id, storage_path, size_bytes, row_count, status, trigger, error, created_at")
      .eq("firm_id", user.firm_id)
      .order("created_at", { ascending: false })
      .limit(20);
    setScheduled((data as ScheduledBackup[]) ?? []);
    setLoadingList(false);
  };

  useEffect(() => { void loadScheduled(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.firm_id]);

  const downloadScheduled = async (b: ScheduledBackup) => {
    if (!b.storage_path) return;
    setDownloadingId(b.id);
    try {
      const { data, error } = await supabase.storage
        .from("firm-backups")
        .createSignedUrl(b.storage_path, 60);
      if (error || !data?.signedUrl) throw error ?? new Error("no url");
      window.open(data.signedUrl, "_blank", "noopener");
    } catch (e: any) {
      toast.error(e?.message ?? t("settings.backup.downloadFailed"));
    } finally {
      setDownloadingId(null);
    }
  };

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
    setBusy(true);
    const tid = toast.loading(t("common.backup.restoring"));
    try {
      const text = await restoreFile.text();
      const parsed = JSON.parse(text);
      if (parsed.version !== 1 || !parsed.tables) throw new Error(t("common.backup.invalidFormat", { defaultValue: "Invalid backup file format" }));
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
            <h2 className="font-semibold">{t("settings.backup.downloadTitle")}</h2>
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
        <Button onClick={() => setConfirmRestore(true)} loading={busy} disabled={!restoreFile} variant="primary" className="w-full sm:w-auto">
          <Upload className="h-4 w-4 mr-2" /> Restore
        </Button>
      </section>

      <section className="rounded-2xl bg-amber-50 border border-amber-200 p-4 mb-4 flex gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-900">
          <p className="font-semibold mb-1">{t("settings.backup.reminderTitle")}</p>
          <p className="mb-3">{t("settings.backup.reminderBody")}</p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={autoWeekly}
              onChange={(e) => toggleAuto(e.target.checked)}
              className="w-4 h-4 accent-amber-600"
            />
            <span>{t("settings.backup.remindWeekly")}</span>
          </label>
        </div>
      </section>

      <section className="rounded-2xl bg-card border border-border p-5 mb-4">
        <div className="flex items-start gap-3 mb-4">
          <span className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <CalendarClock className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{t("settings.backup.scheduledTitle")}</h2>
              <button
                onClick={() => void loadScheduled()}
                className="p-1.5 rounded-lg hover:bg-muted"
                title={t("settings.backup.refresh")}
                aria-label={t("settings.backup.refresh")}
              >
                <RefreshCw className={`h-4 w-4 ${loadingList ? "animate-spin" : ""}`} />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {t("settings.backup.scheduledBody")}
            </p>
          </div>
        </div>

        {scheduled.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            {loadingList ? t("settings.backup.loading") : t("settings.backup.scheduledEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-border -mx-2">
            {scheduled.map((b) => (
              <li key={b.id} className="px-2 py-3 flex items-center gap-3">
                <FileArchive className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {new Date(b.created_at).toLocaleString()}
                    {b.status !== "success" && <span className="ml-2 text-xs text-red-600">({b.status})</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {b.trigger} · {b.row_count} {t("settings.backup.rows")} · {formatBytes(b.size_bytes)}
                    {b.error && ` · ${b.error}`}
                  </p>
                </div>
                {b.status === "success" && (
                  <Button
                    variant="ghost"
                    onClick={() => void downloadScheduled(b)}
                    loading={downloadingId === b.id}
                    className="text-xs"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex gap-3">
        <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
        <p className="text-sm text-emerald-900">{t("settings.backup.storedNotice")}</p>
      </section>
      <AlertDialog open={confirmRestore} onOpenChange={setConfirmRestore}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.backup.restoreConfirmTitle", { defaultValue: "Restore backup?" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("common.backup.restoreConfirm", { defaultValue: "Restore will INSERT all rows from this backup. Existing records with conflicting IDs will be skipped. Continue?" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel", { defaultValue: "Cancel" })}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmRestore(false); void handleRestore(); }}>
              {t("settings.backup.restore", { defaultValue: "Restore" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}