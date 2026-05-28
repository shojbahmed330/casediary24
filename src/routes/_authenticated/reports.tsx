import { useMemo, useState, lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { DateRangeSelector } from "@/components/reports/DateRangeSelector";
import { ExportSheet } from "@/components/reports/ExportSheet";
import { computePreviousRange, computeRange, type RangePreset } from "@/utils/chartHelpers";

const OverviewTab = lazy(() => import("@/components/reports/OverviewTab").then((m) => ({ default: m.OverviewTab })));
const FinancialTab = lazy(() => import("@/components/reports/FinancialTab").then((m) => ({ default: m.FinancialTab })));
const CasesTab = lazy(() => import("@/components/reports/CasesTab").then((m) => ({ default: m.CasesTab })));
const HearingsTab = lazy(() => import("@/components/reports/HearingsTab").then((m) => ({ default: m.HearingsTab })));
const TeamTab = lazy(() => import("@/components/reports/TeamTab").then((m) => ({ default: m.TeamTab })));
const ClientsTab = lazy(() => import("@/components/reports/ClientsTab").then((m) => ({ default: m.ClientsTab })));

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: i18n.t("pages.reports.metaTitle") }] }),
  component: Page,
});

type TabKey = "overview" | "financial" | "cases" | "hearings" | "team" | "clients";

const TABS: { key: TabKey; tk: string }[] = [
  { key: "overview", tk: "reports.tabs.overview" },
  { key: "financial", tk: "reports.tabs.financial" },
  { key: "cases", tk: "reports.tabs.cases" },
  { key: "hearings", tk: "reports.tabs.hearings" },
  { key: "team", tk: "reports.tabs.team" },
  { key: "clients", tk: "reports.tabs.clients" },
];

function Page() {
  const { t } = useTranslation();
  const [preset, setPreset] = useState<RangePreset>("last6Months");
  const [tab, setTab] = useState<TabKey>("overview");
  const [exportOpen, setExportOpen] = useState(false);

  const range = useMemo(() => computeRange(preset), [preset]);
  const prevRange = useMemo(() => computePreviousRange(range.start, range.end), [range]);

  return (
    <div className="pb-16 print:pb-0">
      <PageHeader
        title={t("reports.title")}
        subtitle={t("reports.subtitle")}
        action={
          <button
            onClick={() => setExportOpen(true)}
            className="h-11 px-4 rounded-full bg-primary text-primary-foreground text-sm font-medium inline-flex items-center gap-1.5 shadow-sm print:hidden"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">{t("reports.export.title")}</span>
          </button>
        }
      />

      <div className="mb-3 print:hidden">
        <DateRangeSelector value={preset} onChange={setPreset} />
      </div>

      <div className="flex gap-1 overflow-x-auto -mx-1 px-1 pb-2 mb-4 border-b border-border print:hidden">
        {TABS.map((tb) => {
          const active = tab === tb.key;
          return (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={`shrink-0 min-h-[44px] px-4 text-sm font-medium border-b-2 transition ${
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-text-secondary hover:text-foreground"
              }`}
            >
              {t(tb.tk)}
            </button>
          );
        })}
      </div>

      <Suspense fallback={<div className="flex justify-center py-12"><LoadingSpinner /></div>}>
        {tab === "overview" && <OverviewTab range={range} prevRange={prevRange} />}
        {tab === "financial" && <FinancialTab range={range} prevRange={prevRange} />}
        {tab === "cases" && <CasesTab range={range} prevRange={prevRange} />}
        {tab === "hearings" && <HearingsTab range={range} />}
        {tab === "team" && <TeamTab range={range} />}
        {tab === "clients" && <ClientsTab range={range} />}
      </Suspense>

      <ExportSheet open={exportOpen} onClose={() => setExportOpen(false)} />
    </div>
  );
}
