import React from "react";
import { ErrorFallback } from "./ErrorFallback";

interface State { hasError: boolean; error: Error | null; }
interface Props { children: React.ReactNode; fallback?: (props: { error: Error | null; onReset: () => void }) => React.ReactNode; }

function isStaleDynamicImportError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /dynamically imported module|importing a module script failed|failed to fetch dynamically imported module/i.test(message);
}

/** Top-level React error boundary. Renders ErrorFallback when a child throws. */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (isStaleDynamicImportError(error) && typeof window !== "undefined") {
      const key = "casediary_chunk_reload_attempted";
      if (sessionStorage.getItem(key) !== "1") {
        sessionStorage.setItem(key, "1");
        window.location.reload();
        return;
      }
    }

    if (import.meta.env.DEV) {
      console.error("CaseDiary Error:", error, info);
    }
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback({ error: this.state.error, onReset: this.reset });
      return <ErrorFallback error={this.state.error} onReset={this.reset} />;
    }
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("casediary_chunk_reload_attempted");
    }
    return this.props.children;
  }
}