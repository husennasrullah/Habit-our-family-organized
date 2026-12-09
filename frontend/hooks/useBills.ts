"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCanManageFinance } from "@/hooks/useFinanceAccess";
import type { ApiResponse, Bill, BillCycle, BillPayment } from "@/types";

export const billKeys = {
  all: ["bills"] as const,
  list: ["bills", "list"] as const,
  payments: (id: string) => ["bills", "payments", id] as const,
};

export interface BillFormValues {
  name: string;
  category: string;
  amount: number;
  cycle: BillCycle;
  next_due_date: string;
  reminder_days: number;
  payer_id: string | null;
  notes: string;
  is_active?: boolean;
}

export function useBills() {
  const enabled = useCanManageFinance();
  return useQuery({
    queryKey: billKeys.list,
    enabled,
    queryFn: async () =>
      (await api.get<ApiResponse<Bill[]>>("/bills")).data.data ?? [],
    staleTime: 30_000,
  });
}

export function useBillPayments(id?: string) {
  const allowed = useCanManageFinance();
  return useQuery({
    queryKey: billKeys.payments(id ?? ""),
    enabled: allowed && !!id,
    queryFn: async () =>
      (await api.get<ApiResponse<BillPayment[]>>(`/bills/${id}/payments`)).data
        .data ?? [],
  });
}

/** Pembayaran membuat/menghapus pengeluaran, jadi Keuangan dan kalender ikut disegarkan. */
function useInvalidateBills() {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      [["bills"], ["expenses"], ["events"]].map((queryKey) =>
        qc.invalidateQueries({ queryKey }),
      ),
    );
}

export function useSaveBill() {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id?: string;
      values: Partial<BillFormValues>;
    }) =>
      (id
        ? await api.put<ApiResponse<Bill>>(`/bills/${id}`, values)
        : await api.post<ApiResponse<Bill>>("/bills", values)
      ).data.data,
    onSuccess: invalidate,
  });
}

export function useDeleteBill() {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/bills/${id}`),
    onSuccess: invalidate,
  });
}

export function usePayBill() {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: async ({
      id,
      due_date,
      amount,
      paid_date,
      note,
    }: {
      id: string;
      due_date: string;
      amount: number;
      paid_date: string;
      note: string;
    }) =>
      (
        await api.post<ApiResponse<Bill>>(`/bills/${id}/pay`, {
          due_date,
          amount,
          paid_date,
          note,
        })
      ).data.data,
    onSuccess: invalidate,
  });
}

export function useUndoBillPayment() {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: async ({ id, paymentId }: { id: string; paymentId: string }) =>
      (
        await api.delete<ApiResponse<Bill>>(
          `/bills/${id}/payments/${paymentId}`,
        )
      ).data.data,
    onSuccess: invalidate,
  });
}
