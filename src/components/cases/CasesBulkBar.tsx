import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Archive, X, Loader2 } from "lucide-react";
import { useChangeCaseStatus } from "@/hooks/useCases";

interface Props {
  selectedIds: string[];
  onClear: () => void;
}

/**
 * C10: Bottom action bar visible when one or more cases are selected.
 * Currently exposes "Archive" using the existing useChangeCaseStatus mutation.
 */
export function CasesBulkBar({ selectedIds, onClear }: Props) {
  const { t } = useTranslation();
  const change = useChangeCaseStatus();
  if (selectedIds.length === 0) return null;

  const archiveAll = async () => {
    try {
      for (const id of selectedIds) {
        // sequential keeps activity log / notifications stable.
        await change.mutateAsync({ id, status: "archived" });
      }
      toast.success(t("cases.bulk.archivedToast", { count: selectedIds.length, defaultValue: "Archived {{count}} cases" }));
      onClear();
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-40 bg-foreground text-background rounded-full shadow-2xl border border-border/30 px-2 py-1.5 flex items-center gap-1 animate-in slide-in-from-bottom-4"
      style={{ bottom: "calc(88px + env(safe-area-inset-bottom))" }}
    >
      <button
        onClick={onClear}
        className="h-9 w-9 rounded-full hover:bg-background/10 flex items-center justify-center"
        aria-label={t("common.cancel")}
      >
        <X className="h-4 w-4" />
      </button>
      <span className="text-sm font-semibold px-2 tabular-nums">
        {t("cases.bulk.selected", { count: selectedIds.length, defaultValue: "{{count}} selected" })}
      </span>
      <button
        onClick={archiveAll}
        disabled={change.isPending}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-background text-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50"
      >
        {change.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
        {t("cases.bulk.archive", { defaultValue: "Archive" })}
      </button>
    </div>
  );
}