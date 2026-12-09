"use client";

import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { MoonStar } from "lucide-react";
import { daysUntil, daysUntilLabel } from "@/lib/ibadah";
import type { IslamicDay } from "@/types";

export function IslamicDaysCard({ days, today }: { days: IslamicDay[]; today: string }) {
  return (
    <section aria-labelledby="islamic-days-title" className="rounded-2xl border border-border bg-card p-4">
      <h2 id="islamic-days-title" className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <MoonStar size={17} className="text-primary-600 dark:text-primary-300" aria-hidden="true" />
        Hari besar Islam
      </h2>
      <ul className="mt-2">
        {days.slice(0, 5).map((d) => (
          <li
            key={`${d.date}-${d.name}`}
            className="flex items-start justify-between gap-3 border-t border-border py-2.5 first:border-t-0"
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{d.name}</span>
              <span className="block text-xs text-muted-foreground">
                {format(parseISO(d.date), "EEEE, d MMM yyyy", { locale })} · {d.hijri}
              </span>
              {d.note && <span className="block text-[11px] text-muted-foreground">{d.note}</span>}
            </span>
            <span className="shrink-0 rounded-lg bg-muted px-2 py-1 text-xs font-semibold text-foreground">
              {daysUntilLabel(daysUntil(d.date, today))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-[11px] text-muted-foreground">
        Perkiraan kalender Hijriah; tanggal resmi mengikuti sidang isbat.
      </p>
    </section>
  );
}
