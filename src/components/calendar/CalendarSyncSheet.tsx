import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { X, Download, Copy, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { buildICS, downloadICS } from "@/utils/icsExport";
import { showSuccessToast, showErrorToast } from "@/utils/showToast";

interface Props { open: boolean; onClose: () => void }

export function CalendarSyncSheet({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Public stable feed URL — published TSS route returns ICS for the firm token.
  const feedUrl = user?.firm_id
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/api/public/calendar/${user.firm_id}.ics`
    : "";

  useEffect(() => { if (!open) setCopied(false); }, [open]);

  const handleDownload = async () => {
    if (!user?.firm_id) return;
    setBusy(true);
    try {
      const { data, error } = await supabase
        .from("court_dates")
        .select("id, date_time, court_name, status, recurrence_rule, cases(title, case_number)")
        .eq("firm_id", user.firm_id)
        .neq("status", "cancelled")
        .order("date_time", { ascending: true })
        .limit(500);
      if (error) throw error;
      const events = (data ?? []).map((row: any) => ({
        uid: row.id,
        title: `${row.cases?.case_number ? row.cases.case_number + " — " : ""}${row.cases?.title ?? t("calendar.hearingTitle", "Hearing")}`,
        location: row.court_name ?? "",
        startISO: row.date_time,
        durationMins: 60,
        rrule: row.recurrence_rule || undefined,
      }));
      downloadICS(`casediary-hearings-${new Date().toISOString().slice(0, 10)}.ics`, buildICS("CaseDiary Hearings", events));
      showSuccessToast(t("common.feedback.saved"));
      onClose();
    } catch (e) {
      showErrorToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      showSuccessToast(t("settings.payment.copied"));
    } catch { /* noop */ }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-card w-full md:max-w-md rounded-t-2xl md:rounded-2xl p-5 shadow-xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{t("calendar.sync.title", "Sync to Google Calendar")}</h3>
          <button onClick={onClose} className="p-2"><X className="w-5 h-5" /></button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-border p-3">
            <p className="font-medium mb-2">{t("calendar.sync.subscribe", "Subscribe (live updates)")}</p>
            <p className="text-xs text-text-secondary mb-2">{t("calendar.sync.subscribeHint", "Add this URL in Google Calendar → Other calendars → From URL.")}</p>
            <div className="flex gap-2">
              <input readOnly value={feedUrl} className="flex-1 cd-input text-xs" />
              <button onClick={handleCopy} className="h-10 px-3 rounded-lg bg-primary text-primary-foreground inline-flex items-center gap-1">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-border p-3">
            <p className="font-medium mb-2">{t("calendar.sync.oneOff", "One-time download (.ics)")}</p>
            <p className="text-xs text-text-secondary mb-2">{t("calendar.sync.oneOffHint", "Import into Google / Apple / Outlook Calendar.")}</p>
            <button
              onClick={handleDownload}
              disabled={busy}
              className="w-full h-11 rounded-lg bg-primary text-primary-foreground inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {busy ? t("settings.exportX.generating") : t("calendar.sync.download", "Download .ics")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}