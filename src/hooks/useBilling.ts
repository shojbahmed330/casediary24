import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";
import { createNotification } from "@/utils/createNotification";
import { showPaymentToast } from "@/utils/showToast";
import i18n from "@/i18n";
import { formatLocaleCurrency } from "@/utils/formatLocale";

export type InvoiceStatus = "draft" | "unpaid" | "partial" | "paid" | "overdue" | "cancelled";

export type InvoiceRow = {
  id: string;
  firm_id: string;
  client_id: string;
  case_id: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  due_date: string | null;
  paid_date: string | null;
  amount: number;
  paid_amount: number | null;
  status: InvoiceStatus;
  description: string | null;
  discount_amount: number | null;
  discount_percent: number | null;
  tax_percent: number | null;
  tax_amount: number | null;
  notes: string | null;
  terms: string | null;
  sent_at: string | null;
  sent_via: string | null;
  share_token: string | null;
  created_at: string;
  client?: { id: string; full_name: string; phone: string | null; email: string | null; address: string | null } | null;
  case?: { id: string; case_title: string; case_number: string | null; agreed_fee: number | null; fee_type: string | null } | null;
};

export type InvoiceItemRow = {
  id: string;
  invoice_id: string;
  item_type: "service" | "hourly" | "expense" | "court_fee" | "retainer" | "other";
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  task_id: string | null;
  expense_id: string | null;
  sort_order: number;
};

export type PaymentRow = {
  id: string;
  invoice_id: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  reference_number: string | null;
  note: string | null;
  recorded_by: string | null;
  created_at: string;
  recorder?: { full_name: string } | null;
};

export type ExpenseRow = {
  id: string;
  firm_id: string;
  case_id: string | null;
  client_id: string | null;
  invoice_id: string | null;
  expense_type: "court_fee" | "filing_fee" | "travel" | "document" | "other";
  description: string;
  amount: number;
  expense_date: string;
  receipt_url: string | null;
  is_billable: boolean;
  is_billed: boolean;
  created_at: string;
  case?: { id: string; case_title: string } | null;
  client?: { id: string; full_name: string } | null;
};

export type BillingSettingsRow = {
  id?: string;
  firm_id: string;
  default_hourly_rate: number;
  default_tax_percent: number;
  default_payment_terms_days: number;
  invoice_prefix: string;
  invoice_counter: number;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_routing: string | null;
  bkash_number: string | null;
  nagad_number: string | null;
  rocket_number: string | null;
  invoice_footer_text: string | null;
  invoice_terms: string | null;
  invoice_logo_url: string | null;
};

export type FinancialSummary = {
  this_month_income: number;
  last_month_income: number;
  total_outstanding: number;
  overdue_count: number;
  total_billed: number;
  monthly_income: { month: string; amount: number }[];
  monthly_billed: { month: string; amount: number }[];
  income_by_case: { case_title: string; amount: number }[];
  income_by_client: { name: string; amount: number }[];
  collection_rate: number;
};

export type InvoiceFilter = {
  search?: string;
  status?: "all" | "unpaid" | "overdue" | "paid" | "partial" | "draft" | "thisMonth";
  sort?: "newest" | "amountDesc" | "dueDate" | "clientName";
};

const INVOICE_SELECT =
  "*, client:clients(id,full_name,phone,email,address), case:cases(id,case_title,case_number,agreed_fee,fee_type)";

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["invoices-list"] });
  qc.invalidateQueries({ queryKey: ["financial-summary"] });
  qc.invalidateQueries({ queryKey: ["invoice"] });
  qc.invalidateQueries({ queryKey: ["client-invoices"] });
}

/* ============ INVOICES ============ */

