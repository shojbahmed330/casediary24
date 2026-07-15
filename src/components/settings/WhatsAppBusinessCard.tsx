import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Loader2, MessageCircle, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { sendWhatsAppBusinessText } from "@/utils/whatsappBusiness";
import { invalidateWhatsAppConfigCache } from "@/utils/sendWhatsApp";

type Cfg = { token: string; phoneNumberId: string; testPhone?: string };

export function WhatsAppBusinessCard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const firmId = user?.firm_id ?? null;
  const [cfg, setCfg] = useState<Cfg>({ token: "", phoneNumberId: "", testPhone: "" });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!firmId) return;
    (async () => {
      const { data } = await supabase
        .from("firm_settings")
        .select("wa_business_config")
        .eq("firm_id", firmId)
        .maybeSingle();
      const c = (data as any)?.wa_business_config ?? {};
      setCfg({ token: c.token ?? "", phoneNumberId: c.phoneNumberId ?? "", testPhone: "" });
      setLoaded(true);
    })();
  }, [firmId]);

  const save = async () => {
    if (!firmId) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("firm_settings")
        .upsert(
          {
            firm_id: firmId,
            wa_business_config: { token: cfg.token, phoneNumberId: cfg.phoneNumberId },
            updated_at: new Date().toISOString(),
          },
          { onConflict: "firm_id" },
        );
      if (error) throw error;
      invalidateWhatsAppConfigCache();
      toast.success(t("wa.saved"));
    } catch (e: any) {
      toast.error(e.message ?? t("common.toast.failed"));
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    if (!cfg.testPhone) return toast.error(t("wa.enterTestPhone"));
    setTesting(true);
    const r = await sendWhatsAppBusinessText(
      { token: cfg.token, phoneNumberId: cfg.phoneNumberId },
      cfg.testPhone,
      t("wa.testMessage", { defaultValue: "CaseDiary WhatsApp Business test ✅ — if you received this, the integration is working." }),
    );
    setTesting(false);
    if (r.error) toast.error(r.error);
    else toast.success(t("wa.testSent"));
  };

  const configured = cfg.token && cfg.phoneNumberId;

  return (
    <SettingsCard
      title={t("common.whatsapp.title")}
      description={t("common.whatsapp.description")}
    >
      <div className="flex items-center gap-2 -mt-1 mb-3 text-xs text-text-secondary">
        <MessageCircle className="w-3.5 h-3.5 text-green-600" />
        {configured ? (
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" /> {t("wa.connected", { defaultValue: "Connected" })}
          </span>
        ) : (
          <span>{t("common.notConfigured")}</span>
        )}
      </div>
      {!loaded ? (
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <Loader2 className="w-4 h-4 animate-spin" /> {t("common.loading")}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium">{t("wa.phoneNumberId", { defaultValue: "Phone Number ID" })}</label>
            <Input
              value={cfg.phoneNumberId}
              onChange={(e) => setCfg({ ...cfg, phoneNumberId: e.target.value })}
              placeholder="123456789012345"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">{t("wa.accessToken", { defaultValue: "Permanent Access Token" })}</label>
            <Input
              type="password"
              value={cfg.token}
              onChange={(e) => setCfg({ ...cfg, token: e.target.value })}
              placeholder="EAA…"
            />
            <p className="text-[11px] text-text-secondary">
              {t("wa.getFrom", { defaultValue: "Get these from" })}{" "}
              <a href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer" className="underline">
                {t("wa.metaLink", { defaultValue: "Meta for Developers → WhatsApp → API Setup" })}
              </a>
              .
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={save} loading={saving} variant="primary">
              {t("common.save")}
            </Button>
          </div>

          {configured && (
            <div className="pt-3 border-t border-border space-y-2">
              <label className="text-xs font-medium">{t("wa.sendTest", { defaultValue: "Send test message" })}</label>
              <div className="flex gap-2">
                <Input
                  value={cfg.testPhone}
                  onChange={(e) => setCfg({ ...cfg, testPhone: e.target.value })}
                  placeholder="+8801XXXXXXXXX"
                />
                <Button onClick={test} loading={testing} variant="ghost">
                  {t("common.send", { defaultValue: "Send" })}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </SettingsCard>
  );
}