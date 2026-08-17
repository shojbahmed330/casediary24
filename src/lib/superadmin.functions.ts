import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const SUPABASE_URL = "https://jkvsclmllkxpzpcvmhyt.supabase.co";

function getSupabaseAdmin() {
  const serviceKey = process.env.CASEDIARY_SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("CASEDIARY_SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// --- FIRMS ---

const ListFirmsInput = z.object({ 
  search: z.string().optional(),
  status: z.enum(["active", "suspended", "deleted"]).optional() 
});

export const listFirms = createServerFn({ method: "GET" })
  .validator((data: unknown) => ListFirmsInput.parse(data))
  .handler(async (ctx: any) => {
    const data = ctx.data as z.infer<typeof ListFirmsInput>;
    const admin = getSupabaseAdmin();
    let query = admin.from("firm_profiles").select(`
      *,
      user_count:user_profiles(count),
      case_count:cases(count)
    `);

    if (data.status) query = query.eq("status", data.status);
    if (data.search) query = query.ilike("name", `%${data.search}%`);

    const { data: firms, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return firms;
  });

const FirmIdInput = z.object({ firmId: z.string() });
const SuspendFirmInput = z.object({ firmId: z.string(), reason: z.string() });

export const suspendFirm = createServerFn({ method: "POST" })
  .validator((data: unknown) => SuspendFirmInput.parse(data))
  .handler(async (ctx: any) => {
    const data = ctx.data as z.infer<typeof SuspendFirmInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("firm_profiles")
      .update({ 
        status: "suspended", 
        suspended_at: new Date().toISOString(),
        suspended_reason: data.reason 
      })
      .eq("id", data.firmId);

    if (error) throw new Error(error.message);
    
    await admin.from("superadmin_audit_log").insert({
      action: "suspend_firm",
      target_type: "firm",
      target_id: data.firmId,
      metadata: { reason: data.reason }
    });

    return { success: true };
  });

export const activateFirm = createServerFn({ method: "POST" })
  .validator((data: unknown) => FirmIdInput.parse(data))
  .handler(async (ctx: any) => {
    const data = ctx.data as z.infer<typeof FirmIdInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("firm_profiles")
      .update({ 
        status: "active", 
        suspended_at: null,
        suspended_reason: null 
      })
      .eq("id", data.firmId);

    if (error) throw new Error(error.message);

    await admin.from("superadmin_audit_log").insert({
      action: "activate_firm",
      target_type: "firm",
      target_id: data.firmId
    });

    return { success: true };
  });

// --- USERS ---

const ListUsersInput = z.object({ 
  search: z.string().optional(), 
  firmId: z.string().optional() 
});

export const listUsers = createServerFn({ method: "GET" })
  .validator((data: unknown) => ListUsersInput.parse(data))
  .handler(async (ctx: any) => {
    const data = ctx.data as z.infer<typeof ListUsersInput>;
    const admin = getSupabaseAdmin();
    let query = admin.from("user_profiles").select("*, firm:firm_profiles(name)");

    if (data.firmId) query = query.eq("firm_id", data.firmId);
    if (data.search) query = query.or(`full_name.ilike.%${data.search}%,email.ilike.%${data.search}%`);

    const { data: users, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return users;
  });

const SetUserDisabledInput = z.object({ 
  userId: z.string(), 
  disabled: z.boolean(), 
  reason: z.string().optional() 
});

export const setUserDisabled = createServerFn({ method: "POST" })
  .validator((data: unknown) => SetUserDisabledInput.parse(data))
  .handler(async (ctx: any) => {
    const data = ctx.data as z.infer<typeof SetUserDisabledInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("user_profiles")
      .update({ 
        disabled: data.disabled,
        disabled_at: data.disabled ? new Date().toISOString() : null,
        disabled_reason: data.reason || null
      })
      .eq("id", data.userId);

    if (error) throw new Error(error.message);

    await admin.from("superadmin_audit_log").insert({
      action: data.disabled ? "disable_user" : "enable_user",
      target_type: "user",
      target_id: data.userId,
      metadata: { reason: data.reason }
    });

    return { success: true };
  });

// --- SUBSCRIPTIONS & REVENUE ---

const ListSubscriptionsInput = z.object({ 
  status: z.string().optional() 
});

export const listSubscriptions = createServerFn({ method: "GET" })
  .validator((data: unknown) => ListSubscriptionsInput.parse(data))
  .handler(async (ctx: any) => {
    const data = ctx.data as z.infer<typeof ListSubscriptionsInput>;
    const admin = getSupabaseAdmin();
    let query = admin.from("subscriptions").select("*, firm:firm_profiles(name)");
    if (data.status) query = query.eq("status", data.status);

    const { data: subs, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return subs;
  });

export const revenueAnalytics = createServerFn({ method: "GET" })
  .handler(async () => {
    const admin = getSupabaseAdmin();
    const { data: activeSubs, error } = await admin
      .from("subscriptions")
      .select("amount")
      .eq("status", "active");

    if (error) throw new Error(error.message);

    const mrr = (activeSubs || []).reduce((acc, sub) => acc + (Number(sub.amount) || 0), 0);
    
    return {
      mrr,
      arr: mrr * 12,
      active_subscriptions: activeSubs?.length || 0,
      timestamp: new Date().toISOString()
    };
  });

// --- COUPONS ---

export const listCoupons = createServerFn({ method: "GET" })
  .handler(async () => {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.from("coupons").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

const CreateCouponInput = z.object({
  code: z.string().min(3),
  discount_type: z.enum(["percent", "fixed"]),
  discount_value: z.number().positive(),
  max_redemptions: z.number().optional(),
  valid_until: z.string().optional()
});

export const createCoupon = createServerFn({ method: "POST" })
  .validator((data: unknown) => CreateCouponInput.parse(data))
  .handler(async (ctx: any) => {
    const data = ctx.data as z.infer<typeof CreateCouponInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin.from("coupons").insert({
      code: data.code.toUpperCase(),
      discount_type: data.discount_type,
      discount_value: data.discount_value,
      max_redemptions: data.max_redemptions,
      valid_until: data.valid_until
    });

    if (error) throw new Error(error.message);

    await admin.from("superadmin_audit_log").insert({
      action: "create_coupon",
      target_type: "coupon",
      target_id: data.code.toUpperCase()
    });

    return { success: true };
  });

// --- AUDIT ---

export const listAuditLogs = createServerFn({ method: "GET" })
  .handler(async () => {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("superadmin_audit_log")
      .select("*, admin:user_profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw new Error(error.message);
    return data;
  });
