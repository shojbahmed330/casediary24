import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { Button } from "@/components/ui/button";
import { PortalUploadSheet } from "@/portal/components/PortalUploadSheet";
import { ClientDocumentFolders } from "@/components/portal/ClientDocumentFolders";
import { Plus } from "lucide-react";


export const Route = createFileRoute("/portal/_app/documents")({
  component: PortalDocuments,
});

function PortalDocuments() {
  const { t } = useTranslation();
  const [uploadOpen, setUploadOpen] = useState(false);


  return (
    <PortalLayout title={t("portal.documents.title")}>
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1B3A6B]">{t("portal.documents.subtitle", { defaultValue: "Your Documents" })}</h2>
          <Button size="sm" onClick={() => setUploadOpen(true)} className="bg-[#C9A84C] text-white rounded-xl shadow-sm active:scale-95 transition-all">
            <Plus className="h-4 w-4 mr-1" />
            {t("portal.docs.addDoc")}
          </Button>
        </div>

        <ClientDocumentFolders />
      </div>

      {uploadOpen && <PortalUploadSheet onClose={() => setUploadOpen(false)} />}
    </PortalLayout>
  );
}