export function useInvoicesList(filter: InvoiceFilter = {}) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["invoices-list", user?.firm_id, filter],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      // mark overdue invoices first (best-effort)
      try {
        await supabase.rpc("mark_overdue_invoices", { p_firm_id: user!.firm_id! });
      } catch {
        // ignore — best-effort
      }

      let q = supabase.from("invoices").select(INVOICE_SELECT).eq("firm_id", user!.firm_id!);
      const s = filter.status ?? "all";
      if (s === "unpaid") q = q.in("status", ["unpaid", "partial", "overdue"]);
      else if (s === "overdue") q = q.eq("status", "overdue");
      else if (s === "paid") q = q.eq("status", "paid");
      else if (s === "partial") q = q.eq("status", "partial");
      else if (s === "draft") q = q.eq("status", "draft");
      else if (s === "thisMonth") {
        const first = new Date();
        first.setDate(1);
        q = q.gte("invoice_date", first.toISOString().slice(0, 10));
      }

      const sort = filter.sort ?? "newest";
      if (sort === "amountDesc") q = q.order("amount", { ascending: false });
      else if (sort === "dueDate") q = q.order("due_date", { ascending: true, nullsFirst: false });
      else q = q.order("created_at", { ascending: false });

      if (filter.search?.trim()) {
        q = q.or(`invoice_number.ilike.%${filter.search.trim()}%,description.ilike.%${filter.search.trim()}%`);
      }
      const { data, error } = await q;
      if (error) throw error;
      let rows = (data ?? []) as InvoiceRow[];
      if (filter.search?.trim() && rows.length) {
        const term = filter.search.trim().toLowerCase();
        rows = rows.filter(
          (r) =>
            (r.invoice_number ?? "").toLowerCase().includes(term) ||
            (r.client?.full_name ?? "").toLowerCase().includes(term) ||
            (r.description ?? "").toLowerCase().includes(term),
        );
      }
      if (sort === "clientName") {
        rows.sort((a, b) => (a.client?.full_name ?? "").localeCompare(b.client?.full_name ?? ""));
      }
      return rows;
    },
  });
}

export function useInvoiceDetail(invoiceId: string | undefined) {
  return useQuery({
    queryKey: ["invoice", invoiceId],
    enabled: !!invoiceId,
    queryFn: async () => {
      const { data: inv, error } = await supabase
        .from("invoices")
        .select(INVOICE_SELECT)
        .eq("id", invoiceId!)
        .single();
      if (error) throw error;
      const { data: items } = await supabase
        .from("invoice_items")
        .select("*")
        .eq("invoice_id", invoiceId!)
        .order("sort_order");
      const { data: payments } = await supabase
        .from("payments")
        .select("*, recorder:user_profiles!payments_recorded_by_fkey(full_name)")
        .eq("invoice_id", invoiceId!)
        .order("payment_date", { ascending: false });
      return {
        invoice: inv as InvoiceRow,
        items: (items ?? []) as InvoiceItemRow[],
        payments: (payments ?? []) as PaymentRow[],
      };
    },
  });
}

/* ============ FINANCIAL SUMMARY ============ */

export function useFinancialSummary(months = 6) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["financial-summary", user?.firm_id, months],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_financial_summary", {
        p_firm_id: user!.firm_id!,
        p_months: months,
      });
      if (error) throw error;
      return (data ?? {}) as FinancialSummary;
    },
  });
}

/* ============ CREATE / SAVE INVOICE ============ */

export type SaveInvoicePayload = {
  id?: string;
  client_id: string;
  case_id?: string | null;
  invoice_number?: string;
  invoice_date: string;
  due_date: string;
  status: InvoiceStatus;
  discount_amount?: number;
  discount_percent?: number;
  tax_percent?: number;
  tax_amount?: number;
  notes?: string;
  terms?: string;
  amount: number; // total
  items: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    item_type?: InvoiceItemRow["item_type"];
    task_id?: string | null;
    expense_id?: string | null;
    sort_order?: number;
  }>;
};

export function useGenerateInvoiceNumber() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async () => {
      if (!user?.firm_id) throw new Error("No firm");
      const { data, error } = await supabase.rpc("generate_invoice_number", {
        p_firm_id: user.firm_id,
      });
      if (error) throw error;
      return data as string;
    },
  });
}

