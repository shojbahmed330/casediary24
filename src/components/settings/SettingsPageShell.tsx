import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/cd/PageHeader";

export function SettingsPageShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className={`max-w-3xl mx-auto ${footer ? "pb-32" : "pb-12"}`}>
      <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-text-secondary mb-2 min-h-[44px]">
        <ChevronLeft className="w-4 h-4" /> {t("settings.back")}
      </Link>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="space-y-4">{children}</div>
      {footer && (
        <div className="fixed bottom-[80px] left-0 right-0 md:bottom-0 md:left-[260px] z-40 p-4 bg-background/95 backdrop-blur border-t border-border">
          <div className="max-w-3xl mx-auto">{footer}</div>
        </div>
      )}
    </div>
  );
}