import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePortalCaseDetail, usePortalHearings, usePortalDocuments, useClientMessages, getPortalSignedUrl } from "@/portal/hooks/usePortal";
import { Button } from "@/components/ui/button";
import { PortalUploadSheet } from "@/portal/components/PortalUploadSheet";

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
              <div className="space-y-2 rounded-2xl bg-white p-4 text-sm">
                <Row label={t("portal.detail.field.title")} value={c.title} />
                <Row label={t("portal.detail.field.type")} value={c.case_type} />
                <Row label={t("portal.detail.field.court")} value={c.court_name} />
                <Row label={t("portal.detail.field.number")} value={c.case_number} />
                <Row label={t("portal.detail.field.status")} value={c.status} />
                <Row label={t("portal.detail.field.opponent")} value={c.opponent_name} />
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
            {docs.data?.map((d: any) => (
              <div key={d.id} className="flex items-center justify-between rounded-xl bg-white p-3">
                <div>
                  <div className="text-sm font-medium">{d.document_name || d.file_name}</div>
                  <div className="text-xs text-slate-500">
                    {d.uploaded_by_client ? t("portal.docs.byClient") : t("portal.docs.byLawyer")}
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => openDoc(d.file_path)}>
                  {t("common.actions.view")}
                </Button>
              </div>
            ))}
            <Button onClick={() => setUploadOpen(true)} className="sticky bottom-20 h-12 w-full bg-[#C9A84C] text-white">
              + {t("portal.docs.addDoc")}
            </Button>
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