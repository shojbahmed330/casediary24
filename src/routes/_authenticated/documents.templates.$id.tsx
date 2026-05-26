import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Copy, Printer } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Card } from "@/components/cd/Card";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { useTemplate, useIncrementTemplateUsage, fillTemplate, type TemplateVar } from "@/hooks/useTemplates";

export const Route = createFileRoute("/_authenticated/documents/templates/$id")({
  head: () => ({ meta: [{ title: i18n.t("documents.templates.fill.preview") }] }),
  component: TemplateFillPage,
});

function TemplateFillPage() {
  const { id } = Route.useParams();
  const { t } = useTranslation();
  const nav = useNavigate();
  const q = useTemplate(id);
  const incr = useIncrementTemplateUsage();
  const [values, setValues] = useState<Record<string, string>>({});

  const tpl = q.data;
  const vars: TemplateVar[] = useMemo(() => (tpl?.variables as any) ?? [], [tpl]);
  const filled = useMemo(() => tpl ? fillTemplate(tpl.template_content, values) : "", [tpl, values]);

  if (q.isLoading || !tpl) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  const isBn = i18n.language === "bn";

  const copy = async () => {
    await navigator.clipboard.writeText(filled);
    incr.mutate(tpl.id);
    toast.success(t("documents.templates.fill.textCopied"));
  };
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><head><title>${tpl.template_name}</title>
      <style>body{font-family:'Noto Sans Bengali',serif;line-height:1.7;padding:48px;white-space:pre-wrap;max-width:800px;margin:0 auto;}</style>
      </head><body>${filled.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!))}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
    incr.mutate(tpl.id);
  };

  return (
    <div>
      <button onClick={() => nav({ to: "/documents/templates" })} className="inline-flex items-center gap-1 text-sm text-text-secondary mb-2">
        <ArrowLeft className="h-4 w-4" />{t("documents.templates.title")}
      </button>
      <PageHeader title={isBn ? tpl.template_name_bn : tpl.template_name} />

      <div className="grid lg:grid-cols-2 gap-3">
        <Card title={t("documents.templates.fill.manualFields")}>
          <div className="space-y-3">
            {vars.length === 0 && <p className="text-xs text-text-secondary">—</p>}
            {vars.map((v) => (
              <div key={v.key}>
                <label className="block text-[13px] font-medium mb-1.5">
                  {v.label}{v.required ? " *" : ""}
                </label>
                {v.type === "textarea" ? (
                  <textarea rows={3} value={values[v.key] ?? ""}
                    onChange={(e) => setValues({ ...values, [v.key]: e.target.value })}
                    className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
                ) : (
                  <Input type={v.type === "number" ? "number" : v.type === "date" ? "date" : "text"}
                    value={values[v.key] ?? ""}
                    onChange={(e) => setValues({ ...values, [v.key]: e.target.value })} />
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card title={t("documents.templates.fill.preview")} action={
          <div className="flex gap-1">
            <button onClick={copy} className="p-2" title={t("documents.templates.fill.asText")}><Copy className="h-4 w-4" /></button>
            <button onClick={print} className="p-2" title={t("documents.templates.fill.asPdf")}><Printer className="h-4 w-4" /></button>
          </div>
        }>
          <pre className="whitespace-pre-wrap text-sm font-sans bg-secondary/30 p-3 rounded-lg max-h-[60vh] overflow-auto">
            {filled}
          </pre>
          <p className="text-[11px] text-text-secondary mt-2">{t("documents.templates.fill.printHint")}</p>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-2 mt-3">
        <Button variant="secondary" onClick={copy}><Copy className="h-4 w-4" />{t("documents.templates.fill.asText")}</Button>
        <Button onClick={print}><Printer className="h-4 w-4" />{t("documents.templates.fill.asPdf")}</Button>
      </div>
    </div>
  );
}