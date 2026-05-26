import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { FileText, Plus, Search, Building2, Sparkles } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Input } from "@/components/cd/Input";
import { Card } from "@/components/cd/Card";
import { Button } from "@/components/cd/Button";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { EmptyState } from "@/components/cd/EmptyState";
import { useTemplates, TEMPLATE_CATEGORIES } from "@/hooks/useTemplates";
import { formatLocaleNumber } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/documents/templates")({
  head: () => ({ meta: [{ title: i18n.t("documents.templates.title") }] }),
  component: TemplatesPage,
});

function TemplatesPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const q = useTemplates({ search, category });
  const items = q.data ?? [];
  const isBn = i18n.language === "bn";

  return (
    <div>
      <PageHeader
        title={t("documents.templates.title")}
        subtitle={t("documents.templates.subtitle")}
        action={
          <Link to="/documents/templates/new">
            <Button size="sm"><Plus className="h-4 w-4" /><span className="hidden sm:inline">{t("documents.templates.newCustom")}</span></Button>
          </Link>
        }
      />

      <div className="mb-3">
        <Input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={t("documents.search")}
          leadingIcon={<Search className="h-4 w-4" />} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
        {["all", ...TEMPLATE_CATEGORIES].map((c) => (
          <button key={c} onClick={() => setCategory(c)}
            className={`shrink-0 h-9 px-3 rounded-full text-sm border whitespace-nowrap ${
              category === c ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
            }`}>
            {c === "all" ? t("documents.templates.categoryAll") : t(`documents.templates.categories.${c}`)}
          </button>
        ))}
      </div>

      {q.isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={<FileText className="h-7 w-7" />} title={t("common.empty", { defaultValue: "—" })} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-2">
          {items.map((tpl) => (
            <Card key={tpl.id}>
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-accent/20 text-accent-foreground flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {isBn ? tpl.template_name_bn : tpl.template_name}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-text-secondary mt-0.5 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      {tpl.firm_id ? <Building2 className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                      {tpl.firm_id ? t("documents.templates.firm") : t("documents.templates.system")}
                    </span>
                    <span>·</span>
                    <span>{t(`documents.templates.categories.${tpl.template_category}`, { defaultValue: tpl.template_category })}</span>
                    <span>·</span>
                    <span>{t("documents.templates.useCount", { n: formatLocaleNumber(tpl.usage_count ?? 0) })}</span>
                  </div>
                  {tpl.description_bn && (
                    <p className="text-xs text-foreground/80 mt-1.5 line-clamp-2">{tpl.description_bn}</p>
                  )}
                  <div className="mt-3">
                    <Link to="/documents/templates/$id" params={{ id: tpl.id }}>
                      <Button size="sm" variant="secondary">{t("documents.templates.use")}</Button>
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}