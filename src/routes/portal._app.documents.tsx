import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { usePortalDocuments, getPortalSignedUrl } from "@/portal/hooks/usePortal";
import { Button } from "@/components/ui/button";
import { PortalUploadSheet } from "@/portal/components/PortalUploadSheet";
import { Download, Eye, FileText } from "lucide-react";

export const Route = createFileRoute("/portal/_app/documents")({
  component: PortalDocuments,
});

function PortalDocuments() {
  const { t } = useTranslation();
  const { data, isLoading } = usePortalDocuments();
  const [filter, setFilter] = useState<"all" | "mine" | "lawyer">("all");
  const [uploadOpen, setUploadOpen] = useState(false);

  const open = async (path: string, download = false) => {
    const { data } = await getPortalSignedUrl(path);
    if (!data?.signedUrl) return;
    if (download) {
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = "";
      a.click();
    } else {
      window.open(data.signedUrl, "_blank");
    }
  };

  const filtered = (data ?? []).filter((d: any) => {
    if (filter === "mine") return d.uploaded_by_client;
    if (filter === "lawyer") return !d.uploaded_by_client;
    return true;
  });

  return (
    <PortalLayout title={t("portal.documents.title")}>
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-2 text-xs">
            {(["all", "mine", "lawyer"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 ${filter === f ? "bg-[#1B3A6B] text-white" : "bg-slate-100"}`}
              >
                {t(`portal.documents.filter.${f}`)}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => setUploadOpen(true)} className="bg-[#C9A84C] text-white">
            + {t("portal.docs.addDoc")}
          </Button>
        </div>

        {isLoading && <div className="text-sm text-slate-500">{t("common.loading")}</div>}
        {filtered.map((d: any) => (
          <div key={d.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
            <FileText className="h-6 w-6 text-[#1B3A6B]" />
            <div className="flex-1 min-w-0">
              <div className="truncate text-sm font-medium">{d.document_name || d.file_name}</div>
              <div className="text-xs text-slate-500">
                {d.uploaded_by_client ? t("portal.docs.byClient") : t("portal.docs.byLawyer")}
              </div>
            </div>
            <Button size="icon" variant="ghost" onClick={() => open(d.file_path)} aria-label={t("common.actions.view")}>
              <Eye className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => open(d.file_path, true)} aria-label={t("portal.documents.download")}>
              <Download className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      {uploadOpen && <PortalUploadSheet onClose={() => setUploadOpen(false)} />}
    </PortalLayout>
  );
}