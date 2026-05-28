import i18n from "@/i18n";

const t = (k: string, opts?: Record<string, unknown>) => i18n.t(k, opts);

export type Validator = (value: unknown) => string | null;

export const validators = {
  required: (value: unknown): string | null =>
    !value || (typeof value === "string" && !value.trim()) ? t("common.validation.required") : null,

  phone: (value: unknown): string | null => {
    const s = String(value ?? "").replace(/\s/g, "");
    if (!s) return null;
    return /^01[3-9]\d{8}$/.test(s) ? null : t("common.validation.phone");
  },

  email: (value: unknown): string | null => {
    const s = String(value ?? "");
    if (!s) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? null : t("common.validation.email");
  },

  minLength: (min: number) => (value: unknown): string | null => {
    const s = String(value ?? "");
    return s.length < min ? t("common.validation.minLength", { min }) : null;
  },

  nid: (value: unknown): string | null => {
    const s = String(value ?? "").replace(/\D/g, "");
    if (!s) return null;
    return [10, 13, 17].includes(s.length) ? null : t("common.validation.nid");
  },

  positiveNumber: (value: unknown): string | null => {
    const n = Number(value);
    return isNaN(n) || n <= 0 ? t("common.validation.positiveNumber") : null;
  },

  futureDate: (value: unknown): string | null => {
    const d = new Date(String(value ?? ""));
    return isNaN(d.getTime()) || d < new Date() ? t("common.validation.futureDate") : null;
  },
};

/** Run multiple validators; return first error or null. */
export function runValidators(value: unknown, list: Validator[]): string | null {
  for (const fn of list) {
    const err = fn(value);
    if (err) return err;
  }
  return null;
}