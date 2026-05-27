import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileText, MoreVertical, Trash2, CheckCircle2 } from "lucide-react";
import { useAIDrafts } from "@/hooks/useAI";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import i18n from "@/i18n";

export const Route = createFileRoute("/_authenticated/ai-assistant/drafts")({
  head: () => ({ meta: [{ title: i18n.t("ai.drafts.title") }] }),
  component: DraftsPage,
});

function DraftsPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<"all" | "draft" | "approved" | "used">("all");
  const { drafts, isLoading, updateDraftStatus, deleteDraft } = useAIDrafts(filter);

  const tabs: Array<{ key: typeof filter; label: string }> = [
    { key: "all", label: t("common.misc.all", "All") },
    { key: "draft", label: t("ai.drafts.pending") },
    { key: "approved", label: t("ai.drafts.approved") },
    { key: "used", label: t("ai.drafts.used") },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 p-3 border-b">
        <Link to="/ai-assistant" className="p-2 -ml-2"><ArrowLeft className="h-4 w-4" /></Link>
        <h1 className="text-base font-semibold flex items-center gap-2">
          <FileText className="h-4 w-4 text-accent" /> {t("ai.drafts.title")}
        </h1>
      </div>

      <div className="flex gap-2 px-3 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`shrink-0 min-h-[40px] px-4 rounded-full text-sm ${
              filter === tab.key ? "bg-primary text-primary-foreground" : "bg-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-2 px-3 pb-6">
        {isLoading && <div className="text-sm text-text-secondary p-4">{t("common.loading", "Loading...")}</div>}
        {!isLoading && drafts.length === 0 && (
          <div className="text-center text-sm text-text-secondary py-12">{t("ai.drafts.empty")}</div>
        )}
        {drafts.map((d: any) => (
          <div key={d.id} className="bg-card border rounded-xl p-3">
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate">{d.title}</span>
                  <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded ${
                    d.status === "approved" ? "bg-green-100 text-green-700"
                    : d.status === "used" ? "bg-blue-100 text-blue-700"
                    : "bg-amber-100 text-amber-700"
                  }`}>{d.status}</span>
                </div>
                <p className="text-xs text-text-secondary line-clamp-2 mt-1">{d.content.slice(0, 160)}</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {new Date(d.created_at).toLocaleDateString()} · {d.draft_type}
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9"><MoreVertical className="h-4 w-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => updateDraftStatus({ id: d.id, status: "approved" })}>
                    <CheckCircle2 className="h-4 w-4 mr-2" /> {t("ai.draft.approve")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => updateDraftStatus({ id: d.id, status: "used" })}>
                    {t("ai.draft.use")}
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive" onClick={() => deleteDraft(d.id)}>
                    <Trash2 className="h-4 w-4 mr-2" /> {t("common.actions.delete", "Delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}