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
      <div className="flex min-h-[50vh] w-full items-center justify-center p-8">
        <Loader2 className={cn("h-8 w-8 animate-spin text-primary", className)} />
      </div>
    );
  }
  return <Loader2 className={cn("h-5 w-5 animate-spin text-primary", className)} />;
}
