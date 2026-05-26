import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download, ExternalLink, FileText, ShieldAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/cd/Button";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { humanFileSize } from "@/hooks/useDocuments";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import i18n from "@/i18n";

export const Route = createFileRoute("/shared/$token")({
  head: () => ({ meta: [{ title: i18n.t("documents.share.publicTitle") }] }),
  component: SharedDocPage,
});

function SharedDocPage() {
  const { token } = Route.useParams();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [doc, setDoc] = useState<any | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_shared_document", { p_token: token });
        if (error) throw error;
        const row = (data ?? [])[0];
        if (!row) { if (alive) setErr("expired"); return; }
        if (!alive) return;
        setDoc(row);
        const { data: signed, error: sErr } = await supabase.storage
          .from("client-documents")
          .createSignedUrl(row.file_path, 3600);
        if (sErr) throw sErr;
        if (alive) setUrl(signed.signedUrl);
      } catch (e: any) {
        if (alive) setErr(e.message ?? "error");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [token]);

  const type = (doc?.file_type ?? "") as string;
  const isImage = type.startsWith("image/");
  const isPdf = type === "application/pdf" || /\.pdf$/i.test(doc?.file_name ?? "");

  return (
    <div className="min-h-screen bg-background flex flex-col" dir={i18n.language === "fa" ? "rtl" : "ltr"}>
      <header className="border-b bg-card px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold">
            C
          </div>
          <span className="font-semibold text-foreground">CaseDiary</span>
        </div>
        <LanguageSwitcher />
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center"><LoadingSpinner /></div>
        ) : err || !doc ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
            <ShieldAlert className="h-10 w-10 text-destructive" />
            <p className="text-sm text-text-secondary">{t("documents.share.expired")}</p>
          </div>
        ) : (
          <>
            <div className="bg-card border rounded-xl p-4 mb-3">
              <div className="flex items-start gap-3">
                <FileText className="h-7 w-7 text-primary" />
                <div className="flex-1 min-w-0">
                  <h1 className="font-semibold text-foreground truncate">{doc.file_name}</h1>
                  <p className="text-[12px] text-text-secondary mt-0.5">
                    {humanFileSize(doc.file_size ?? 0)}
                    {doc.firm_name ? ` · ${doc.firm_name}` : ""}
                  </p>
                  {doc.description && <p className="text-xs mt-1.5">{doc.description}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3">
                {url && (
                  <a href={url} target="_blank" rel="noopener">
                    <Button variant="secondary" fullWidth>
                      <ExternalLink className="h-4 w-4" />{t("documents.share.viewBtn")}
                    </Button>
                  </a>
                )}
                {url && (
                  <a href={url} download={doc.file_name}>
                    <Button fullWidth>
                      <Download className="h-4 w-4" />{t("documents.share.downloadBtn")}
                    </Button>
                  </a>
                )}
              </div>
            </div>

            <div className="flex-1 bg-muted/30 rounded-xl overflow-hidden min-h-[60vh]">
              {url && isImage && <img src={url} alt={doc.file_name} className="max-w-full mx-auto" />}
              {url && isPdf && <iframe src={url} title={doc.file_name} className="w-full h-full min-h-[70vh]" />}
              {url && !isImage && !isPdf && (
                <div className="h-full flex items-center justify-center text-sm text-text-secondary p-6 text-center">
                  {t("documents.viewer.cannotPreview")}
                </div>
              )}
            </div>

            <p className="text-center text-[11px] text-text-secondary mt-3">
              {t("documents.shared.watermark")}
            </p>
          </>
        )}
      </main>
    </div>
  );
}