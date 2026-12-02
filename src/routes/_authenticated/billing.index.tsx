import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Plus, Search, Receipt, Settings as SettingsIcon, WifiOff } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { FinancialStats } from "@/components/billing/FinancialStats";
import { InvoiceCard } from "@/components/billing/InvoiceCard";
import { CreateInvoiceSheet } from "@/components/billing/CreateInvoiceSheet";
import { BillingSettingsSheet } from "@/components/billing/BillingSettingsSheet";
import { BillingFilterSheet } from "@/components/billing/BillingFilterSheet";
import { useInvoicesList, type InvoiceFilter } from "@/hooks/useBilling";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export const Route = createFileRoute("/_authenticated/billing/")({
  head: () => ({ meta: [{ title: i18n.t("billing.page.title") }] }),
  component: Page,
});

// B1: only 3 quick chips remain inline; the rest live in the filter sheet
const QUICK_FILTERS = ["all", "unpaid", "overdue"] as const;

function Page() {
  const { t } = useTranslation();
  const { isOnline } = useOnlineStatus();
  const [filter, setFilter] = useState<InvoiceFilter>({ status: "all", sort: "newest" });
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const list = useInvoicesList({ ...filter, search });
  const { data, isLoading } = list;

  return (
    <div className="pb-24">
      <PageHeader
        title={t("billing.page.title")}
        subtitle={t("billing.page.subtitle")}
        action={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t("billing.settings.title")}
              className="inline-flex items-center justify-center h-11 w-11 rounded-full hover:bg-secondary active:scale-95 transition"
            >
              <SettingsIcon className="h-4 w-4" />
            </button>
            <Button size="sm" onClick={() => setCreateOpen(true)} aria-label={t("billing.actions.createInvoice")}>
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline ml-1">{t("billing.actions.createInvoice")}</span>
            </Button>
          </div>
        }
      />

      {/* B6: offline cached banner */}
      {!isOnline && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{t("clients.offlineCached", { defaultValue: "You're offline — showing cached invoices." })}</span>
          {list.dataUpdatedAt ? (
            <span className="opacity-70 tabular-nums">
              {new Date(list.dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          ) : null}
        </div>
      )}

      <FinancialStats
        activeStatus={filter.status as any}
        onStatusFilter={(s) => setFilter((prev) => ({ ...prev, status: s as any }))}
      />

      {/* B2: sticky search + B1: filter sheet */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-2 pb-2 mb-3 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Input
              leadingIcon={<Search className="h-4 w-4" />}
              placeholder={t("billing.page.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <BillingFilterSheet
            status={(filter.status ?? "all") as any}
            sort={(filter.sort ?? "newest") as any}
            onStatus={(s) => setFilter((prev) => ({ ...prev, status: s }))}
            onSort={(s) => setFilter((prev) => ({ ...prev, sort: s }))}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto mt-2 -mx-4 px-4 pb-0.5">
          {QUICK_FILTERS.map((f) => {
            const active = filter.status === f;
            return (
              <button
                key={f}
                onClick={() => setFilter((prev) => ({ ...prev, status: f }))}
                className={`shrink-0 px-3 h-8 rounded-full text-xs font-medium border transition ${
                  active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground"
                }`}
              >
                {t(`billing.filter.${f}`)}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div>
      ) : !data || data.length === 0 ? (
        <BillingEmpty onCreate={() => setCreateOpen(true)} />
      ) : (
        <div className="space-y-3">
          {data.map((inv) => <InvoiceCard key={inv.id} invoice={inv} />)}
        </div>
      )}

      <CreateInvoiceSheet open={createOpen} onOpenChange={setCreateOpen} />
      <BillingSettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}

// B8: branded radial empty state
function BillingEmpty({ onCreate }: { onCreate: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      <div className="relative w-28 h-28 mb-5">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/15 via-accent/10 to-transparent" />
        <div className="absolute inset-3 rounded-full bg-card border border-border flex items-center justify-center">
          <Receipt className="h-12 w-12 text-primary" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-foreground">{t("billing.empty.title")}</h3>
      <p className="text-sm text-muted-foreground mt-2 max-w-sm">{t("billing.empty.subtitle")}</p>
      <Button className="mt-5" onClick={onCreate}>
        <Plus className="h-4 w-4 mr-1" />
        {t("billing.actions.createInvoice")}
      </Button>
    </div>
  );
}