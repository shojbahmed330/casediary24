import type { ReactNode } from "react";

/** Wraps a route's main content with a subtle enter animation. */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="cd-page-enter">{children}</div>;
}