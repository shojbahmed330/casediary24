import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FileText, Plus, Trash2, ExternalLink, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useFirmDocuments } from "@/hooks/useDocuments";
import { useTaskAttachments, useAddTaskAttachment, useDeleteTaskAttachment } from "@/hooks/useTasks";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";

export function TaskAttachmentsTab({ taskId }: { taskId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useTaskAttachments(taskId);
  const del = useDeleteTaskAttachment(taskId);
  const [picker, setPicker] = useState(false);

  const openDoc = async (path: string) => {
    const { data: signed } = await supabase.storage.from("client-documents").createSignedUrl(path, 3600);
    if (signed?.signedUrl) window.open(signed.signedUrl, "_blank", "noopener");
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button size="sm" variant="ghost" onClick={() => setPicker(true)}>
          <Plus className="h-4 w-4" />{t("tasks.attachments.linkExisting")}
        </Button>
      </div>
      {isLoading ? (
        <p className="text-xs text-muted-foreground">…</p>
      ) : !data || data.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">{t("tasks.attachments.empty")}</p>
      ) : (
        <ul className="space-y-1.5">
          {data.map((a: any) => (
            <li key={a.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-2 text-sm">
              <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium">{a.document?.file_name ?? "—"}</p>
                <p className="text-[10px] text-muted-foreground">{a.document?.category}</p>
              </div>
              {a.document?.file_path && (
                <button aria-label="open" onClick={() => openDoc(a.document.file_path)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-secondary">
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
              <button aria-label="delete" onClick={() => { del.mutate(a.id); toast.success(t("tasks.feedback.updated")); }} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-secondary">
                <Trash2 className="h-4 w-4 text-red-600" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <DocumentPickerSheet taskId={taskId} open={picker} onOpenChange={setPicker} />
    </div>
  );
}

function DocumentPickerSheet({ taskId, open, onOpenChange }: { taskId: string; open: boolean; onOpenChange: (b: boolean) => void }) {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const docs = useFirmDocuments({ filter: { search: q }, sort: "recent" });
  const add = useAddTaskAttachment(taskId);
  const rows = docs.data?.pages.flat() ?? [];

  const link = async (id: string) => {
    try {
      await add.mutateAsync(id);
      toast.success(t("tasks.feedback.updated"));
      onOpenChange(false);
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80vh] p-0 rounded-t-2xl overflow-y-auto">
        <SheetHeader className="px-4 py-3 border-b sticky top-0 bg-card z-10">
          <SheetTitle>{t("tasks.attachments.linkExisting")}</SheetTitle>
        </SheetHeader>
        <div className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={t("tasks.search.placeholder")}
              className="w-full h-11 pl-9 pr-3 rounded-xl border border-border bg-card text-sm" />
          </div>
          {rows.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">{t("tasks.attachments.empty")}</p>
          ) : (
            <ul className="space-y-1.5">
              {rows.map((d: any) => (
                <li key={d.id} className="flex items-center gap-3 rounded-lg border border-border p-2 text-sm">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium">{d.file_name}</p>
                    <p className="text-[10px] text-muted-foreground">{d.category}</p>
                  </div>
                  <Button size="sm" onClick={() => link(d.id)} loading={add.isPending}>{t("common.actions.add", { defaultValue: "Add" })}</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}