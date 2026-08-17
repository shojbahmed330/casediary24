import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { usePortalAuth } from "@/portal/PortalAuthContext";
import { usePortalCases, usePortalHearings, usePortalInvoices, useClientMessages } from "@/portal/hooks/usePortal";
import { useState } from "react";
import { PortalUploadSheet } from "@/portal/components/PortalUploadSheet";
import { Upload } from "lucide-react";
import { formatLocaleCurrency } from "@/utils/formatLocale";

export const Route = createFileRoute("/portal/_app/dashboard")({
  component: PortalDashboard,
});

function PortalDashboard() {
  const { t, i18n } = useTranslation();
  const { client } = usePortalAuth();
  const cases = usePortalCases();
  const hearings = usePortalHearings();
  const invoices = usePortalInvoices();
  const messages = useClientMessages();
  const [uploadOpen, setUploadOpen] = useState(false);

  const next = hearings.data?.upcoming?.[0] as any;
  const dateLabel = next
    ? new Date(next.date_time).toLocaleDateString(i18n.language === "bn" ? "bn-BD" : i18n.language, {
        year: "numeric", month: "long", day: "numeric", weekday: "long",
      })
    : null;

  let daysPill: { text: string; cls: string } | null = null;
  if (next) {
    const days = Math.ceil((new Date(next.date_time).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (days <= 0) daysPill = { text: t("portal.dashboard.today"), cls: "bg-red-500 text-white animate-pulse" };
    else if (days === 1) daysPill = { text: t("common.time.tomorrow"), cls: "bg-amber-500 text-white" };
    else daysPill = { text: t("portal.dashboard.daysLeft", { n: days }), cls: "bg-[#1B3A6B] text-white" };
  }

  const outstanding = invoices.data?.totalOutstanding ?? 0;
  const unreadMsgs = (messages.data ?? []).slice(-2);

  return (
    <PortalLayout title={t("portal.nav.home")}>
      <div className="space-y-4 p-4">
        <div className="px-1">
          <h2 className="text-[20px] font-bold text-[#1B3A6B] leading-tight">
            {t("portal.dashboard.greeting", { name: client?.clientName })}
          </h2>
          <p className="mt-1 text-[13px] text-slate-500">{client?.firmName}</p>
        </div>

        {next ? (
          <div className="rounded-2xl border-2 border-[#C9A84C] bg-white p-4 shadow-sm">
            <div className="text-sm text-slate-500">⚖️ {t("portal.dashboard.nextHearing")}</div>
            <div className="mt-1 text-2xl font-bold text-[#1B3A6B]">{dateLabel}</div>
            <div className="mt-1 text-sm text-slate-600">{next.court_name}</div>
            {daysPill && (
              <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${daysPill.cls}`}>
                {daysPill.text}
              </span>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-600">
            {t("portal.dashboard.noHearing")}
          </div>
        )}

        {outstanding > 0 && (
          <Link to="/portal/invoices" className="block rounded-2xl border border-red-300 bg-red-50 p-4">
            <div className="text-sm text-red-700">💰 {t("portal.dashboard.pendingPayment")}</div>
            <div className="mt-1 text-2xl font-bold text-red-600">{formatLocaleCurrency(outstanding)}</div>
            <div className="mt-1 text-xs text-slate-600">{t("portal.dashboard.paymentReminder")}</div>
          </Link>
        )}

        <button
          onClick={() => setUploadOpen(true)}
          className="flex w-full items-center gap-4 rounded-2xl border border-[#C9A84C]/50 bg-white p-4 text-left active:scale-[0.99] transition-transform"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C9A84C]/15 text-[#C9A84C]">
            <Upload className="h-6 w-6" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-[#1B3A6B] leading-tight">
              {t("portal.dashboard.uploadDoc")}
            </div>
            <div className="mt-0.5 text-[12px] text-slate-500 leading-snug">
              {t("portal.dashboard.uploadHint")}
            </div>
          </div>
        </button>

        {(cases.data?.length ?? 0) > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t("portal.dashboard.yourCases")}</h3>
              <Link to="/portal/cases" className="text-xs text-[#1B3A6B] underline">{t("portal.dashboard.viewAllCases")}</Link>
            </div>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
              {cases.data!.map((c: any) => (
                <Link key={c.id} to="/portal/cases/$id" params={{ id: c.id }} className="min-w-[200px] rounded-xl border-2 border-slate-100 bg-white p-3 shadow-sm active:scale-95 transition-all">
                  <div className="line-clamp-2 text-[13px] font-bold text-[#1B3A6B] h-10">{c.title}</div>
                  <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">{c.status}</div>

                </Link>
              ))}
            </div>
          </div>
        )}

        {unreadMsgs.length > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t("portal.dashboard.recentMessages")}</h3>
              <Link to="/portal/messages" className="text-xs text-[#1B3A6B] underline">{t("portal.dashboard.viewAllMessages")}</Link>
            </div>
            <div className="space-y-2">
              {unreadMsgs.map((m: any) => (
                <div key={m.id} className="rounded-xl bg-white p-3 text-sm">
                  <div className="line-clamp-2">{m.message}</div>
                  <div className="mt-1 text-xs text-slate-500">{new Date(m.created_at).toLocaleString(i18n.language)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {uploadOpen && <PortalUploadSheet onClose={() => setUploadOpen(false)} />}
    </PortalLayout>
  );
}