import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type PaymentMethodRow = {
  id: string;
  method: string;            // 'bkash' | 'nagad' | 'rocket' | 'crypto_usdt_trc20' | ...
  label: string;
  account_value: string;
  account_type: "mobile" | "crypto";
  instructions: string | null;
  network: string | null;
  is_active: boolean;
  sort_order: number;
  updated_at: string;
  updated_by: string | null;
};

/** Active payment methods, visible to any signed-in user (payer view). */
export function usePaymentMethods() {
  return useQuery({
    queryKey: ["payment-methods"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_methods")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PaymentMethodRow[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** All rows including inactive — super admin only. RLS blocks non-admins. */
export function useAllPaymentMethods() {
  return useQuery({
    queryKey: ["sa-payment-methods"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_methods")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PaymentMethodRow[];
    },
  });
}