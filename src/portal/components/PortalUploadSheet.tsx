import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, Image as ImageIcon, FileText, Check, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePortalUpload } from "../hooks/usePortal";

const CATEGORIES = [
  { id: "identity", icon: "🪪", labelKey: "portal.upload.cat.identity" },
  { id: "property", icon: "📜", labelKey: "portal.upload.cat.property" },
  { id: "court", icon: "⚖️", labelKey: "portal.upload.cat.court" },
  { id: "financial", icon: "💰", labelKey: "portal.upload.cat.financial" },
  { id: "agreement", icon: "📋", labelKey: "portal.upload.cat.agreement" },
  { id: "other", icon: "📁", labelKey: "portal.upload.cat.other" },
];

export function PortalUploadSheet({ caseId, onClose }: { caseId?: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { upload, progress, isSuccess, reset } = usePortalUpload();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [file, setFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");
  const [category, setCategory] = useState<string>("other");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = (f: File | null) => {
    if (!f) return;
    setFile(f);
    if (f.type.startsWith("image/")) setPreviewUrl(URL.createObjectURL(f));
    setStep(2);
  };

  const handleUpload = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await upload({ file, documentName: docName || file.name, category, caseId });
      setStep(4);
    } catch (e: any) {
      setError(e?.message ?? t("portal.upload.error"));
    } finally {
      setBusy(false);
    }
  };

  const resetAll = () => {
    setStep(1);
    setFile(null);
    setDocName("");
    setCategory("other");
    setPreviewUrl(null);
    setError(null);
    reset();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white">
      <header className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
        <h2 className="text-base font-semibold text-[#1B3A6B]">{t("portal.upload.title")}</h2>
        <button onClick={onClose} aria-label={t("common.cancel")} className="h-11 w-11 flex items-center justify-center">
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        {step === 1 && (
          <div className="flex flex-col gap-3">
            <p className="mb-2 text-sm text-slate-600">{t("portal.upload.chooseMethod")}</p>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            <input ref={galleryRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            <input ref={fileRef} type="file" accept=".pdf,image/*,.doc,.docx" hidden onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            <button onClick={() => cameraRef.current?.click()} className="flex h-20 items-center gap-4 rounded-2xl border-2 border-[#1B3A6B] px-4 text-left text-[#1B3A6B]">
              <Camera className="h-7 w-7" /><span className="text-lg font-medium">{t("portal.upload.camera")}</span>
            </button>
            <button onClick={() => galleryRef.current?.click()} className="flex h-20 items-center gap-4 rounded-2xl border-2 border-[#1B3A6B] px-4 text-left text-[#1B3A6B]">
              <ImageIcon className="h-7 w-7" /><span className="text-lg font-medium">{t("portal.upload.gallery")}</span>
            </button>
            <button onClick={() => fileRef.current?.click()} className="flex h-20 items-center gap-4 rounded-2xl border-2 border-[#1B3A6B] px-4 text-left text-[#1B3A6B]">
              <FileText className="h-7 w-7" /><span className="text-lg font-medium">{t("portal.upload.file")}</span>
            </button>
          </div>
        )}

        {step === 2 && file && (
          <div className="flex flex-col gap-4">
            <div className="flex justify-center">
              {previewUrl ? (
                <img src={previewUrl} alt="preview" className="max-h-64 rounded-xl border" />
              ) : (
                <div className="flex h-32 w-full items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <FileText className="mr-2 h-6 w-6" /> {file.name}
                </div>
              )}
            </div>
            <label className="text-sm font-medium">{t("portal.upload.nameLabel")}</label>
            <Input
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder={t("portal.upload.namePlaceholder")}
              className="h-12 text-base"
            />
            <Button onClick={() => setStep(3)} className="h-12 bg-[#C9A84C] text-white">
              {t("common.next")}
            </Button>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium">{t("portal.upload.categoryLabel")}</p>
            <div className="grid grid-cols-2 gap-3">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 ${
                    category === c.id ? "border-[#1B3A6B] bg-[#1B3A6B]/5" : "border-slate-200"
                  }`}
                >
                  <span className="text-3xl">{c.icon}</span>
                  <span className="text-sm">{t(c.labelKey)}</span>
                  {category === c.id && <Check className="h-4 w-4 text-[#1B3A6B]" />}
                </button>
              ))}
            </div>
            <div className="mt-2 rounded-xl border border-[#C9A84C] bg-[#C9A84C]/10 p-3 text-sm text-slate-700">
              ⚠️ {t("portal.upload.lawyerWillSee")}
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button onClick={handleUpload} disabled={busy} className="h-14 bg-[#C9A84C] text-white text-base">
              {busy ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("portal.upload.uploading", { p: progress })}
                </span>
              ) : (
                t("portal.upload.uploadBtn")
              )}
            </Button>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check className="h-10 w-10" />
            </div>
            <h3 className="text-lg font-semibold">{t("portal.upload.success")}</h3>
            <p className="text-sm text-slate-600">{t("portal.upload.successDesc")}</p>
            <div className="flex w-full flex-col gap-2 pt-4">
              <Button onClick={resetAll} variant="outline" className="h-12">{t("portal.upload.uploadMore")}</Button>
              <Button onClick={onClose} className="h-12 bg-[#1B3A6B] text-white">{t("common.actions.complete")}</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}