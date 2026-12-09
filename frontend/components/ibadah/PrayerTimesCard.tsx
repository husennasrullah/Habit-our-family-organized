"use client";

import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { CalendarRange, MapPin, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  SCHEDULE_TIMES,
  countdownLabel,
  currentPrayer,
  nextPrayer,
} from "@/lib/ibadah";
import type { IbadahSettings, PrayerScheduleDay } from "@/types";

export function PrayerTimesCard({
  settings,
  today,
  tomorrow,
  minutes,
  onOpenSettings,
  onOpenMonth,
}: {
  settings: IbadahSettings;
  today: PrayerScheduleDay;
  tomorrow?: PrayerScheduleDay;
  minutes: number;
  onOpenSettings?: () => void;
  onOpenMonth: () => void;
}) {
  const next = nextPrayer(today, tomorrow, minutes);
  const current = currentPrayer(today, minutes);

  return (
    <section
      aria-labelledby="prayer-times-title"
      className="overflow-hidden rounded-2xl border border-primary-900/10 bg-gradient-to-br from-primary-900 via-primary-800 to-primary-950 p-4 text-white shadow-sm sm:p-5 dark:border-primary-300/15"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-primary-100/80">
            {format(parseISO(today.date), "EEEE, d MMMM yyyy", { locale })}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-primary-50">{today.hijri.label}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-primary-100/80">
            <MapPin size={13} aria-hidden="true" />
            {settings.city} · {settings.zone_label}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={onOpenMonth}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <CalendarRange size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Jadwal sebulan</span>
            <span className="sm:hidden">Sebulan</span>
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Pengaturan ibadah"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <Settings2 size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {next && (
        <div className="mt-4" aria-live="polite">
          <p className="text-xs uppercase tracking-wide text-primary-100/70">
            {next.tomorrow ? "Berikutnya · besok" : "Berikutnya"}
          </p>
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl font-bold sm:text-3xl">{next.label}</span>
            <span className="text-2xl font-light tabular-nums sm:text-3xl">{next.time}</span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">
              {countdownLabel(next.minutesLeft)}
            </span>
          </p>
        </div>
      )}

      {today.fasting && (
        <p className="mt-3 inline-flex rounded-full bg-amber-300/20 px-2.5 py-1 text-xs font-semibold text-amber-100">
          Hari ini: {today.fasting.name}
          {!today.fasting.wajib && " (sunnah)"}
        </p>
      )}

      <h2 id="prayer-times-title" className="sr-only">
        Jadwal sholat hari ini
      </h2>
      <ol className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {SCHEDULE_TIMES.map((t) => {
          const isNext = next && !next.tomorrow && next.key === t.key;
          const isCurrent = current === t.key;
          return (
            <li
              key={t.key}
              aria-current={isCurrent ? "time" : undefined}
              className={cn(
                "rounded-xl px-1 py-2 text-center",
                isNext
                  ? "bg-white text-primary-900"
                  : isCurrent
                    ? "bg-white/20"
                    : t.prayer
                      ? "bg-white/10"
                      : "bg-white/5 text-primary-100/80",
              )}
            >
              <span className="block text-[11px] font-medium leading-tight">{t.label}</span>
              <span className="block text-sm font-semibold tabular-nums">{today.times[t.key]}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
