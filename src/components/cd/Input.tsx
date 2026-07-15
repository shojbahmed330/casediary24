import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helper?: string;
  error?: string;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

/** Touch-friendly input (48px) with label, helper, and error states. */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, helper, error, leadingIcon, trailingIcon, className, id, ...props }, ref) => {
    const inputId = id || props.name;
    // Auto-derive mobile keyboard hints from `type` when the caller didn't set them.
    const t = props.type;
    const autoInputMode: InputProps["inputMode"] | undefined =
      props.inputMode ??
      (t === "tel"
        ? "tel"
        : t === "email"
        ? "email"
        : t === "url"
        ? "url"
        : t === "number"
        ? "decimal"
        : t === "search"
        ? "search"
        : undefined);
    const autoAutoComplete = props.autoComplete ??
      (t === "email" ? "email"
        : t === "tel" ? "tel"
        : t === "url" ? "url"
        : undefined);
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-[14px] font-semibold text-foreground mb-2">
            {label}
          </label>
        )}
        <div className="relative">
          {leadingIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {leadingIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={cn(
              // Phase 1 — 52px height, 16px font (iOS zoom prevention), softer radius
              "w-full h-[52px] rounded-xl border bg-card px-4 text-base text-foreground placeholder:text-muted-foreground transition-all",
              "focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-ring",
              leadingIcon && "pl-11",
              trailingIcon && "pr-11",
              error ? "border-destructive" : "border-border",
              className,
            )}
            {...props}
            inputMode={autoInputMode}
            autoComplete={autoAutoComplete}
          />
          {trailingIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {trailingIcon}
            </div>
          )}
        </div>
        {error ? (
          <p className="mt-1.5 text-[13px] font-medium text-destructive">{error}</p>
        ) : helper ? (
          <p className="mt-1.5 text-[13px] text-text-secondary">{helper}</p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";