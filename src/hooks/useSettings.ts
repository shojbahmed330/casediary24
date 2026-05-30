import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

const FIRM_KEY = (firmId: string | null) => ["firm-settings", firmId];
const PROFILE_KEY = (firmId: string | null) => ["firm-profile", firmId];
const SUB_KEY = (firmId: string | null) => ["subscription", firmId];
const USAGE_KEY = (firmId: string | null) => ["firm-usage", firmId];

// ============================================================
// useFirmSettings
// ============================================================
export type FirmSettings = {
  id: string;
  firm_id: string;
  sms_provider: "ssl_wireless" | "twilio" | "custom" | null;
  sms_api_key: string | null;
  sms_sender_id: string | null;
  sms_account_sid: string | null;
  sms_from_number: string | null;
  sms_custom_url: string | null;
  sms_custom_template: Record<string, unknown> | null;
  sms_enabled: boolean;
  sms_court_template: string | null;
  sms_client_template: string | null;
  sms_invoice_template: string | null;
  auto_reminder_enabled: boolean;
  reminder_days_before: number[];
  reminder_morning_time: string;
  invoice_auto_number: boolean;
  invoice_due_days: number;
  vat_percent: number;
  portal_brand_color: string;
  portal_custom_message: string | null;
  portal_otp_expiry_minutes: number;
  portal_session_days: number;
  portal_allow_uploads: boolean;
  portal_allow_downloads: boolean;
  portal_show_invoices: boolean;
  portal_allow_messages: boolean;
  case_number_format: string;
  case_number_prefix: string | null;
  case_number_counter: number;
  auto_case_numbering: boolean;
  default_case_priority: string;
  default_fee_type: string;
  data_retention_months: number;
  theme: "light" | "dark" | "system";
};

export function useFirmSettings() {
  const { user } = useAuth();
  const firmId = user?.firm_id ?? null;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: FIRM_KEY(firmId),
    enabled: !!firmId,
    queryFn: async (): Promise<FirmSettings | null> => {
      const { data, error } = await supabase
        .from("firm_settings")
        .select("*")
        .eq("firm_id", firmId!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as FirmSettings) ?? null;
    },
  });

  const mutation = useMutation({
    mutationFn: async (patch: Partial<FirmSettings>) => {
      if (!firmId) throw new Error("no firm");
      const { error } = await supabase
        .from("firm_settings")
        .upsert({ firm_id: firmId, ...patch, updated_at: new Date().toISOString() }, { onConflict: "firm_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: FIRM_KEY(firmId) }),
  });

  return {
    settings: query.data,
    isLoading: query.isLoading,
    updateSettings: mutation.mutateAsync,
    saving: mutation.isPending,
  };
}

// ============================================================
// useFirmProfile
// ============================================================
export type FirmProfile = {
  id: string;
  name: string;
  primary_court: string | null;
  bar_council_id: string | null;
  office_address: string | null;
  office_phone: string | null;
  office_email: string | null;
  district: string | null;
  bar_association: string | null;
  website: string | null;
  practice_areas: string[];
  invite_code: string | null;
  logo_url: string | null;
};

export function useFirmProfile() {
  const { user } = useAuth();
  const firmId = user?.firm_id ?? null;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: PROFILE_KEY(firmId),
    enabled: !!firmId,
    queryFn: async (): Promise<FirmProfile | null> => {
      const { data, error } = await supabase
        .from("firm_profiles")
        .select("*")
        .eq("id", firmId!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as FirmProfile) ?? null;
    },
  });

  const updateFirm = useMutation({
    mutationFn: async (patch: Partial<FirmProfile>) => {
      if (!firmId) throw new Error("no firm");
      const { error } = await supabase
        .from("firm_profiles")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", firmId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROFILE_KEY(firmId) }),
  });

  const regenerateInvite = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("regenerate_firm_invite_code");
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROFILE_KEY(firmId) }),
  });

  return {
    firm: query.data,
    isLoading: query.isLoading,
    updateFirm: updateFirm.mutateAsync,
    regenerateInvite: regenerateInvite.mutateAsync,
    saving: updateFirm.isPending,
  };
}

// ============================================================
// useSubscription + usage
// ============================================================
export type Subscription = {
  id: string;
  firm_id: string;
  plan: "trial" | "solo" | "team" | "enterprise";
  status: "active" | "cancelled" | "expired" | "past_due";
  current_period_start: string | null;
  current_period_end: string | null;
  trial_end: string | null;
  max_users: number;
  max_cases: number;
  max_storage_gb: number;
  max_ai_messages_per_month: number;
  billing_email: string | null;
};

