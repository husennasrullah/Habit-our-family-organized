"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { emptyLog } from "@/lib/ibadah";
import type {
  ApiResponse,
  IbadahLog,
  IbadahLogPatch,
  IbadahSettings,
  IslamicDay,
  PrayerName,
  PrayerScheduleDay,
} from "@/types";

export const ibadahKeys = {
  all: ["ibadah"] as const,
  settings: ["ibadah", "settings"] as const,
  schedule: (from: string, days: number) => ["ibadah", "schedule", from, days] as const,
  islamicDays: ["ibadah", "islamic-days"] as const,
  logs: (from: string, to: string) => ["ibadah", "logs", from, to] as const,
};

export function useIbadahSettings() {
  return useQuery({
    queryKey: ibadahKeys.settings,
    queryFn: async () =>
      (await api.get<ApiResponse<IbadahSettings>>("/ibadah/settings")).data.data,
    staleTime: 5 * 60_000,
  });
}

/** Jadwal dihitung di backend; `from` kosong = hari ini di zona keluarga. */
export function usePrayerSchedule(from: string | undefined, days: number, enabled = true) {
  return useQuery({
    queryKey: ibadahKeys.schedule(from ?? "", days),
    enabled: enabled && !!from,
    queryFn: async () =>
      (
        await api.get<ApiResponse<PrayerScheduleDay[]>>("/ibadah/schedule", {
          params: { from, days },
        })
      ).data.data ?? [],
    staleTime: 60 * 60_000,
  });
}

export function useIslamicDays() {
  return useQuery({
    queryKey: ibadahKeys.islamicDays,
    queryFn: async () =>
      (await api.get<ApiResponse<IslamicDay[]>>("/ibadah/islamic-days")).data.data ?? [],
    staleTime: 60 * 60_000,
  });
}

export function useIbadahLogs(from: string | undefined, to: string | undefined) {
  return useQuery({
    queryKey: ibadahKeys.logs(from ?? "", to ?? ""),
    enabled: !!from && !!to,
    queryFn: async () =>
      (
        await api.get<ApiResponse<IbadahLog[]>>("/ibadah/logs", { params: { from, to } })
      ).data.data ?? [],
    staleTime: 30_000,
  });
}

export type IbadahSettingsPayload = Partial<
  Omit<IbadahSettings, "configured" | "zone_label" | "qibla" | "today" | "adjustments">
> & { adjustments?: Partial<Record<PrayerName, number>> };

export function useSaveIbadahSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: IbadahSettingsPayload) =>
      (await api.put<ApiResponse<IbadahSettings>>("/ibadah/settings", values)).data.data,
    onSuccess: (data) => {
      qc.setQueryData(ibadahKeys.settings, data);
      // Lokasi/koreksi mengubah jadwal dan tanggal Hijriah.
      return qc.invalidateQueries({ queryKey: ibadahKeys.all });
    },
  });
}

/**
 * Centang ibadah dengan pembaruan optimistis: tampilan berubah seketika,
 * dikembalikan bila server menolak.
 */
export function useUpdateIbadahLog(range: { from: string; to: string }) {
  const qc = useQueryClient();
  const key = ibadahKeys.logs(range.from, range.to);
  return useMutation({
    mutationFn: async ({
      memberId,
      self,
      date,
      patch,
    }: {
      memberId: string;
      self: boolean;
      date: string;
      patch: IbadahLogPatch;
    }) =>
      (
        await api.put<ApiResponse<IbadahLog>>(`/ibadah/logs/${date}`, patch, {
          params: self ? undefined : { member_id: memberId },
        })
      ).data.data,
    onMutate: async ({ memberId, date, patch }) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<IbadahLog[]>(key);
      qc.setQueryData<IbadahLog[]>(key, (logs = []) => {
        const found = logs.find((l) => l.member_id === memberId && l.date.slice(0, 10) === date);
        if (found) return logs.map((l) => (l === found ? { ...l, ...patch } : l));
        return [...logs, { ...emptyLog(memberId, date), ...patch }];
      });
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context) qc.setQueryData(key, context.previous ?? []);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["ibadah", "logs"] }),
  });
}
