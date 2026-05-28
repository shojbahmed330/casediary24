import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download, FileJson, FileSpreadsheet } from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import Papa from "papaparse";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { showErrorToast, showSuccessToast } from "@/utils/showToast";

export const Route = createFileRoute("/_authenticated/settings/export")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.dataExport") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [busy, setBusy] = useState<null | "csv" | "json">(null);

  const run = async (format: "csv" | "json") => {
    if (!user?.firm_id) return;
    setBusy(format);
    try {
      const tables = ["cases", "clients", "invoices", "payments", "tasks", "court_dates", "documents", "expenses", "activity_log"];
      const zip = new JSZip();
      const manifest: Record<string, number> = {};
      for (const tbl of tables) {
        const { data, error } = await supabase.from(tbl).select("*").eq("firm_id", user.firm_id);
        if (error) continue;
        const rows = data ?? [];
        manifest[tbl] = rows.length;
        if (format === "csv") zip.file(`${tbl}.csv`, Papa.unparse(rows));
        else zip.file(`${tbl}.json`, JSON.stringify(rows, null, 2));
      }
      zip.file("manifest.json", JSON.stringify({
        exportedAt: new Date().toISOString(),
        firmId: user.firm_id,
        format,
        counts: manifest,
      }, null, 2));
      const blob = await zip.generateAsync({ type: "blob" });
      saveAs(blob, `casediary-export-${format}-${new Date().toISOString().slice(0,10)}.zip`);
      showSuccessToast(t("common.feedback.saved"));
    } catch (e) {
      showErrorToast((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <SettingsPageShell title={t("settings.nav.dataExport")}>
      <SettingsCard title={t("settings.nav.dataExport")} description={t("settings.exportX.description")}>
        <p className="text-xs text-text-secondary mb-3">{t("settings.exportX.includes")}</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <button onClick={() => run("csv")} disabled={!!busy} className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50">
            <FileSpreadsheet className="w-4 h-4" />
            {busy === "csv" ? t("settings.exportX.generating") : t("settings.exportX.downloadCsv", "Export as CSV (ZIP)")}
          </button>
          <button onClick={() => run("json")} disabled={!!busy} className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border border-border bg-card font-medium disabled:opacity-50">
            <FileJson className="w-4 h-4" />
            {busy === "json" ? t("settings.exportX.generating") : t("settings.exportX.downloadJson", "Export as JSON (ZIP)")}
          </button>
        </div>
        <p className="text-[11px] text-text-secondary mt-3 inline-flex items-center gap-1">
          <Download className="w-3 h-3" /> {t("settings.exportX.gdpr", "GDPR-style data portability — full firm data")}
        </p>
      </SettingsCard>
    </SettingsPageShell>
  );
}