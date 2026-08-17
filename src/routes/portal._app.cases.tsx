import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { usePortalCases } from "@/portal/hooks/usePortal";

export const Route = createFileRoute("/portal/_app/cases")({
  component: PortalCaseList,
});

function statusKey(s: string) { return `portal.cases.status.${s || "active"}`; }
function statusColor(s: string) {
  switch (s) {
    case "won": return "bg-emerald-500";
    case "lost": return "bg-red-500";
    case "settled": return "bg-blue-500";
    case "hearing": return "bg-amber-500";
    case "judgement_pending": return "bg-purple-500";
    default: return "bg-[#1B3A6B]";
  }
}

function PortalCaseList() {
  const { t, i18n } = useTranslation();
  const { data, isLoading } = usePortalCases();

  return (
    <PortalLayout title={t("portal.cases.title")}>
      <div className="space-y-3 p-4">
        {isLoading && <div className="text-sm text-slate-500">{t("common.loading")}</div>}
        {!isLoading && (data?.length ?? 0) === 0 && (
          <div className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600">{t("portal.cases.empty")}</div>
        )}
        {data?.map((c: any) => {
          const nextHearing = (c.court_dates ?? [])
            .filter((h: any) => new Date(h.date_time).getTime() >= Date.now())
            .sort((a: any, b: any) => +new Date(a.date_time) - +new Date(b.date_time))[0];
          return (
            <Link
              key={c.id}
              to="/portal/cases/$id"
              params={{ id: c.id }}
              className="block overflow-hidden rounded-2xl border-2 border-slate-100 bg-white shadow-sm active:scale-[0.98] transition-all"
            >
              <div className={`h-1.5 ${statusColor(c.status)}`} />
              <div className="p-4">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="text-base font-bold text-[#1B3A6B] leading-snug flex-1">{c.title}</h3>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 shrink-0">
                    {c.case_number?.slice(-6) ?? "NEW"}
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    {t(statusKey(c.status))}
                  </span>
                  {c.case_type && (
                    <span className="inline-flex items-center rounded-full bg-[#1B3A6B]/5 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1B3A6B]">
                      {c.case_type}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-1.5 text-xs font-medium text-slate-500">
                  {c.court_name && <div className="flex items-center gap-2">🏛️ {c.court_name}</div>}
                  {c.case_number && <div className="flex items-center gap-2">📋 {c.case_number}</div>}
                </div>

                {nextHearing && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#C9A84C]/10 p-2.5 text-xs font-bold text-[#7a5e1f]">
                    <div className="h-2 w-2 rounded-full bg-[#C9A84C] animate-pulse" />
                    {t("portal.cases.nextHearing", { date: new Date(nextHearing.date_time).toLocaleDateString(i18n.language) })}
                  </div>
                )}
              </div>
            </Link>
          );
        })}

      </div>
    </PortalLayout>
  );
}