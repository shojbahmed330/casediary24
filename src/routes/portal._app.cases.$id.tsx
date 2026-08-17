import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePortalCaseDetail, usePortalHearings, usePortalDocuments, useClientMessages, getPortalSignedUrl } from "@/portal/hooks/usePortal";
import { Button } from "@/components/ui/button";
import { PortalUploadSheet } from "@/portal/components/PortalUploadSheet";
import { ClientDocumentFolders } from "@/components/portal/ClientDocumentFolders";
import { useCaseAgreedFee } from "@/hooks/useBilling";
import { ShieldCheck, Scale, CreditCard } from "lucide-react";


export const Route = createFileRoute("/portal/_app/cases/$id")({
  component: PortalCaseDetail,
});

function PortalCaseDetail() {
  const { id } = Route.useParams();
  const { t, i18n } = useTranslation();
  const { data: c } = usePortalCaseDetail(id);
  const hearings = usePortalHearings(id);
  const docs = usePortalDocuments(id);
  const messages = useClientMessages(id);
  const fee = useCaseAgreedFee(id);

  const [text, setText] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  const openDoc = async (path: string) => {
    const { data } = await getPortalSignedUrl(path);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  return (
    <PortalLayout title={c?.title ?? t("portal.cases.title")}>
      <div className="p-4">
        <Tabs defaultValue="info">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="info">{t("portal.detail.tab.info")}</TabsTrigger>
            <TabsTrigger value="hearings">{t("portal.detail.tab.hearings")}</TabsTrigger>
            <TabsTrigger value="docs">{t("portal.detail.tab.docs")}</TabsTrigger>
            <TabsTrigger value="msg">{t("portal.detail.tab.messages")}</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-3 pt-4">
            {c && (
              <div className="space-y-4 pt-2">
                <div className="rounded-2xl bg-white p-4 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
                    <Scale className="h-4 w-4 text-primary" />
                    <span className="text-sm font-bold uppercase tracking-wider text-primary">{t("portal.detail.tab.info")}</span>
                  </div>
                  <Row label={t("portal.detail.field.title")} value={c.title} />
                  <Row label={t("portal.detail.field.type")} value={c.case_type} />
                  <Row label={t("portal.detail.field.court")} value={c.court_name} />
                  <Row label={t("portal.detail.field.number")} value={c.case_number} />
                  <Row label={t("portal.detail.field.status")} value={c.status} />
                  <Row label={t("portal.detail.field.opponent")} value={c.opponent_name} />
                </div>

                {fee.data && (
                  <div className="rounded-2xl bg-white p-4 shadow-sm space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
                      <CreditCard className="h-4 w-4 text-emerald-600" />
                      <span className="text-sm font-bold uppercase tracking-wider text-emerald-600">{t("portal.invoices.financialSummary")}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">{t("cases.field.agreedFee")}</span>
                      <span className="font-bold text-slate-800">৳{fee.data.agreed_fee?.toLocaleString() ?? 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">{t("cases.field.paidAmount")}</span>
                      <span className="font-bold text-emerald-600">৳{fee.data.paid_amount?.toLocaleString() ?? 0}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-2 border-t border-slate-50">
                      <span className="font-bold text-slate-800">{t("cases.field.dueAmount")}</span>
                      <span className="font-bold text-rose-600">
                        ৳{((fee.data.agreed_fee ?? 0) - (fee.data.paid_amount ?? 0)).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

          </TabsContent>

          <TabsContent value="hearings" className="space-y-3 pt-4">
            {hearings.data?.upcoming?.map((h: any) => (
              <div key={h.id} className="rounded-2xl border-2 border-[#C9A84C] bg-white p-4">
                <div className="text-lg font-bold text-[#1B3A6B]">
                  {new Date(h.date_time).toLocaleDateString(i18n.language)}
                </div>
                <div className="text-sm text-slate-600">{h.court_name}</div>
              </div>
            ))}
            {hearings.data?.past?.map((h: any) => (
              <div key={h.id} className="rounded-2xl bg-slate-100 p-4 opacity-70">
                <div className="text-sm font-semibold">
                  {new Date(h.date_time).toLocaleDateString(i18n.language)}
                </div>
                <div className="text-xs text-slate-600">{h.court_name}</div>
                {h.outcome_notes && <div className="mt-2 text-xs">{h.outcome_notes}</div>}
              </div>
            ))}
          </TabsContent>

          <TabsContent value="docs" className="space-y-2 pt-4">
            <div className="flex items-center justify-between py-2">
              <h3 className="text-sm font-bold text-[#1B3A6B] uppercase tracking-wider">{t("portal.detail.tab.docs")}</h3>
              <Button size="sm" onClick={() => setUploadOpen(true)} className="bg-[#C9A84C] text-white rounded-xl h-9">
                + {t("portal.docs.addDoc")}
              </Button>
            </div>
            <ClientDocumentFolders caseId={id} />

          </TabsContent>

          <TabsContent value="msg" className="space-y-2 pt-4">
            <div className="space-y-2">
              {messages.data?.map((m: any) => (
                <div key={m.id} className={`flex ${m.sender === "client" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                      m.sender === "client" ? "bg-[#C9A84C]/30" : "border border-[#1B3A6B]/20 bg-white"
                    }`}
                  >
                    {m.message}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-3">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t("portal.messages.placeholder")}
                className="h-12 flex-1 rounded-xl border px-3 text-sm"
              />
              <Button
                disabled={!text.trim()}
                onClick={() => {
                  messages.sendMessage.mutate(text);
                  setText("");
                }}
                className="h-12 bg-[#1B3A6B] text-white"
              >
                →
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      {uploadOpen && <PortalUploadSheet caseId={id} onClose={() => setUploadOpen(false)} />}
    </PortalLayout>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 py-2 last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value}</span>
    </div>
  );
}