export type FirmUsage = {
  total_users: number;
  total_cases: number;
  total_clients: number;
  storage_used_bytes: number;
  voice_notes_count: number;
  ai_messages_this_month: number;
  trial_days_left: number;
};

function getTrialDaysLeftFromSubscription(subscription: Subscription | null | undefined) {
  if (!subscription?.trial_end) return 0;
  const trialEndTime = new Date(subscription.trial_end).getTime();
  if (!Number.isFinite(trialEndTime)) return 0;
  return Math.max(Math.ceil((trialEndTime - Date.now()) / 86_400_000), 0);
}

export function useSubscription() {
  const { user } = useAuth();
  const firmId = user?.firm_id ?? null;

  const subQuery = useQuery({
    queryKey: SUB_KEY(firmId),
    enabled: !!firmId,
    queryFn: async (): Promise<Subscription | null> => {
      const { data, error } = await supabase
        .from("subscriptions").select("*").eq("firm_id", firmId!).maybeSingle();
      if (error) throw error;
      return (data as unknown as Subscription) ?? null;
    },
  });

  const usageQuery = useQuery({
    queryKey: USAGE_KEY(firmId),
    enabled: !!firmId,
    queryFn: async (): Promise<FirmUsage | null> => {
      const { data, error } = await supabase.rpc("get_firm_usage", { p_firm_id: firmId });
      if (error) {
        console.warn("Unable to load firm usage; using subscription fallback.", error.message);
        return null;
      }
      return (data as unknown as FirmUsage) ?? null;
    },
    retry: false,
  });

  const sub = subQuery.data;
  const trialDaysLeft = usageQuery.data?.trial_days_left ?? getTrialDaysLeftFromSubscription(sub);
  const isPlanExpired = sub?.status === "expired" || (sub?.plan === "trial" && trialDaysLeft <= 0);

  return {
    subscription: sub,
    usage: usageQuery.data,
    trialDaysLeft,
    isPlanExpired,
    isLoading: subQuery.isLoading || usageQuery.isLoading,
  };
}

// ============================================================
// useUpdateProfile (user_profiles)
// ============================================================
export function useUpdateProfile() {
  const { user, refresh } = useAuth();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  const updateProfile = useCallback(
    async (patch: Record<string, unknown>) => {
      if (!user?.id) return;
      setSaving(true);
      try {
        const { error } = await supabase
          .from("user_profiles")
          .update({ ...patch, updated_at: new Date().toISOString() })
          .eq("id", user.id);
        if (error) throw error;
        await refresh();
        await qc.invalidateQueries({ queryKey: ["user-profile-extras", user.id] });
      } finally {
        setSaving(false);
      }
    },
    [user?.id, refresh, qc],
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!user?.id) return null;
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/avatar.${ext}`;
      const { error } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const url = `${data.publicUrl}?v=${Date.now()}`;
      await updateProfile({ avatar_url: url });
      return url;
    },
    [user?.id, updateProfile],
  );

  return { updateProfile, uploadAvatar, saving };
}

// ============================================================
// useChangePassword
// ============================================================
export function useChangePassword() {
  const [saving, setSaving] = useState(false);
  const changePassword = useCallback(async (newPassword: string) => {
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    } finally {
      setSaving(false);
    }
  }, []);
  return { changePassword, saving };
}

// ============================================================
// useUploadFirmLogo
// ============================================================
export function useUploadFirmLogo() {
  const { user } = useAuth();
  const firmId = user?.firm_id ?? null;
  const { updateFirm } = useFirmProfile();
  const [uploading, setUploading] = useState(false);

  const uploadLogo = useCallback(
    async (file: File) => {
      if (!firmId) return null;
      setUploading(true);
      try {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${firmId}/logo.${ext}`;
        const { error } = await supabase.storage
          .from("firm-assets")
          .upload(path, file, { upsert: true, contentType: file.type });
        if (error) throw error;
        const { data } = supabase.storage.from("firm-assets").getPublicUrl(path);
        const url = `${data.publicUrl}?v=${Date.now()}`;
        await updateFirm({ logo_url: url });
        return url;
      } finally {
        setUploading(false);
      }
    },
    [firmId, updateFirm],
  );

  return { uploadLogo, uploading };
}