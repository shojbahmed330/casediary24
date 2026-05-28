import i18n from "@/i18n";
import { supabase } from "@/lib/supabase";
import { showErrorToast } from "@/utils/showToast";

type AnyErr = { message?: string; code?: string; status?: number } | null | undefined;

/** Translate Supabase / network errors to localized friendly messages. */
export function parseSupabaseError(error: AnyErr): string {
  const t = i18n.t.bind(i18n);
  if (!error) return t("common.feedback.error", { defaultValue: "Something went wrong" });

  const msg = error.message || "";

  if (msg.includes("Failed to fetch") || msg.includes("NetworkError") || msg.toLowerCase().includes("fetch")) {
    return t("error.network.fetch");
  }
  if (msg.includes("JWT") || msg.includes("token is expired") || error.status === 401) {
    return t("error.auth.expired");
  }
  if (error.code === "23505") return t("error.db.duplicate");
  if (error.code === "42501") return t("error.db.permission");
  if (error.code === "PGRST116") return t("error.db.notFound");

  return msg || t("common.feedback.error", { defaultValue: "Something went wrong" });
}

/** Standard onError for mutation hooks. Toasts + auto-logout on JWT expiry. */
export function handleMutationError(error: AnyErr) {
  const friendly = parseSupabaseError(error);
  showErrorToast(friendly);
  if (error?.message?.includes("JWT") || error?.status === 401) {
    void supabase.auth.signOut().finally(() => {
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    });
  }
}