import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "active" | "pending" | "closed" | "urgent" | "new";

const styles: Record<BadgeVariant, string> = {
  active: "bg-success/15 text-success",
  pending: "bg-warning/15 text-warning",
  closed: "bg-muted text-text-secondary",
  urgent: "bg-destructive/15 text-destructive",
  new: "bg-primary/15 text-primary",
};

export function Badge({ variant = "new", children }: { variant?: BadgeVariant; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", styles[variant])}>
      {children}
    </span>
  );
}