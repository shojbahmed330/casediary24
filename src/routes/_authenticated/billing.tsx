import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Plus, Search, Receipt, Settings as SettingsIcon } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { FinancialStats } from "@/components/billing/FinancialStats";
import { InvoiceCard } from "@/components/billing/InvoiceCard";
import { CreateInvoiceSheet } from "@/components/billing/CreateInvoiceSheet";
import { BillingSettingsSheet } from "@/components/billing/BillingSettingsSheet";
import { useInvoicesList, type InvoiceFilter } from "@/hooks/useBilling";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({ meta: [{ title: i18n.t("billing.page.title") }] }),
  component: Page,
});

const FILTERS: Array<InvoiceFilter["status"]> = ["all", "unpaid", "overdue", "partial", "paid", "draft", "thisMonth"];

function Page() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<InvoiceFilter>({ status: "all", sort: "newest" });
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { data, isLoading } = useInvoicesList({ ...filter, search });

  return (
    <div className="pb-24">
      <PageHeader
        title={t("billing.page.title")}
        subtitle={t("billing.page.subtitle")}
        action={
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setSettingsOpen(true)} aria-label={t("billing.settings.title")}>
              <SettingsIcon className="h-4 w-4" />
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> {t("billing.actions.createInvoice")}
            </Button>
          </div>
        }
      />

      <FinancialStats />

      <div className="mb-3">
        <Input
          leadingIcon={<Search className="h-4 w-4" />}
          placeholder={t("billing.page.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-1 px-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter((prev) => ({ ...prev, status: f }))}
            className={`shrink-0 px-3 h-9 rounded-full text-xs font-medium border ${
              filter.status === f ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-foreground"
            }`}
          >
            {t(`billing.filter.${f}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-7 w-7" />}
          title={t("billing.empty.title")}
          description={t("billing.empty.subtitle")}
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> {t("billing.actions.createInvoice")}
            </Button>
          }
        />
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