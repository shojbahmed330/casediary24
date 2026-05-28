import React from "react";
import { AlertCircle, RotateCw } from "lucide-react";

interface State { hasError: boolean; error: Error | null }

/**
 * Lightweight per-widget boundary. When one dashboard widget throws, only
 * that card shows a small "couldn't load" fallback — the rest of the page
 * keeps working.
 */
export class WidgetBoundary extends React.Component<
  { name?: string; children: React.ReactNode },
  State
> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error) {
    if (import.meta.env.DEV) console.error(`[Widget:${this.props.name ?? "?"}]`, error);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3 text-sm">
        <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
        <span className="flex-1 text-muted-foreground">
          {this.props.name ?? "Widget"} couldn't load.
        </span>
        <button
          onClick={this.reset}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary"
        >
          <RotateCw className="h-3 w-3" /> Retry
        </button>
      </div>
    );
  }
}