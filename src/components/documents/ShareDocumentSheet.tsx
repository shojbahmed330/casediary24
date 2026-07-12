import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Copy, Link2, MessageCircle, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { useCreateShare, useRevokeShare, buildShareUrl } from "@/hooks/useShares";

const EXPIRY_OPTIONS = [
  { d: 1, key: "expiry1d" },
  { d: 3, key: "expiry3d" },
  { d: 7, key: "expiry7d" },
  { d: 30, key: "expiry30d" },
  { d: null as number | null, key: "unlimited" },
];

export function ShareDocumentSheet({
  open, onOpenChange, doc,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  doc: any | null;
}) {
  const { t } = useTranslation();
  const create = useCreateShare();
  const revoke = useRevokeShare();
  const [days, setDays] = useState<number | null>(7);
  const [token, setToken] = useState<string | null>(doc?.share_token ?? null);

  if (!doc) return null;
  const url = token ? buildShareUrl(token) : "";

  const onCreate = async () => {
    try {
      const r = await create.mutateAsync({ id: doc.id, expiresInDays: days });
      setToken(r.token);
      toast.success(t("documents.share.copied"));
    } catch (e: any) { toast.error(e.message); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success(t("documents.share.copied")); }
    catch { toast.error(t("common.toast.copyFailed")); }
  };
  const onRevoke = async () => {
    await revoke.mutateAsync(doc.id);
    setToken(null);
    toast.success(t("common.toast.ok"));
  };
  const waText = encodeURIComponent(
    t("documents.share.waMessage", {
      client: doc.clients?.full_name ?? "",
      name: doc.file_name, url,
      expiry: days ? `${days}d` : "—",
    }),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl p-0 max-h-[88vh] overflow-y-auto">
        <SheetHeader className="px-4 py-3 border-b">
          <SheetTitle>{t("documents.share.title")}</SheetTitle>
        </SheetHeader>
        <div className="p-4 space-y-4">
          <p className="text-sm font-medium truncate">{doc.file_name}</p>

          {!token ? (
            <>
              <div>
                <p className="text-[13px] font-medium mb-1.5">{t("documents.share.expiry")}</p>
                <div className="flex flex-wrap gap-2">
                  {EXPIRY_OPTIONS.map((o) => (
                    <button key={o.key} onClick={() => setDays(o.d)}
                      className={`h-9 px-3 rounded-full text-sm border ${days === o.d
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card border-border"}`}>
                      {t(`documents.share.${o.key}`)}
                    </button>
                  ))}
                </div>
              </div>
              <Button fullWidth onClick={onCreate} loading={create.isPending}>
                <Link2 className="h-4 w-4" />{t("documents.share.create")}
              </Button>
            </>
          ) : (
            <>
              <div className="bg-secondary/40 rounded-xl p-3 text-xs break-all">{url}</div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={copy}>
                  <Copy className="h-4 w-4" />{t("documents.share.copy")}
                </Button>
                <a href={`https://wa.me/?text=${waText}`} target="_blank" rel="noopener">
                  <Button variant="secondary" fullWidth>
                    <MessageCircle className="h-4 w-4" />{t("documents.share.whatsapp")}
                  </Button>
                </a>
              </div>
              <Button variant="danger" fullWidth onClick={onRevoke} loading={revoke.isPending}>
                <Trash2 className="h-4 w-4" />{t("documents.share.revoke")}
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}