export function useSaveInvoice() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: SaveInvoicePayload) => {
      if (!user?.firm_id) throw new Error("No firm");
      const isUpdate = !!payload.id;
      const base = {
        firm_id: user.firm_id,
        client_id: payload.client_id,
        case_id: payload.case_id ?? null,
        invoice_number: payload.invoice_number ?? null,
        invoice_date: payload.invoice_date,
        due_date: payload.due_date,
        status: payload.status,
        amount: payload.amount,
        discount_amount: payload.discount_amount ?? 0,
        discount_percent: payload.discount_percent ?? 0,
        tax_percent: payload.tax_percent ?? 0,
        tax_amount: payload.tax_amount ?? 0,
        notes: payload.notes ?? null,
        terms: payload.terms ?? null,
        updated_at: new Date().toISOString(),
      };
      let invoiceId = payload.id;
      if (isUpdate) {
        const { error } = await supabase.from("invoices").update(base).eq("id", payload.id!);
        if (error) throw error;
        await supabase.from("invoice_items").delete().eq("invoice_id", payload.id!);
      } else {
        const { data, error } = await supabase
          .from("invoices")
          .insert({
            ...base,
            share_token: crypto.randomUUID().replace(/-/g, ""),
          })
          .select("id")
          .single();
        if (error) throw error;
        invoiceId = data.id;
      }

      if (payload.items.length) {
        const items = payload.items.map((it, idx) => ({
          invoice_id: invoiceId!,
          item_type: it.item_type ?? "service",
          description: it.description,
          quantity: it.quantity,
          unit_price: it.unit_price,
          task_id: it.task_id ?? null,
          expense_id: it.expense_id ?? null,
          sort_order: it.sort_order ?? idx,
        }));
        const { error: itemsErr } = await supabase.from("invoice_items").insert(items);
        if (itemsErr) throw itemsErr;

        // mark tasks billed
        const taskIds = payload.items.map((i) => i.task_id).filter(Boolean) as string[];
        if (taskIds.length) {
          await supabase.from("tasks").update({ is_billed: true }).in("id", taskIds);
        }
        // mark expenses billed
        const expenseIds = payload.items.map((i) => i.expense_id).filter(Boolean) as string[];
        if (expenseIds.length) {
          await supabase
            .from("case_expenses")
            .update({ is_billed: true, invoice_id: invoiceId! })
            .in("id", expenseIds);
        }
      }

      await logActivity({
        firmId: user.firm_id,
        userId: user.id,
        actionType: isUpdate ? "invoice_updated" : "invoice_created",
        entityType: "invoice",
        entityId: invoiceId!,
        entityName: payload.invoice_number,
      });
      if (!isUpdate) {
        await createNotification({
          firmId: user.firm_id,
          recipientId: user.id,
          type: "invoice_created",
          title: i18n.t("notifications.inApp.invoiceCreated"),
          body: `${payload.invoice_number ?? ""} — ${formatLocaleCurrency(Number(payload.amount) || 0)}`,
          entityType: "invoice",
          entityId: invoiceId!,
          actionUrl: `/billing/${invoiceId}`,
        });
      }
      return invoiceId!;
    },
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateInvoice() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<InvoiceRow> & { id: string }) => {
      const { error } = await supabase.from("invoices").update(patch).eq("id", id);
      if (error) throw error;
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id,
          userId: user.id,
          actionType: "invoice_updated",
          entityType: "invoice",
          entityId: id,
        });
        if ((patch as any).sent_at) {
          await createNotification({
            firmId: user.firm_id,
            recipientId: user.id,
            type: "invoice_created",
            title: i18n.t("notifications.inApp.invoiceSent"),
            body: (patch as any).sent_via ? i18n.t("notifications.inApp.sentVia", { channel: (patch as any).sent_via }) : "",
            entityType: "invoice",
            entityId: id,
            actionUrl: `/billing/${id}`,
          });
        }
      }
    },
    onSuccess: () => invalidate(qc),
  });
}

/* ============ PAYMENTS ============ */

export function useRecordPayment() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: {
      invoice_id: string;
      amount: number;
      payment_date: string;
      payment_method: string;
      reference_number?: string;
      note?: string;
    }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { error } = await supabase.from("payments").insert({
        firm_id: user.firm_id,
        recorded_by: user.id,
        ...payload,
      });
      if (error) throw error;
      await logActivity({
        firmId: user.firm_id,
        userId: user.id,
        actionType: "invoice_payment_recorded",
        entityType: "invoice",
        entityId: payload.invoice_id,
        metadata: { amount: payload.amount, method: payload.payment_method },
      });
      const { data: inv } = await supabase
        .from("invoices")
        .select("invoice_number, clients(full_name)")
        .eq("id", payload.invoice_id)
        .maybeSingle();
      const clientName = (inv as any)?.clients?.full_name ?? "";
      await createNotification({
        firmId: user.firm_id,
        recipientId: user.id,
        type: "payment_received",
        title: i18n.t("notifications.inApp.paymentReceived"),
        body: `${formatLocaleCurrency(payload.amount)} — ${clientName}`,
        entityType: "invoice",
        entityId: payload.invoice_id,
        actionUrl: `/billing/${payload.invoice_id}`,
      });
      showPaymentToast(payload.amount, clientName);
    },
    onSuccess: () => invalidate(qc),
  });
}

