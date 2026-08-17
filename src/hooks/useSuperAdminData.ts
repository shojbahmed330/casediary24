import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  listFirms, suspendFirm, activateFirm,
  listUsers, setUserDisabled,
  listSubscriptions, revenueAnalytics,
  listCoupons, createCoupon,
  listAuditLogs,
  listPendingPayments, approvePayment, setPaymentStatus,
  listAllPaymentMethods, savePaymentMethod, deletePaymentMethod
} from "@/lib/superadmin.functions";

import { useSuperAdmin } from "./useSuperAdmin";


export function useSAFirms(search?: string, status?: any) {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(listFirms);
  return useQuery({
    queryKey: ["sa-firms", search, status],
    enabled: isSuperAdmin,
    queryFn: () => fetch({ data: { search, status } }),
  });
}

export function useSAUsers(search?: string, firmId?: string) {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(listUsers);
  return useQuery({
    queryKey: ["sa-users", search, firmId],
    enabled: isSuperAdmin,
    queryFn: () => fetch({ data: { search, firmId } }),
  });
}

export function useSASubs(status?: string) {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(listSubscriptions);
  return useQuery({
    queryKey: ["sa-subs", status],
    enabled: isSuperAdmin,
    queryFn: () => fetch({ data: { status } }),
  });
}

export function useSARevenue() {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(revenueAnalytics);
  return useQuery({
    queryKey: ["sa-revenue"],
    enabled: isSuperAdmin,
    queryFn: () => fetch(),
  });
}

export function useSACoupons() {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(listCoupons);
  return useQuery({
    queryKey: ["sa-coupons"],
    enabled: isSuperAdmin,
    queryFn: () => fetch(),
  });
}

export function useSAAudit(search?: string, action?: string) {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(listAuditLogs);
  return useQuery({
    queryKey: ["sa-audit", search, action],
    enabled: isSuperAdmin,
    queryFn: () =>
      fetch({
        data: {
          search: search?.trim() || undefined,
          action: action && action !== "all" ? action : undefined,
          limit: 100,
        },
      }),
  });
}

export function useSASuspendFirm() {
  const qc = useQueryClient();
  const act = useServerFn(suspendFirm);
  return useMutation({
    mutationFn: (data: { firmId: string; reason: string }) => act({ data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sa-firms"] }),
  });
}

export function useSAActivateFirm() {
  const qc = useQueryClient();
  const act = useServerFn(activateFirm);
  return useMutation({
    mutationFn: (data: { firmId: string }) => act({ data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sa-firms"] }),
  });
}

export function useSASetUserDisabled() {
  const qc = useQueryClient();
  const act = useServerFn(setUserDisabled);
  return useMutation({
    mutationFn: (data: { userId: string; disabled: boolean; reason?: string }) => act({ data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sa-users"] }),
  });
}

export function useSACreateCoupon() {
  const qc = useQueryClient();
  const act = useServerFn(createCoupon);
  return useMutation({
    mutationFn: (data: any) => act({ data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sa-coupons"] }),
  });
}

export function useSAPayments(status: "pending" | "verified" | "rejected" | "all" = "pending") {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(listPendingPayments);
  return useQuery({
    queryKey: ["sa-payments", status],
    enabled: isSuperAdmin,
    queryFn: () => fetch({ data: { status } }),
  });
}

export function useSAApprovePayment() {
  const qc = useQueryClient();
  const mutate = useServerFn(approvePayment);
  return useMutation({
    mutationFn: (paymentId: string) => mutate({ data: { paymentId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sa-payments"] }),
  });
}

export function useSAAllPaymentMethods() {
  const { isSuperAdmin } = useSuperAdmin();
  const fetch = useServerFn(listAllPaymentMethods);
  return useQuery({
    queryKey: ["sa-payment-methods"],
    enabled: isSuperAdmin,
    queryFn: () => fetch(),
  });
}

export function useSASavePaymentMethod() {
  const qc = useQueryClient();
  const mutate = useServerFn(savePaymentMethod);
  return useMutation({
    mutationFn: (args: { id?: string; row: any }) => mutate({ data: args }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sa-payment-methods"] });
      qc.invalidateQueries({ queryKey: ["payment-methods"] });
    },
  });
}

export function useSADeletePaymentMethod() {
  const qc = useQueryClient();
  const mutate = useServerFn(deletePaymentMethod);
  return useMutation({
    mutationFn: (id: string) => mutate({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sa-payment-methods"] });
      qc.invalidateQueries({ queryKey: ["payment-methods"] });
    },
  });
}


export function useSASetPaymentStatus() {
  const qc = useQueryClient();
  const mutate = useServerFn(setPaymentStatus);
  return useMutation({
    mutationFn: (args: { paymentId: string; status: string; reason?: string }) => mutate({ data: args }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sa-payments"] }),
  });
}

