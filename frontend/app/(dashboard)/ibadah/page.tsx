"use client";

import { useEffect, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryError } from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PrayerTimesCard } from "@/components/ibadah/PrayerTimesCard";
import { IbadahChecklist, type ChecklistMember } from "@/components/ibadah/IbadahChecklist";
import { FamilyRecap } from "@/components/ibadah/FamilyRecap";
import { QiblaCard } from "@/components/ibadah/QiblaCard";
import { IslamicDaysCard } from "@/components/ibadah/IslamicDaysCard";
import { IbadahSettingsModal } from "@/components/ibadah/IbadahSettingsModal";
import { MonthlyScheduleModal } from "@/components/ibadah/MonthlyScheduleModal";
import { useAuthStore } from "@/stores/authStore";
import { useFamilyMembers } from "@/hooks/useFamilyMembers";
import {
  useIbadahLogs,
  useIbadahSettings,
  useIslamicDays,
  usePrayerSchedule,
  useSaveIbadahSettings,
  useUpdateIbadahLog,
  type IbadahSettingsPayload,
} from "@/hooks/useIbadah";
import { emptyLog, findLog, lastDays, zonedNow } from "@/lib/ibadah";
import type { IbadahLogPatch, IbadahSettings } from "@/types";

const message = (error: unknown, fallback: string) =>
  isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : fallback;

/** Jam di zona keluarga, diperbarui tiap 20 detik agar hitung mundur tetap akurat. */
function useZonedClock(timezone: string | undefined) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return timezone ? zonedNow(timezone, now) : null;
}

export default function IbadahPage() {
  const settings = useIbadahSettings();
  return (
    <div className="space-y-4">
      <PageHeader
        title="Ibadah"
        description="Jadwal sholat, catatan ibadah harian, dan pengingat untuk seluruh keluarga."
      />
      {settings.isPending ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-56 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      ) : settings.isError || !settings.data ? (
        <QueryError retry={() => void settings.refetch()} />
      ) : (
        <IbadahContent settings={settings.data} />
      )}
    </div>
  );
}

function IbadahContent({ settings }: { settings: IbadahSettings }) {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const adult = role === "admin" || role === "member";
  const clock = useZonedClock(settings.timezone);
  const today = clock?.date ?? settings.today;
  const minutes = clock?.minutes ?? 0;
  const days = useMemo(() => lastDays(today, 7), [today]);

  const schedule = usePrayerSchedule(today, 2);
  const islamicDays = useIslamicDays();
  const logs = useIbadahLogs(days[0], today);
  const members = useFamilyMembers();
  const saveSettings = useSaveIbadahSettings();
  const updateLog = useUpdateIbadahLog({ from: days[0], to: today });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false);
  const [pickedDate, setPickedDate] = useState(today);
  const [pickedMember, setPickedMember] = useState(user?.id ?? "");

  // Tanggal terpilih kembali ke hari ini bila sudah keluar dari jendela 7 hari (mis. lewat tengah malam).
  const date = days.includes(pickedDate) ? pickedDate : today;

  // Orang tua juga bisa mengisi catatan anak; anak dan anggota lain hanya miliknya sendiri.
  const checklistMembers: ChecklistMember[] = useMemo(() => {
    if (!user) return [];
    const self = { id: user.id, name: user.name, self: true };
    if (!adult) return [self];
    const kids = (members.data ?? [])
      .filter((m) => m.role === "child" && m.id !== user.id)
      .map((m) => ({ id: m.id, name: m.name, self: false }));
    return [self, ...kids];
  }, [adult, members.data, user]);
  const memberId = checklistMembers.some((m) => m.id === pickedMember)
    ? pickedMember
    : (user?.id ?? "");

  const logList = logs.data ?? [];
  const log = findLog(logList, memberId, date) ?? emptyLog(memberId, date);

  const onPatch = (patch: IbadahLogPatch) => {
    updateLog.mutate(
      { memberId, self: memberId === user?.id, date, patch },
      { onError: (error) => toast.error(message(error, "Catatan ibadah gagal disimpan")) },
    );
  };

  const onSaveSettings = async (values: IbadahSettingsPayload) => {
    try {
      await saveSettings.mutateAsync(values);
      toast.success("Pengaturan ibadah disimpan");
      setSettingsOpen(false);
    } catch (error) {
      toast.error(message(error, "Gagal menyimpan pengaturan"));
    }
  };

  const todaySchedule = schedule.data?.[0];

  return (
    <>
      {!settings.configured && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900 dark:bg-amber-950/30">
          <p className="flex items-start gap-2 text-sm text-amber-900 dark:text-amber-100">
            <MapPin size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            {adult
              ? "Jadwal sementara memakai lokasi Jakarta. Atur kota keluarga agar jadwal dan pengingat tepat."
              : "Jadwal sementara memakai lokasi Jakarta. Minta orang tua mengatur kota keluarga."}
          </p>
          {adult && (
            <Button className="shrink-0" onClick={() => setSettingsOpen(true)}>
              Atur lokasi
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          {schedule.isPending ? (
            <Skeleton className="h-56 rounded-2xl" />
          ) : schedule.isError || !todaySchedule ? (
            <QueryError retry={() => void schedule.refetch()} />
          ) : (
            <PrayerTimesCard
              settings={settings}
              today={todaySchedule}
              tomorrow={schedule.data?.[1]}
              minutes={minutes}
              onOpenSettings={adult ? () => setSettingsOpen(true) : undefined}
              onOpenMonth={() => setMonthOpen(true)}
            />
          )}

          {logs.isPending ? (
            <Skeleton className="h-72 rounded-2xl" />
          ) : logs.isError ? (
            <QueryError retry={() => void logs.refetch()} />
          ) : (
            <IbadahChecklist
              members={checklistMembers}
              memberId={memberId}
              onSelectMember={setPickedMember}
              days={days}
              date={date}
              onSelectDate={setPickedDate}
              today={today}
              minutes={minutes}
              schedule={todaySchedule}
              log={log}
              logsFor={(d) => findLog(logList, memberId, d)}
              readOnly={role === "view_only"}
              onPatch={onPatch}
            />
          )}

          {!logs.isPending && !logs.isError && members.data && (
            <FamilyRecap members={members.data} logs={logList} days={days} today={today} />
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <QiblaCard qibla={settings.qibla} city={settings.city} />
          {islamicDays.isPending ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : islamicDays.isError ? (
            <QueryError retry={() => void islamicDays.refetch()} />
          ) : (
            <IslamicDaysCard days={islamicDays.data ?? []} today={today} />
          )}
        </div>
      </div>

      {settingsOpen && (
        <IbadahSettingsModal
          settings={settings}
          saving={saveSettings.isPending}
          onClose={() => setSettingsOpen(false)}
          onSave={(values) => void onSaveSettings(values)}
        />
      )}
      {monthOpen && (
        <MonthlyScheduleModal
          today={today}
          city={settings.city}
          zoneLabel={settings.zone_label}
          onClose={() => setMonthOpen(false)}
        />
      )}
    </>
  );
}
