"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useIbadahSettings, usePrayerSchedule } from "@/hooks/useIbadah";
import { cn } from "@/lib/utils";
import { PRAYERS, countdownLabel, nextPrayer, zonedNow } from "@/lib/ibadah";

/** Ringkasan dashboard: sholat berikutnya dan lima waktu hari ini. */
export function NextPrayerWidget() {
  const settings = useIbadahSettings();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const clock = settings.data ? zonedNow(settings.data.timezone, now) : null;
  const schedule = usePrayerSchedule(clock?.date, 2, !!clock);

  if (settings.isError || schedule.isError)
    return <p className="text-sm text-muted-foreground">Jadwal sholat belum bisa dimuat.</p>;
  if (!clock || schedule.isPending || !schedule.data?.[0])
    return (
      <div role="status" aria-label="Memuat jadwal sholat" className="space-y-3">
        <Skeleton className="h-10 w-2/3 rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    );

  const today = schedule.data[0];
  const next = nextPrayer(today, schedule.data[1], clock.minutes);
  return (
    <div>
      {next && (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-xl font-bold text-foreground">{next.label}</span>
          <span className="text-xl tabular-nums text-foreground">{next.time}</span>
          <span className="text-xs font-semibold text-primary-700 dark:text-primary-300">
            {next.tomorrow ? "besok · " : ""}
            {countdownLabel(next.minutesLeft)}
          </span>
        </p>
      )}
      <p className="mt-0.5 text-xs text-muted-foreground">
        {today.hijri.label} · {settings.data?.city} {settings.data?.zone_label}
      </p>
      <ol className="mt-3 grid grid-cols-5 gap-1.5">
        {PRAYERS.map((p) => (
          <li
            key={p.key}
            className={cn(
              "rounded-lg py-1.5 text-center",
              next && !next.tomorrow && next.key === p.key
                ? "bg-primary-600 text-white"
                : "bg-muted text-foreground",
            )}
          >
            <span className="block text-[11px]">{p.label}</span>
            <span className="block text-xs font-semibold tabular-nums">{today.times[p.key]}</span>
          </li>
        ))}
      </ol>
      {today.fasting && (
        <p className="mt-2 text-xs text-muted-foreground">Hari ini: {today.fasting.name}</p>
      )}
    </div>
  );
}
