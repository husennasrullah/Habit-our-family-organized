"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Skeleton } from "@/components/ui/skeleton";
import { usePrayerSchedule } from "@/hooks/useIbadah";
import { cn } from "@/lib/utils";
import type { ScheduleTimeName } from "@/types";

const COLUMNS: { key: ScheduleTimeName; label: string }[] = [
  { key: "imsak", label: "Imsak" },
  { key: "subuh", label: "Subuh" },
  { key: "terbit", label: "Terbit" },
  { key: "dzuhur", label: "Dzuhur" },
  { key: "ashar", label: "Ashar" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isya", label: "Isya" },
];

function monthStart(date: string, shift: number) {
  const d = new Date(`${date.slice(0, 7)}-01T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + shift);
  return d.toISOString().slice(0, 10);
}

function daysInMonth(start: string) {
  const d = new Date(`${start}T12:00:00Z`);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}

export function MonthlyScheduleModal({
  today,
  city,
  zoneLabel,
  onClose,
}: {
  today: string;
  city: string;
  zoneLabel: string;
  onClose: () => void;
}) {
  const [shift, setShift] = useState(0);
  const start = monthStart(today, shift);
  const schedule = usePrayerSchedule(start, daysInMonth(start));

  return (
    <ModalFrame className="fixed inset-0 z-50 flex items-center justify-center p-4" onClose={onClose}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-2xl bg-card shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-border p-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground">
              Jadwal sholat {format(parseISO(start), "MMMM yyyy", { locale })}
            </h2>
            <p className="text-xs text-muted-foreground">
              {city} · {zoneLabel} · metode Kemenag RI
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              onClick={() => setShift((s) => s - 1)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              onClick={() => setShift((s) => s + 1)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              aria-label="Tutup"
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="overflow-auto p-2 sm:p-4">
          {schedule.isPending ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-7 w-full rounded-lg" />
              ))}
            </div>
          ) : schedule.isError ? (
            <p className="p-4 text-sm text-muted-foreground">Jadwal belum bisa dimuat.</p>
          ) : (
            <table className="w-full min-w-[520px] text-xs tabular-nums">
              <thead className="sticky top-0 bg-card text-muted-foreground">
                <tr>
                  <th scope="col" className="px-2 py-2 text-left font-medium">
                    Tanggal
                  </th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} scope="col" className="px-1 py-2 text-center font-medium">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(schedule.data ?? []).map((day, index) => (
                  <tr
                    key={day.date}
                    aria-current={day.date === today ? "date" : undefined}
                    className={cn(
                      "border-t border-border",
                      day.date === today && "bg-primary-50 font-semibold dark:bg-primary-950/50",
                    )}
                  >
                    <th scope="row" className="whitespace-nowrap px-2 py-1.5 text-left font-medium text-foreground">
                      {format(parseISO(day.date), "EEE d", { locale })}
                      <span className="ml-1 font-normal text-muted-foreground">
                        {day.hijri.day}
                        {(index === 0 || day.hijri.day === 1) &&
                          ` ${day.hijri.label.split(" ").slice(1, -2).join(" ")}`}
                      </span>
                    </th>
                    {COLUMNS.map((c) => (
                      <td key={c.key} className="px-1 py-1.5 text-center text-foreground">
                        {day.times[c.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}
