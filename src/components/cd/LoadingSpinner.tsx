import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Spinner — inline or full-page overlay. */
export function LoadingSpinner({
  fullPage,
  className,
}: {
  fullPage?: boolean;
  className?: string;
}) {
  if (fullPage) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  return <Loader2 className={cn("h-5 w-5 animate-spin text-primary", className)} />;
}