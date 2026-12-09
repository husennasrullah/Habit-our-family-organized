"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCanManageFinance } from "@/hooks/useFinanceAccess";
import type { ApiResponse, Income } from "@/types";

export interface IncomePayload {
  amount: number;
  category: string;
  description?: string;
  date: string;
}

export const incomeKeys = {
  month: (m: number, y: number) => ["incomes", m, y] as const,
};

export function useIncomes(month: number, year: number) {
  const enabled = useCanManageFinance();
  return useQuery({
    enabled,
    queryKey: incomeKeys.month(month, year),
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Income[]>>(
        `/incomes?month=${month}&year=${year}`,
      );
      return data.data ?? [];
    },
    staleTime: 30_000,
  });
}

export function useCreateIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: IncomePayload) =>
      (await api.post<ApiResponse<Income>>("/incomes", payload)).data.data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["incomes"] }),
  });
}

export function useUpdateIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: IncomePayload & { id: string }) =>
      (await api.put<ApiResponse<Income>>(`/incomes/${id}`, payload)).data.data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["incomes"] }),
  });
}

export function useDeleteIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/incomes/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["incomes"] }),
  });
}
