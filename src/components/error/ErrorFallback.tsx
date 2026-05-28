import { useTranslation } from "react-i18next";
import { Scale, AlertTriangle } from "lucide-react";

interface Props { error: Error | null; onReset: () => void; }

export function ErrorFallback({ error, onReset }: Props) {
  const { t } = useTranslation();
  const isDev = import.meta.env.DEV;
  return (
    <div className="min-h-dvh flex items-center justify-center bg-background px-4 py-10">
      <div className="max-w-md w-full text-center">
        <div className="relative mx-auto mb-6 w-20 h-20 cd-shake-once">
          <div className="absolute inset-0 rounded-3xl flex items-center justify-center" style={{ background: "#1B3A6B", color: "#C9A84C" }}>
            <Scale className="w-10 h-10" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center border-4 border-background">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <h1 className="text-xl font-bold text-foreground mb-2">{t("error.boundary.title")}</h1>
        <p className="text-sm text-muted-foreground mb-6">{t("error.boundary.subtitle")}</p>
        {isDev && error?.message && (
          <details className="mb-6 text-left rounded-lg border border-border bg-muted p-3 text-xs">
            <summary className="cursor-pointer font-medium">{t("error.boundary.details")}</summary>
            <pre className="mt-2 whitespace-pre-wrap break-words text-red-600">{error.message}</pre>
          </details>
        )}
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <button
            onClick={onReset}
            className="min-h-[44px] px-5 rounded-xl font-semibold text-white active:scale-[0.98] transition"
            style={{ background: "#1B3A6B" }}
          >
            {t("error.boundary.retry")}
          </button>
          <button
            onClick={() => { window.location.href = "/dashboard"; }}
            className="min-h-[44px] px-5 rounded-xl font-medium text-foreground border border-border active:scale-[0.98] transition"
          >
            {t("error.boundary.home")}
          </button>
        </div>
      </div>
    </div>
  );
}