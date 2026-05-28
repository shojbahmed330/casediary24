import { cn } from "@/lib/utils";

export type StatusTone =
  | "active" | "inProgress" | "pending" | "completed" | "paid" | "done"
  | "overdue" | "urgent" | "lost" | "cancelled" | "archived" | "won";

const map: Record<StatusTone, string> = {
  active:     "bg-[#DBEAFE] text-[#1D4ED8]",
  inProgress: "bg-[#DBEAFE] text-[#1D4ED8]",
  pending:    "bg-[#FEF3C7] text-[#B45309]",
  completed:  "bg-[#DCFCE7] text-[#166534]",
  paid:       "bg-[#DCFCE7] text-[#166534]",
  done:       "bg-[#DCFCE7] text-[#166534]",
  overdue:    "bg-[#FEE2E2] text-[#DC2626]",
  urgent:     "bg-[#FEE2E2] text-[#DC2626]",
  lost:       "bg-[#FEE2E2] text-[#DC2626]",
  cancelled:  "bg-[#F1F5F9] text-[#475569]",
  archived:   "bg-[#F1F5F9] text-[#475569]",
  won:        "bg-[#FEF9C3] text-[#92400E]",
};

/** Single consolidated status badge used across cases, tasks, invoices, hearings, clients. */
export function StatusBadge({
  tone,
  children,
  className,
  pulse,
}: {
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
  pulse?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap",
        map[tone],
        pulse && "cd-badge-pulse",
        className,
      )}
    >
      {children}
    </span>
  );
}