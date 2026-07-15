import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAIDrafts } from "@/hooks/useAI";
import { showSuccessToast } from "@/utils/showToast";

interface Props {
  open: boolean;
  onClose: () => void;
  content: string;
  conversationId?: string | null;
  caseId?: string | null;
  clientId?: string | null;
}

export function SaveDraftSheet({ open, onClose, content, conversationId, caseId, clientId }: Props) {
  const { t } = useTranslation();
  const { saveDraft } = useAIDrafts();
  const [title, setTitle] = useState(`AI Draft — ${new Date().toLocaleDateString()}`);
  const [draftType, setDraftType] = useState("general");
  const [saveDoc, setSaveDoc] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDraft({
        title,
        content,
        draft_type: draftType,
        conversation_id: conversationId,
        case_id: caseId,
        client_id: clientId,
        saveAsDocument: saveDoc,
      });
      showSuccessToast(t("ai.feedback.draftSaved"));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("ai.draft.saveTitle")}</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label>{t("ai.draft.titleLabel")}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label>{t("ai.draft.typeLabel")}</Label>
            <Input value={draftType} onChange={(e) => setDraftType(e.target.value)} placeholder={t("ai.saveDraft.typePlaceholder", "Power of attorney / Notice ...")} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={saveDoc} onChange={(e) => setSaveDoc(e.target.checked)} className="h-4 w-4" />
            {t("ai.draft.saveAsDocument")}
          </label>
          <div className="rounded-lg border bg-muted/30 p-3 text-xs max-h-40 overflow-y-auto whitespace-pre-wrap">
            {content.slice(0, 600)}{content.length > 600 ? "…" : ""}
          </div>
          <Button onClick={handleSave} disabled={saving || !title.trim()} className="w-full min-h-[44px]">
            {t("ai.draft.save")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}