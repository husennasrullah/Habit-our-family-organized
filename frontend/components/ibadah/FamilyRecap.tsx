"use client";

import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { Flame, Users } from "lucide-react";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { cn } from "@/lib/utils";
import { recapMember } from "@/lib/ibadah";
import type { FamilyMember, IbadahLog } from "@/types";

const cellTone = (count: number) =>
  count === 5
    ? "bg-primary-600 text-white"
    : count >= 3
      ? "bg-primary-200 text-primary-900 dark:bg-primary-800 dark:text-primary-50"
      : count > 0
        ? "bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200"
        : "bg-muted text-muted-foreground";

/**
 * Rekap 7 hari per anggota: sholat wajib per hari, total, tilawah, puasa dan hari penuh berturut-turut.
 * Disusun sebagai daftar (bukan tabel lebar) agar muat di layar HP tanpa digeser.
 */
export function FamilyRecap({
  members,
  logs,
  days,
  today,
}: {
  members: FamilyMember[];
  logs: IbadahLog[];
  days: string[];
  today: string;
}) {
  const rows = members
    .filter((m) => m.role !== "view_only")
    .map((m) => ({ member: m, recap: recapMember(logs, m.id, days) }));

  return (
    <section aria-labelledby="family-recap-title" className="rounded-2xl border border-border bg-card p-4">
      <h2 id="family-recap-title" className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Users size={17} className="text-primary-600 dark:text-primary-300" aria-hidden="true" />
        Rekap keluarga 7 hari
      </h2>
      <p className="text-xs text-muted-foreground">Angka di kotak = sholat wajib yang dicentang (dari 5).</p>

      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada anggota yang bisa mencatat.</p>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-muted-foreground" aria-hidden="true">
            {days.map((d) => (
              <span
                key={d}
                className={cn("leading-tight", d === today && "font-semibold text-primary-700 dark:text-primary-300")}
              >
                <span className="block text-[10px]">{format(parseISO(d), "EEE", { locale }).slice(0, 3)}</span>
                <span className="block text-xs">{format(parseISO(d), "d")}</span>
              </span>
            ))}
          </div>
          <ul className="mt-1">
            {rows.map(({ member, recap }) => (
              <li key={member.id} className="border-t border-border py-3 first:border-t-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="block h-7 w-7 shrink-0 overflow-hidden rounded-full">
                      <MemberAvatar member={member} size={28} />
                    </span>
                    <span className="truncate text-sm font-medium text-foreground">{member.name}</span>
                  </span>
                  <span className="shrink-0 text-right text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground tabular-nums">{recap.prayers}</span>/
                    {days.length * 5} sholat · {recap.tilawah} hlm · {recap.fasting} puasa
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-7 gap-1">
                  {recap.perDay.map((count, i) => (
                    <span
                      key={days[i]}
                      className={cn(
                        "flex h-7 items-center justify-center rounded-lg text-xs font-semibold tabular-nums",
                        cellTone(count),
                      )}
                      aria-label={`${format(parseISO(days[i]), "EEEE d MMM", { locale })}: ${count} dari 5 sholat`}
                    >
                      {count}
                    </span>
                  ))}
                </div>
                {recap.streak >= 2 && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    <Flame size={12} aria-hidden="true" />
                    {recap.streak} hari berturut-turut sholat 5 waktu penuh
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
