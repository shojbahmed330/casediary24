import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "accent" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
}

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-light active:bg-primary-dark",
  secondary: "bg-card text-primary border border-primary hover:bg-secondary",
  accent: "bg-accent text-accent-foreground hover:bg-accent-light",
  ghost: "bg-transparent text-primary hover:bg-secondary",
  danger: "bg-destructive text-destructive-foreground hover:opacity-90",
  outline: "bg-transparent text-card border border-card/40 hover:bg-card/10",
};

const sizes: Record<Size, string> = {
  // Phase 1 — minimum 48px hit target on md/lg for mobile comfort
  sm: "h-10 px-3 text-[15px]",
  md: "h-12 px-4 text-[15px]",
  lg: "h-[52px] px-6 text-base",
};

/** Reusable Button — touch-friendly (44px+), supports loading & variants. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, fullWidth, className, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          variants[variant],
          sizes[size],
          fullWidth && "w-full",
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";