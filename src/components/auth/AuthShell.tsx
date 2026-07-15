import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Scale } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

/** Shared layout: navy top + white card with rounded top corners. */
export function AuthShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen flex flex-col bg-card">
      <div className="bg-gradient-to-br from-primary to-primary-dark text-white pt-12 pb-16 px-6 text-center relative">
        <div className="absolute top-3 right-3"><LanguageSwitcher compact /></div>
        <Link to="/" className="inline-flex items-center gap-2">
          <Scale className="h-7 w-7 text-accent" />
          <span className="font-bold text-2xl">
            Case<span className="text-accent">Diary</span>
          </span>
        </Link>
        <p className="text-white/70 text-sm mt-2">{t("auth.tagline", "Your digital legal assistant")}</p>
      </div>
      <div className="flex-1 -mt-5 bg-card rounded-t-[20px] px-5 pt-6 pb-10 shadow-[var(--shadow-modal)]">
        <div className="max-w-md mx-auto">{children}</div>
      </div>
    </div>
  );
}

export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();
  const score = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const labels = [
    "",
    t("auth.passwordStrength.veryWeak", "Very weak"),
    t("auth.passwordStrength.weak", "Weak"),
    t("auth.passwordStrength.good", "Good"),
    t("auth.passwordStrength.strong", "Strong"),
  ];
  const colors = ["bg-border", "bg-destructive", "bg-warning", "bg-accent", "bg-success"];
  return (
    <div className="mt-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full ${i <= score ? colors[score] : "bg-border"}`}
          />
        ))}
      </div>
      {password && (
        <p className="text-[11px] text-text-secondary mt-1">{labels[score]}</p>
      )}
    </div>
  );
}

export function GoogleButton({ onClick, loading }: { onClick: () => void; loading?: boolean }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="w-full h-11 rounded-lg border border-border bg-card flex items-center justify-center gap-2 text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-50"
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.2 29.3 35 24 35c-6.1 0-11-4.9-11-11s4.9-11 11-11c2.8 0 5.4 1 7.4 2.8l5.7-5.7C33.5 7.1 28.9 5 24 5 13.5 5 5 13.5 5 24s8.5 19 19 19 19-8.5 19-19c0-1.2-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c2.8 0 5.4 1 7.4 2.8l5.7-5.7C33.5 7.1 28.9 5 24 5 16.3 5 9.7 9.4 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 43c4.8 0 9.2-1.8 12.5-4.8l-5.8-4.9C28.8 34.6 26.5 35 24 35c-5.3 0-9.7-2.8-11.3-7l-6.5 5C9.6 38.6 16.2 43 24 43z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.3l5.8 4.9C40.9 35 43 30 43 24c0-1.2-.1-2.4-.4-3.5z" />
      </svg>
      {t("auth.googleLogin", { defaultValue: "Continue with Google" })}
    </button>
  );
}