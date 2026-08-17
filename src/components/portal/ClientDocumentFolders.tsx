import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Folder, ChevronRight, FileText, Eye, Download, Search } from "lucide-react";
import { usePortalDocuments, getPortalSignedUrl, usePortalDocumentFolders } from "@/portal/hooks/usePortal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/cd/Card";

export function ClientDocumentFolders({ caseId }: { caseId?: string }) {
  const { t } = useTranslation();
  const { data: docs, isLoading } = usePortalDocuments(caseId);
  const { data: folders } = usePortalDocumentFolders(caseId);
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const openDoc = async (path: string, download = false) => {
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

  const filteredDocs = (docs ?? []).filter((d: any) => {
    const matchesSearch = (d.document_name || d.file_name || "").toLowerCase().includes(search.toLowerCase());
    const matchesFolder = activeFolder ? d.category === activeFolder : true;
    return matchesSearch && matchesFolder;
  });

  if (isLoading) return <div className="p-8 text-center text-slate-500">{t("common.loading")}</div>;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder={t("portal.docs.searchPlaceholder", { defaultValue: "Search documents..." })}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-11 bg-white border-slate-200 rounded-xl"
        />
      </div>

      {!activeFolder && !search && (
        <div className="grid grid-cols-2 gap-3">
          {(folders ?? []).map((folder) => (
            <button
              key={folder}
              onClick={() => setActiveFolder(folder)}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm active:scale-95 transition-all"
            >
              <div className="h-12 w-12 rounded-xl bg-[#1B3A6B]/5 text-[#1B3A6B] flex items-center justify-center">
                <Folder className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                {t(`portal.upload.cat.${folder}`, { defaultValue: folder })}
              </span>
            </button>
          ))}
        </div>
      )}

      {(activeFolder || search) && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-[#1B3A6B] uppercase tracking-wider">
              {activeFolder ? t(`portal.upload.cat.${activeFolder}`) : t("portal.docs.searchResults")}
            </h3>
            {activeFolder && (
              <button
                onClick={() => setActiveFolder(null)}
                className="text-xs font-medium text-slate-500 hover:text-[#1B3A6B]"
              >
                {t("common.back")}
              </button>
            )}
          </div>
          
          {filteredDocs.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 border border-dashed rounded-2xl">
              {t("common.noData")}
            </div>
          ) : (
            filteredDocs.map((d: any) => (
              <Card key={d.id} className="p-0 overflow-hidden border-slate-100">
                <div className="flex items-center gap-3 p-3">
                  <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-sm font-bold text-slate-800">{d.document_name || d.file_name}</div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
                      {new Date(d.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => openDoc(d.file_path)} className="h-9 w-9 rounded-full">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => openDoc(d.file_path, true)} className="h-9 w-9 rounded-full">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
