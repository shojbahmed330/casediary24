import type { ReactNode, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  action?: ReactNode;
}

/** White surface card with optional header. */
export function Card({ title, action, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "bg-card rounded-xl shadow-[var(--shadow-card)] p-4 md:p-5",
        className,
      )}
      {...props}
    >
      {(title || action) && (
        <div className="flex items-center justify-between mb-3">
          {title && <h3 className="text-lg font-semibold text-foreground">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}