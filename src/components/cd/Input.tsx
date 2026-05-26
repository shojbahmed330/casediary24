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
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-[13px] font-medium text-foreground mb-1.5">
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
              "w-full h-12 rounded-xl border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition-all",
              "focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-ring",
              leadingIcon && "pl-10",
              trailingIcon && "pr-10",
              error ? "border-destructive" : "border-border",
              className,
            )}
            {...props}
          />
          {trailingIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {trailingIcon}
            </div>
          )}
        </div>
        {error ? (
          <p className="mt-1 text-xs text-destructive">{error}</p>
        ) : helper ? (
          <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";