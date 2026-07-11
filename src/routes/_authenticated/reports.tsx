import { useMemo, useState, lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";
import i18n from "@/i18n";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/cd/PageHeader";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { DateRangeSelector } from "@/components/reports/DateRangeSelector";
import { ExportSheet, type CSVDataset } from "@/components/reports/ExportSheet";
import { computePreviousRange, computeRange, type RangePreset } from "@/utils/chartHelpers";
import { useCaseReport, useClientReport, useFinancialReport, useHearingReport, useTeamReport } from "@/hooks/useReports";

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

// Priority order: what a lawyer opens first (overview → cases → hearings → money)
// then people-oriented tabs (clients → team, role-gated).
const ALL_TABS: { key: TabKey; tk: string; roles?: string[] }[] = [
  { key: "overview", tk: "reports.tabs.overview" },
  { key: "cases", tk: "reports.tabs.cases" },
  { key: "hearings", tk: "reports.tabs.hearings" },
  { key: "financial", tk: "reports.tabs.financial", roles: ["owner", "senior_lawyer", "junior_lawyer"] },
  { key: "clients", tk: "reports.tabs.clients" },
  { key: "team", tk: "reports.tabs.team", roles: ["owner", "senior_lawyer"] },
];

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = user?.role ?? "owner";
  const TABS = useMemo(
    () => ALL_TABS.filter((tb) => !tb.roles || tb.roles.includes(role)),
    [role],
  );
  const [preset, setPreset] = useState<RangePreset>("last6Months");
  const [tab, setTab] = useState<TabKey>("overview");
  const [exportOpen, setExportOpen] = useState(false);
  const [customRange, setCustomRange] = useState<{ start: string; end: string } | null>(null);

  const range = useMemo(
    () => (preset === "custom" && customRange ? customRange : computeRange(preset)),
    [preset, customRange],
  );
  const prevRange = useMemo(() => computePreviousRange(range.start, range.end), [range]);

  // Fetch all reports so we can offer CSV export for the active tab without
  // requiring tab-switch round-trips. Each hook is staleTime-protected (10 min).
  const fin = useFinancialReport(range);
  const cas = useCaseReport(range);
  const hea = useHearingReport(range);
  const team = useTeamReport(range);
  const cli = useClientReport(range);

  const csvDatasets = useMemo<CSVDataset[]>(() => {
    const tag = `${range.start}_${range.end}`;
    const list: CSVDataset[] = [];
    if (fin.data) {
      list.push({ filename: `financial-monthly_${tag}.csv`, rows: fin.data.monthly_breakdown ?? [] });
      list.push({ filename: `overdue-invoices_${tag}.csv`, rows: fin.data.overdue_list ?? [] });
      list.push({ filename: `top-clients-payment_${tag}.csv`, rows: fin.data.top_clients_by_payment ?? [] });
    }
    if (cas.data) {
      list.push({ filename: `cases-by-status_${tag}.csv`, rows: cas.data.by_status ?? [] });
      list.push({ filename: `cases-by-lawyer_${tag}.csv`, rows: cas.data.by_lawyer ?? [] });
    }
    if (hea.data) {
      list.push({ filename: `hearings-monthly_${tag}.csv`, rows: hea.data.monthly_hearings ?? [] });
      list.push({ filename: `hearings-by-court_${tag}.csv`, rows: hea.data.by_court ?? [] });
    }
    if (team.data) {
      list.push({ filename: `team-performance_${tag}.csv`, rows: team.data.members ?? [] });
    }
    if (cli.data) {
      list.push({ filename: `clients-by-district_${tag}.csv`, rows: cli.data.by_district ?? [] });
      list.push({ filename: `clients-top-cases_${tag}.csv`, rows: cli.data.top_by_cases ?? [] });
    }
    return list;
  }, [range, fin.data, cas.data, hea.data, team.data, cli.data]);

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
        <DateRangeSelector
          value={preset}
          onChange={setPreset}
          customRange={customRange ?? undefined}
          onCustomChange={setCustomRange}
        />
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

      <ExportSheet open={exportOpen} onClose={() => setExportOpen(false)} csvDatasets={csvDatasets} />
    </div>
  );
}