export function useDeletePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (paymentId: string) => {
      const { error } = await supabase.from("payments").delete().eq("id", paymentId);
      if (error) throw error;
    },
    onSuccess: () => invalidate(qc),
  });
}

/* ============ TIME LOG (UNBILLED TASKS) ============ */

export function useUnbilledTasks(clientId: string | undefined, caseId?: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["unbilled-tasks", user?.firm_id, clientId, caseId ?? null],
    enabled: !!user?.firm_id && !!clientId,
    queryFn: async () => {
      let q = supabase
        .from("tasks")
        .select("id,title,actual_minutes,case_id,hourly_rate,case:cases!inner(id,case_title,client_id)")
        .eq("firm_id", user!.firm_id!)
        .gt("actual_minutes", 0)
        .or("is_billed.is.null,is_billed.eq.false");
      if (caseId) q = q.eq("case_id", caseId);
      const { data, error } = await q;
      if (error) throw error;
      const rows = (data ?? []) as any[];
      // filter by client (via cases.client_id)
      return rows.filter((r) => r.case?.client_id === clientId);
    },
  });
}

/* ============ EXPENSES ============ */

export function useUnbilledExpenses(caseId?: string | null, clientId?: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["unbilled-expenses", user?.firm_id, caseId ?? null, clientId ?? null],
    enabled: !!user?.firm_id && (!!caseId || !!clientId),
    queryFn: async () => {
      let q = supabase
        .from("case_expenses")
        .select("*, case:cases(id,case_title), client:clients(id,full_name)")
        .eq("firm_id", user!.firm_id!)
        .eq("is_billed", false)
        .eq("is_billable", true);
      if (caseId) q = q.eq("case_id", caseId);
      else if (clientId) q = q.eq("client_id", clientId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ExpenseRow[];
    },
  });
}

export function useExpensesList(scope: { caseId?: string; clientId?: string } = {}) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["expenses-list", user?.firm_id, scope],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      let q = supabase
        .from("case_expenses")
        .select("*, case:cases(id,case_title), client:clients(id,full_name)")
        .eq("firm_id", user!.firm_id!)
        .order("expense_date", { ascending: false });
      if (scope.caseId) q = q.eq("case_id", scope.caseId);
      if (scope.clientId) q = q.eq("client_id", scope.clientId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ExpenseRow[];
    },
  });
}

export function useAddExpense() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (
      payload: Omit<ExpenseRow, "id" | "firm_id" | "is_billed" | "created_at" | "case" | "client"> & {
        receipt_file?: File | null;
      },
    ) => {
      if (!user?.firm_id) throw new Error("No firm");
      let receipt_url = payload.receipt_url ?? null;
      if (payload.receipt_file) {
        const path = `expenses/${user.firm_id}/${Date.now()}_${payload.receipt_file.name}`;
        const { error: upErr } = await supabase.storage
          .from("client-documents")
          .upload(path, payload.receipt_file, { upsert: true });
        if (!upErr) receipt_url = path;
      }
      const { receipt_file: _omit, ...rest } = payload;
      void _omit;
      const { error } = await supabase.from("case_expenses").insert({
        firm_id: user.firm_id,
        created_by: user.id,
        ...rest,
        receipt_url,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses-list"] });
      qc.invalidateQueries({ queryKey: ["unbilled-expenses"] });
    },
  });
}

/* ============ BILLING SETTINGS ============ */

export function useBillingSettings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["billing-settings", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("billing_settings")
        .select("*")
        .eq("firm_id", user!.firm_id!)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as BillingSettingsRow | null;
    },
  });
}

export function useSaveBillingSettings() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (patch: Partial<BillingSettingsRow>) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { error } = await supabase
        .from("billing_settings")
        .upsert({ firm_id: user.firm_id, ...patch, updated_at: new Date().toISOString() }, { onConflict: "firm_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["billing-settings"] }),
  });
}

/* ============ PUBLIC INVOICE (by share_token) ============ */

