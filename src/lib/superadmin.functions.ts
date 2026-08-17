import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const SUPABASE_URL = "https://jkvsclmllkxpzpcvmhyt.supabase.co";

function getSupabaseAdmin() {
  const serviceKey = process.env.CASEDIARY_SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("CASEDIARY_SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        'x-my-custom-header': 'superadmin',
      }
    }
  });
}


// --- FIRMS ---

const ListFirmsInput = z.object({ 
  search: z.string().optional(),
  status: z.enum(["active", "suspended", "deleted"]).optional() 
});

export const listFirms = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListFirmsInput.parse(data))
  .handler(async ({ data }: any) => {
    const typedData = data as z.infer<typeof ListFirmsInput>;
    const admin = getSupabaseAdmin();
    let query = admin.from("firm_profiles").select(`
      *,
      user_count:user_profiles(count),
      case_count:cases(count)
    `);

    if (typedData.status) query = query.eq("status", typedData.status);
    if (typedData.search) query = query.ilike("name", `%${typedData.search}%`);

    const { data: firms, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return firms;
  });

const FirmIdInput = z.object({ firmId: z.string() });
const SuspendFirmInput = z.object({ firmId: z.string(), reason: z.string() });

export const suspendFirm = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => SuspendFirmInput.parse(data))
  .handler(async ({ data }: any) => {
    const typedData = data as z.infer<typeof SuspendFirmInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("firm_profiles")
      .update({ 
        status: "suspended", 
        suspended_at: new Date().toISOString(),
        suspended_reason: typedData.reason 
      })
      .eq("id", typedData.firmId);

    if (error) throw new Error(error.message);
    
    await admin.from("superadmin_audit_log").insert({
      action: "suspend_firm",
      target_type: "firm",
      target_id: typedData.firmId,
      metadata: { reason: typedData.reason }
    });

    return { success: true };
  });

export const activateFirm = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => FirmIdInput.parse(data))
  .handler(async ({ data }: any) => {
    const typedData = data as z.infer<typeof FirmIdInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("firm_profiles")
      .update({ 
        status: "active", 
        suspended_at: null,
        suspended_reason: null 
      })
      .eq("id", typedData.firmId);

    if (error) throw new Error(error.message);

    await admin.from("superadmin_audit_log").insert({
      action: "activate_firm",
      target_type: "firm",
      target_id: typedData.firmId
    });

    return { success: true };
  });

// --- USERS ---

const ListUsersInput = z.object({ 
  search: z.string().optional(), 
  firmId: z.string().optional() 
});

export const listUsers = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListUsersInput.parse(data))
  .handler(async ({ data }: any) => {
    const typedData = data as z.infer<typeof ListUsersInput>;
    const admin = getSupabaseAdmin();
    let query = admin.from("user_profiles").select("*, firm:firm_profiles(name)");

    if (typedData.firmId) query = query.eq("firm_id", typedData.firmId);
    if (typedData.search) query = query.or(`full_name.ilike.%${typedData.search}%,email.ilike.%${typedData.search}%`);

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
  .inputValidator((data: unknown) => SetUserDisabledInput.parse(data))
  .handler(async ({ data }: any) => {
    const typedData = data as z.infer<typeof SetUserDisabledInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("user_profiles")
      .update({ 
        disabled: typedData.disabled,
        disabled_at: typedData.disabled ? new Date().toISOString() : null,
        disabled_reason: typedData.reason || null
      })
      .eq("id", typedData.userId);

    if (error) throw new Error(error.message);

    await admin.from("superadmin_audit_log").insert({
      action: typedData.disabled ? "disable_user" : "enable_user",
      target_type: "user",
      target_id: typedData.userId,
      metadata: { reason: typedData.reason }
    });

    return { success: true };
  });

// --- SUBSCRIPTIONS & REVENUE ---

const ListSubscriptionsInput = z.object({ 
  status: z.string().optional() 
});

export const listSubscriptions = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListSubscriptionsInput.parse(data))
  .handler(async ({ data }: any) => {
    const typedData = data as z.infer<typeof ListSubscriptionsInput>;
    const admin = getSupabaseAdmin();
    let query = admin.from("subscriptions").select("*, firm:firm_profiles(name)");
    if (typedData.status) query = query.eq("status", typedData.status);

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
  .inputValidator((data: unknown) => CreateCouponInput.parse(data))
  .handler(async ({ data }: any) => {
    const typedData = data as z.infer<typeof CreateCouponInput>;
    const admin = getSupabaseAdmin();
    const { error } = await admin.from("coupons").insert({
      code: typedData.code.toUpperCase(),
      discount_type: typedData.discount_type,
      discount_value: typedData.discount_value,
      max_redemptions: typedData.max_redemptions,
      valid_until: typedData.valid_until
    });

    if (error) throw new Error(error.message);

    await admin.from("superadmin_audit_log").insert({
      action: "create_coupon",
      target_type: "coupon",
      target_id: typedData.code.toUpperCase()
    });

    return { success: true };
  });

// --- AUDIT ---

const ListAuditInput = z
  .object({
    search: z.string().trim().optional(),
    action: z.string().trim().optional(),
    limit: z.number().int().min(1).max(500).default(100),
  })
  .default({ limit: 100 });

export const listAuditLogs = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListAuditInput.parse(data ?? {}))
  .handler(async ({ data }) => {
    const admin = getSupabaseAdmin();
    let query = admin
      .from("superadmin_audit_log")
      .select("*, admin:user_profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(data.limit);

    if (data.action) query = query.eq("action", data.action);
    if (data.search) {
      const s = `%${data.search}%`;
      query = query.or(`action.ilike.${s},target_type.ilike.${s},target_id.ilike.${s}`);
    }

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    return rows;
  });

// --- PAYMENTS ---
const ListPaymentsInput = z.object({
  status: z.enum(["pending", "verified", "rejected", "all"]).default("pending"),
});

export const listPendingPayments = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListPaymentsInput.parse(data))
  .handler(async ({ data }) => {
    const admin = getSupabaseAdmin();
    const { data: payments, error } = await admin.rpc("sa_list_pending_payments", { 
      p_status: data.status 
    });
    if (error) throw new Error(error.message);
    return payments;
  });

export const approvePayment = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ paymentId: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const admin = getSupabaseAdmin();
    const { error } = await admin.rpc("sa_approve_payment", { 
      p_payment_id: data.paymentId 
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const setPaymentStatus = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ 
    paymentId: z.string(), 
    status: z.string(), 
    reason: z.string().optional() 
  }).parse(data))
  .handler(async ({ data }) => {
    const admin = getSupabaseAdmin();
    const { error } = await admin.rpc("sa_set_payment_status", {
      p_payment_id: data.paymentId,
      p_status: data.status,
      p_reason: data.reason,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

// --- PAYMENT METHODS ---
export const listAllPaymentMethods = createServerFn({ method: "GET" })
  .handler(async () => {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("payment_methods")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return data;
  });

export const savePaymentMethod = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ 
    id: z.string().optional(),
    row: z.any() 
  }).parse(data))
  .handler(async ({ data }) => {
    const admin = getSupabaseAdmin();
    let error;
    if (data.id) {
      const { error: err } = await admin
        .from("payment_methods")
        .update(data.row)
        .eq("id", data.id);
      error = err;
    } else {
      const { error: err } = await admin
        .from("payment_methods")
        .insert(data.row);
      error = err;
    }
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const deletePaymentMethod = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("payment_methods")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });


