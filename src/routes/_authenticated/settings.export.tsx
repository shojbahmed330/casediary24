import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";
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
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!user?.firm_id) return;
    setBusy(true);
    try {
      const tables = ["cases", "clients", "invoices", "payments", "tasks", "court_dates", "documents"];
      const zip = new JSZip();
      for (const tbl of tables) {
        const { data, error } = await supabase.from(tbl).select("*").eq("firm_id", user.firm_id);
        if (error) continue;
        zip.file(`${tbl}.csv`, Papa.unparse(data ?? []));
      }
      const blob = await zip.generateAsync({ type: "blob" });
      saveAs(blob, `casediary-export-${new Date().toISOString().slice(0,10)}.zip`);
      showSuccessToast(t("common.feedback.saved"));
    } catch (e) {
      showErrorToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsPageShell title={t("settings.nav.dataExport")}>
      <SettingsCard title={t("settings.nav.dataExport")} description={t("settings.exportX.description")}>
        <p className="text-xs text-text-secondary mb-3">{t("settings.exportX.includes")}</p>
        <button onClick={run} disabled={busy} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50">
          <Download className="w-4 h-4" />
          {busy ? t("settings.exportX.generating") : t("settings.exportX.downloadAll")}
        </button>
      </SettingsCard>
    </SettingsPageShell>
  );
}