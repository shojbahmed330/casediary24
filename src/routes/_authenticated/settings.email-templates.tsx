import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Mail, Copy, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_TEMPLATES, renderTemplate, type EmailTemplateKey, type EmailTemplate } from "@/utils/emailTemplates";
import { useAuth } from "@/contexts/AuthContext";
import { formatLocaleCurrency } from "@/utils/formatLocale";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated/settings/email-templates")({
  component: EmailTemplatesPage,
});

const STORAGE_KEY = (firmId: string) => `casediary_email_tpls_${firmId}`;
const TEMPLATE_KEYS: EmailTemplateKey[] = [
  "hearing_reminder", "invoice_sent", "case_update", "document_ready", "payment_received", "welcome",
];

function loadOverrides(firmId: string): Partial<Record<EmailTemplateKey, EmailTemplate>> {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY(firmId)) ?? "{}"); }
  catch { return {}; }
}
function saveOverrides(firmId: string, all: Partial<Record<EmailTemplateKey, EmailTemplate>>) {
  localStorage.setItem(STORAGE_KEY(firmId), JSON.stringify(all));
}

/** Try to load templates from firm_email_templates (team-shared). Falls back to localStorage. */
async function loadOverridesFromDB(firmId: string): Promise<Partial<Record<EmailTemplateKey, EmailTemplate>>> {
  try {
    const { data, error } = await supabase
      .from("firm_email_templates")
      .select("template_key, subject, body")
      .eq("firm_id", firmId);
    if (error || !data) return loadOverrides(firmId);
    const out: Partial<Record<EmailTemplateKey, EmailTemplate>> = {};
    for (const row of data as any[]) {
      out[row.template_key as EmailTemplateKey] = { key: row.template_key, subject: row.subject, body: row.body };
    }
    return out;
  } catch {
    return loadOverrides(firmId);
  }
}

async function saveOverridesToDB(firmId: string, all: Partial<Record<EmailTemplateKey, EmailTemplate>>) {
  // Always keep localStorage as offline mirror.
  saveOverrides(firmId, all);
  const rows = Object.entries(all).map(([k, tpl]) => ({
    firm_id: firmId, template_key: k, subject: tpl!.subject, body: tpl!.body,
  }));
  if (rows.length === 0) return;
  try {
    await supabase.from("firm_email_templates").upsert(rows, { onConflict: "firm_id,template_key" });
  } catch { /* localStorage fallback already saved */ }
}

function EmailTemplatesPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const firmId = user?.firm_id ?? "demo";
  const locale = (i18n.language in DEFAULT_TEMPLATES ? i18n.language : "en") as keyof typeof DEFAULT_TEMPLATES;

  const [active, setActive] = useState<EmailTemplateKey>("hearing_reminder");
  const [overrides, setOverrides] = useState<Partial<Record<EmailTemplateKey, EmailTemplate>>>(() => loadOverrides(firmId));

  useEffect(() => {
    let cancelled = false;
    void loadOverridesFromDB(firmId).then((all) => { if (!cancelled) setOverrides(all); });
    return () => { cancelled = true; };
  }, [firmId]);

  const current: EmailTemplate = overrides[active] ?? DEFAULT_TEMPLATES[locale][active];

  const preview = useMemo(() => renderTemplate(current, {
    clientName: "Karim Hossain", firmName: user?.firm_name ?? "Your Firm",
    caseTitle: "Hossain vs State", caseNumber: "CR-2026-001", courtName: "Dhaka District Court",
    hearingDate: "2026-06-15", hearingType: "Evidence", invoiceNumber: "INV-0042",
    invoiceAmount: formatLocaleCurrency(25000), documentName: "Power of Attorney", paymentAmount: formatLocaleCurrency(10000),
  }), [current, user]);

  const update = (patch: Partial<EmailTemplate>) => {
    const next = { ...overrides, [active]: { ...current, ...patch, key: active } };
    setOverrides(next);
  };
  const save = async () => {
    await saveOverridesToDB(firmId, overrides);
    toast.success(t("emailTpl.saved", { defaultValue: "Templates saved" }));
  };
  const reset = () => {
    const next = { ...overrides }; delete next[active]; setOverrides(next);
    void saveOverridesToDB(firmId, next);
    // best-effort remove of the deleted row from DB
    void supabase.from("firm_email_templates").delete().eq("firm_id", firmId).eq("template_key", active);
    toast.success(t("emailTpl.reset", { defaultValue: "Reset to default" }));
  };
  const copy = async () => {
    await navigator.clipboard.writeText(`${preview.subject}\n\n${preview.body}`);
    toast.success(t("common.copied", { defaultValue: "Copied" }));
  };

  return (
    <div className="-mx-4 -mt-4 md:mx-0 md:mt-0">
      <div className="bg-primary text-primary-foreground p-4 md:rounded-2xl flex items-center gap-2">
        <Link to="/settings" className="p-2 -ml-2"><ArrowLeft className="h-5 w-5" /></Link>
        <Mail className="h-5 w-5" />
        <h2 className="text-base font-semibold flex-1">{t("emailTpl.title", { defaultValue: "Email templates" })}</h2>
      </div>

      <div className="p-4 md:p-0 md:mt-4 space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TEMPLATE_KEYS.map((k) => (
            <button
              key={k}
              onClick={() => setActive(k)}
              className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap min-h-[36px] ${
                active === k ? "bg-primary text-primary-foreground" : "bg-secondary text-text-secondary"
              }`}
            >
              {t(`emailTpl.key.${k}`, { defaultValue: k.replace(/_/g, " ") })}
            </button>
          ))}
        </div>

        <div className="bg-card border border-border rounded-xl p-3 space-y-3">
          <Input label={t("emailTpl.subject", { defaultValue: "Subject" })} value={current.subject} onChange={(e) => update({ subject: e.target.value })} />
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">{t("emailTpl.body", { defaultValue: "Body" })}</label>
            <Textarea rows={10} value={current.body} onChange={(e) => update({ body: e.target.value })} className="font-mono text-xs" />
            <p className="text-[11px] text-text-secondary mt-1">
              {t("emailTpl.tokens", { defaultValue: "Tokens: {{clientName}} {{firmName}} {{caseTitle}} {{caseNumber}} {{courtName}} {{hearingDate}} {{hearingType}} {{invoiceNumber}} {{invoiceAmount}} {{documentName}} {{paymentAmount}}" })}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={save} className="flex-1"><Save className="h-4 w-4 mr-1" /> {t("common.save", { defaultValue: "Save" })}</Button>
            <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4 mr-1" /> {t("emailTpl.resetBtn", { defaultValue: "Reset" })}</Button>
          </div>
        </div>

        <div className="bg-secondary rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide">{t("emailTpl.preview", { defaultValue: "Preview" })}</h3>
            <button onClick={copy} className="text-xs text-primary inline-flex items-center gap-1"><Copy className="h-3 w-3" /> {t("common.copy", { defaultValue: "Copy" })}</button>
          </div>
          <p className="text-sm font-medium">{preview.subject}</p>
          <pre className="text-xs whitespace-pre-wrap font-sans text-foreground">{preview.body}</pre>
        </div>
      </div>
    </div>
  );
}