export function usePublicInvoice(token: string | undefined) {
  return useQuery({
    queryKey: ["public-invoice", token],
    enabled: !!token,
    queryFn: async () => {
      const { data: inv, error } = await supabase
        .from("invoices")
        .select("*, client:clients(id,full_name,phone,email,address), case:cases(id,case_title,case_number)")
        .eq("share_token", token!)
        .maybeSingle();
      if (error) throw error;
      if (!inv) return null;
      const { data: items } = await supabase
        .from("invoice_items")
        .select("*")
        .eq("invoice_id", (inv as InvoiceRow).id)
        .order("sort_order");
      const { data: settings } = await supabase
        .from("billing_settings")
        .select("*")
        .eq("firm_id", (inv as InvoiceRow).firm_id)
        .maybeSingle();
      const { data: firm } = await supabase
        .from("firm_profiles")
        .select("name,office_address,office_phone")
        .eq("id", (inv as InvoiceRow).firm_id)
        .maybeSingle();
      return {
        invoice: inv as InvoiceRow,
        items: (items ?? []) as InvoiceItemRow[],
        settings: (settings ?? null) as BillingSettingsRow | null,
        firm: firm
          ? {
              name: (firm as any).name,
              address: (firm as any).office_address ?? null,
              phone: (firm as any).office_phone ?? null,
            }
          : null,
      };
    },
  });
}

/* ============ FIRM PROFILE (for invoice header) ============ */

export function useFirmProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["firm-profile", user?.firm_id],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("firm_profiles")
        .select("id,name,office_address,office_phone,primary_court")
        .eq("id", user!.firm_id!)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        id: (data as any).id as string,
        name: (data as any).name as string,
        address: ((data as any).office_address as string | null) ?? null,
        phone: ((data as any).office_phone as string | null) ?? null,
        primary_court: ((data as any).primary_court as string | null) ?? null,
      };
    },
  });
}

/* ============ CLIENTS + CASES (selectors) ============ */

export function useBillingClients() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["billing-clients", user?.firm_id],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("id,full_name,phone,email,avatar_url")
        .eq("firm_id", user!.firm_id!)
        .order("full_name");
      if (error) throw error;
      return data as Array<{ id: string; full_name: string; phone: string | null; email: string | null; avatar_url: string | null }>;
    },
  });
}

export function useClientCases(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client-cases-billing", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("id,case_title,case_number,agreed_fee,fee_type")
        .eq("client_id", clientId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useClientOutstanding(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client-outstanding", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("amount,paid_amount,status")
        .eq("client_id", clientId!)
        .in("status", ["unpaid", "partial", "overdue"]);
      if (error) throw error;
      const rows = data ?? [];
      return rows.reduce((s, r: any) => s + (Number(r.amount) - Number(r.paid_amount ?? 0)), 0);
    },
  });
}

/* ============ CLIENT PAYMENT SUBMISSIONS ============ */

export type ClientPaymentSubmissionRow = {
  id: string;
  invoice_id: string;
  firm_id: string;
  amount: number;
  method: "bkash" | "nagad" | "rocket" | "bank_transfer" | "cash" | "card" | "other";
  transaction_id: string | null;
  sender_name: string | null;
  sender_number: string | null;
  paid_on: string | null;
  note: string | null;
  receipt_url: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  resulting_payment_id: string | null;
  created_at: string;
};

export function useClientPaymentSubmissions(invoiceId: string | undefined) {
  return useQuery({
    queryKey: ["client-payment-submissions", invoiceId],
    enabled: !!invoiceId,
    refetchInterval: 30_000,
    queryFn: async (): Promise<ClientPaymentSubmissionRow[]> => {
      const { data, error } = await supabase
        .from("client_payment_submissions")
        .select("*")
        .eq("invoice_id", invoiceId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ClientPaymentSubmissionRow[];
    },
  });
}

export function useApproveClientPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (submissionId: string) => {
      const { data, error } = await supabase.rpc("approve_client_payment", {
        p_submission_id: submissionId,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["client-payment-submissions"] });
      qc.invalidateQueries({ queryKey: ["invoice-detail"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["financial-summary"] });
    },
  });
}

export function useRejectClientPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase.rpc("reject_client_payment", {
        p_submission_id: id,
        p_reason: reason,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["client-payment-submissions"] });
    },
  });
}

export function useSignedReceiptUrl() {
  return async (path: string): Promise<string | null> => {
    const { data, error } = await supabase.storage
      .from("client-payment-receipts")
      .createSignedUrl(path, 600);
    if (error) throw error;
    return data?.signedUrl ?? null;
  };
}

export function useCaseAgreedFee(caseId: string | undefined) {
  return useQuery({
    queryKey: ["case-agreed-fee", caseId],
    enabled: !!caseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("agreed_fee, paid_amount")
        .eq("id", caseId!)
        .maybeSingle();
      if (error) throw error;
      return data as { agreed_fee: number | null; paid_amount: number | null } | null;
    },
  });
}
