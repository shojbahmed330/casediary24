import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  ScriptOnce,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/error/ErrorBoundary";
import { ImpersonationBanner } from "@/components/superadmin/ImpersonationBanner";
import { TrialBanner } from "@/components/settings/TrialBanner";
import { registerProductionSW } from "@/utils/registerSW";
import "@/i18n";

function NotFoundComponent() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("errors.notFoundTitle", "Page not found")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("errors.notFoundBody", "The page you're looking for doesn't exist or has been moved.")}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("errors.goHome", "Go home")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("errors.pageDidntLoadTitle", "This page didn't load")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("errors.pageDidntLoadBody", "Something went wrong on our end. You can try refreshing or head back home.")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("errors.tryAgain", "Try again")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t("errors.goHome", "Go home")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "CaseDiary" },
      { name: "description", content: "Complete case management software for lawyers." },
      { name: "theme-color", content: "#1B3A6B" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "CaseDiary" },
      { name: "mobile-web-app-capable", content: "yes" },
      { property: "og:title", content: "CaseDiary" },
      { property: "og:description", content: "Complete case management software for lawyers." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/og-image.png" },
      { property: "og:site_name", content: "CaseDiary" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "CaseDiary" },
      { name: "twitter:description", content: "Complete case management software for lawyers." },
      { name: "twitter:image", content: "/og-image.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", href: "/icons/icon-192.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icons/icon-192.png" },
      { rel: "apple-touch-icon", sizes: "152x152", href: "/icons/icon-152.png" },
      { rel: "dns-prefetch", href: "https://jkvsclmllkxpzpcvmhyt.supabase.co" },
      { rel: "preconnect", href: "https://jkvsclmllkxpzpcvmhyt.supabase.co", crossOrigin: "anonymous" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Pre-hydration: apply saved language + direction immediately from cookie /
            localStorage so the very first paint uses the user's language,
            without an English flash. Also stashes the value on globalThis so
            i18n's resolver picks it up before hydration reads any strings. */}
        <ScriptOnce>{`
(function(){try{
  var codes=["en","bn","hi","es","fa","de"];
  var rtl={fa:1,ar:1,he:1,ur:1};
  function ck(n){var m=document.cookie.match(new RegExp("(?:^|; )"+n+"=([^;]*)"));return m?decodeURIComponent(m[1]):null;}
  // MUST mirror server-side detection exactly (src/server.ts detectLangFromRequest):
  // cookie -> "bn". Do NOT read localStorage OR navigator.language here —
  // navigator.language and the browser's accept-language header can differ
  // (headless browsers, proxies, missing header), and any divergence causes
  // a hydration mismatch that remounts the tree and kills first-click
  // interactivity. localStorage / navigator preferences are reconciled
  // post-hydration in RootComponent.
  var l=ck("casediary_lang");
  if(!l||codes.indexOf(l)<0)l="bn";
  document.documentElement.lang=l;
  document.documentElement.dir=rtl[l]?"rtl":"ltr";
  window.__CD_LANG__=l;
}catch(e){}})();
        `}</ScriptOnce>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { i18n } = useTranslation();

  useEffect(() => { registerProductionSW(); }, []);

  // Post-hydration language reconciliation. SSR + first paint use the
  // cookie-only value (see ScriptOnce above) so hydration matches. Once
  // hydrated, prefer localStorage (a user's explicit past choice on this
  // device) and write the cookie so the next SSR is already in sync — no
  // second reconciliation needed on subsequent loads.
  useEffect(() => {
    try {
      const CODES = ["en", "bn", "hi", "es", "fa", "de"];
      // Only reconcile from an EXPLICIT past choice (localStorage). Do not
      // infer from navigator.language — it can differ from the browser's
      // accept-language header and cause an SSR/CSR text mismatch that
      // remounts the tree and kills first-click interactivity. First-time
      // visitors stay on the server default (bn — Bangladesh); the user
      // switches via the LanguageSwitcher, which persists both cookie and
      // localStorage, so subsequent SSRs are already in sync.
      const stored = window.localStorage.getItem("casediary_lang");
      if (stored && CODES.includes(stored) && stored !== i18n.language) {
        void i18n.changeLanguage(stored);
      } else if (i18n.language) {
        document.cookie = `casediary_lang=${encodeURIComponent(i18n.language)}; path=/; max-age=31536000; samesite=lax`;
      }
    } catch { /* ignore */ }
    // Run once after mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync <html lang> and dir for Persian (RTL). Runs on locale change.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const lng = i18n.language || "en";
    const isRTL = lng.startsWith("fa") || lng.startsWith("ar") || lng.startsWith("he") || lng.startsWith("ur");
    document.documentElement.lang = lng;
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
  }, [i18n.language]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ErrorBoundary>
          <div className="min-h-screen flex flex-col">
            <ImpersonationBanner />
            <TrialBanner />
            <div className="flex-1 flex flex-col">
              <Outlet />
            </div>
          </div>
        </ErrorBoundary>
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
