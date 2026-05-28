import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SettingsCard({
  title,
  description,
  children,
  className,
  tone = "default",
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  tone?: "default" | "danger" | "gold";
}) {
  const toneCls = {
    default: "bg-card",
    danger: "bg-red-50 border border-red-200",
    gold: "bg-[#FAF6E8] border border-[#C9A84C]/40",
  }[tone];
  return (
    <section className={cn("rounded-xl shadow-[var(--shadow-card)] p-4 md:p-5", toneCls, className)}>
      {(title || description) && (
        <header className="mb-4">
          {title && <h3 className="text-base font-semibold text-foreground">{title}</h3>}
          {description && <p className="text-xs text-text-secondary mt-1 leading-relaxed">{description}</p>}
        </header>
      )}
      {children}
    </section>
  );
}