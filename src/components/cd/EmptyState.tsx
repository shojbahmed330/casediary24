import type { ReactNode } from "react";

/**
 * Simple, warm empty state — two short lines ("কী নাই" + "কী করবে")
 * with one prominent action. Action is full-width on mobile so it's
 * always thumb-reachable.
 */
export function EmptyState({
  icon,
  title,
  description,
  hint,
  action,
}: {
  icon: ReactNode;
  title: string;
  /** First line — what's missing / current state */
  description?: string;
  /** Second line — plain-language "what to do next" hint */
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-5">
      <div className="w-20 h-20 rounded-2xl bg-primary-soft flex items-center justify-center text-primary mb-4 [&_svg]:h-9 [&_svg]:w-9">
        {icon}
      </div>
      <h3 className="text-[17px] font-semibold text-foreground leading-tight">{title}</h3>
      {description && (
        <p className="text-[14px] text-text-secondary mt-2 max-w-sm leading-relaxed">{description}</p>
      )}
      {hint && (
        <p className="text-[13px] text-text-secondary/80 mt-1 max-w-sm leading-relaxed">
          {hint}
        </p>
      )}
      {action && (
        <div className="mt-6 w-full max-w-xs [&_button]:w-full [&_a]:w-full">
          {action}
        </div>
      )}
    </div>
  );
}