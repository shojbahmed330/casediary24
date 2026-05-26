import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Input } from "@/components/cd/Input";
import { Button } from "@/components/cd/Button";
import { Card } from "@/components/cd/Card";
import { useCreateTemplate, TEMPLATE_CATEGORIES, extractTemplateVars, type TemplateVar } from "@/hooks/useTemplates";

export const Route = createFileRoute("/_authenticated/documents/templates/new")({
  head: () => ({ meta: [{ title: i18n.t("documents.templates.create.title") }] }),
  component: NewTemplatePage,
});

function NewTemplatePage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const create = useCreateTemplate();

  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [category, setCategory] = useState<string>("other");
  const [language, setLanguage] = useState<"bengali" | "english" | "both">("bengali");
  const [content, setContent] = useState("");
  const [vars, setVars] = useState<TemplateVar[]>([]);

  const detectedKeys = useMemo(() => extractTemplateVars(content), [content]);
  const merged: TemplateVar[] = useMemo(() => {
    const byKey = new Map(vars.map((v) => [v.key, v]));
    return detectedKeys.map((k) => byKey.get(k) ?? { key: k, label: k, type: "text" as const, required: false });
  }, [detectedKeys, vars]);

  const updateVar = (i: number, patch: Partial<TemplateVar>) => {
    const next = [...merged]; next[i] = { ...next[i], ...patch };
    setVars(next);
  };

  const onSubmit = async () => {
    if (!name.trim() && !nameBn.trim()) return toast.error(t("documents.templates.create.errName"));
    if (!content.trim()) return toast.error(t("documents.templates.create.errContent"));
    try {
      const id = await create.mutateAsync({
        template_name: name.trim() || nameBn.trim(),
        template_name_bn: nameBn.trim() || name.trim(),
        template_category: category,
        description_bn: null,
        template_content: content,
        variables: merged,
        language,
      });
      toast.success(t("documents.templates.create.saved"));
      nav({ to: "/documents/templates/$id", params: { id } });
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div>
      <button onClick={() => nav({ to: "/documents/templates" })} className="inline-flex items-center gap-1 text-sm text-text-secondary mb-2">
        <ArrowLeft className="h-4 w-4" />{t("documents.templates.title")}
      </button>
      <PageHeader title={t("documents.templates.create.title")} />

      <div className="space-y-3">
        <Card>
          <div className="space-y-3">
            <Input label={t("documents.templates.create.name")} value={name} onChange={(e) => setName(e.target.value)} />
            <Input label={t("documents.templates.create.nameBn")} value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
            <div>
              <label className="block text-[13px] font-medium mb-1.5">{t("documents.templates.create.category")}</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}
                className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                {TEMPLATE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{t(`documents.templates.categories.${c}`)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-1.5">{t("documents.templates.create.language")}</label>
              <div className="flex gap-2">
                {(["bengali", "english", "both"] as const).map((l) => (
                  <button key={l} onClick={() => setLanguage(l)}
                    className={`h-9 px-3 rounded-full text-sm border ${language === l
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border-border"}`}>
                    {t(`documents.templates.languages.${l}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card title={t("documents.templates.create.content")}>
          <textarea rows={10} value={content} onChange={(e) => setContent(e.target.value)}
            placeholder="{{client_name}}, {{date}} ..."
            className="w-full rounded-xl border border-border bg-card p-3 text-sm font-mono" />
          <p className="text-[11px] text-text-secondary mt-1">{t("documents.templates.create.contentHelp")}</p>
        </Card>

        <Card title={t("documents.templates.create.variablesConfig")}>
          {merged.length === 0 ? (
            <p className="text-xs text-text-secondary">—</p>
          ) : (
            <div className="space-y-2">
              {merged.map((v, i) => (
                <div key={v.key} className="grid grid-cols-12 gap-2 items-center bg-secondary/30 rounded-lg p-2">
                  <code className="col-span-12 sm:col-span-3 text-xs font-mono">{`{{${v.key}}}`}</code>
                  <input className="col-span-7 sm:col-span-4 h-9 rounded-md border border-border bg-card px-2 text-sm"
                    value={v.label} placeholder={t("documents.templates.create.varLabel")}
                    onChange={(e) => updateVar(i, { label: e.target.value })} />
                  <select className="col-span-5 sm:col-span-3 h-9 rounded-md border border-border bg-card px-2 text-sm"
                    value={v.type} onChange={(e) => updateVar(i, { type: e.target.value as any })}>
                    <option value="text">text</option>
                    <option value="textarea">textarea</option>
                    <option value="number">number</option>
                    <option value="date">date</option>
                  </select>
                  <label className="col-span-12 sm:col-span-2 text-xs inline-flex items-center gap-1">
                    <input type="checkbox" checked={v.required ?? false} onChange={(e) => updateVar(i, { required: e.target.checked })} />
                    {t("documents.templates.create.varRequired")}
                  </label>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Button fullWidth onClick={onSubmit} loading={create.isPending}>
          <Plus className="h-4 w-4" />{t("documents.templates.create.save")}
        </Button>
      </div>
    </div>
  );
}