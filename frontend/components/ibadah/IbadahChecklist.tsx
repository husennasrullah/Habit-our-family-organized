"use client";

import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { BookOpen, Check, Lock, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRAYERS, SUNNAH_ITEMS, prayerCount, prayerOpen } from "@/lib/ibadah";
import type { IbadahLog, IbadahLogPatch, PrayerScheduleDay } from "@/types";

export interface ChecklistMember {
  id: string;
  name: string;
  self: boolean;
}

const chip =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function IbadahChecklist({
  members,
  memberId,
  onSelectMember,
  days,
  date,
  onSelectDate,
  today,
  minutes,
  schedule,
  log,
  logsFor,
  readOnly,
  onPatch,
}: {
  members: ChecklistMember[];
  memberId: string;
  onSelectMember: (id: string) => void;
  days: string[];
  date: string;
  onSelectDate: (date: string) => void;
  today: string;
  minutes: number;
  schedule?: PrayerScheduleDay;
  log: IbadahLog;
  logsFor: (date: string) => IbadahLog | undefined;
  readOnly: boolean;
  onPatch: (patch: IbadahLogPatch) => void;
}) {
  const done = prayerCount(log);
  const member = members.find((m) => m.id === memberId);
  const setTilawah = (pages: number) =>
    onPatch({ tilawah_pages: Math.max(0, Math.min(604, pages)) });

  return (
    <section aria-labelledby="ibadah-checklist-title" className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="ibadah-checklist-title" className="text-sm font-semibold text-foreground">
            Ibadah harian{member && !member.self ? ` · ${member.name}` : ""}
          </h2>
          <p className="text-xs text-muted-foreground">
            {date === today ? "Hari ini" : format(parseISO(date), "EEEE, d MMM", { locale })} ·{" "}
            {done}/5 sholat wajib
          </p>
        </div>
        {members.length > 1 && (
          <div role="radiogroup" aria-label="Catatan milik" className="flex flex-wrap gap-1.5">
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={m.id === memberId}
                onClick={() => onSelectMember(m.id)}
                className={cn(
                  chip,
                  m.id === memberId
                    ? "border-primary-600 bg-primary-600 text-white"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                {m.self ? "Saya" : m.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div role="radiogroup" aria-label="Pilih tanggal" className="mt-3 grid grid-cols-7 gap-1">
        {days.map((d) => {
          const count = prayerCount(logsFor(d));
          const selected = d === date;
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${format(parseISO(d), "EEEE d MMMM", { locale })}, ${count} dari 5 sholat`}
              onClick={() => onSelectDate(d)}
              className={cn(
                "flex flex-col items-center rounded-xl py-1.5 text-[11px] transition-colors",
                selected ? "bg-primary-50 ring-1 ring-primary-500 dark:bg-primary-950/50" : "hover:bg-muted",
              )}
            >
              <span className="text-muted-foreground">
                {d === today ? "Hari ini" : format(parseISO(d), "EEE", { locale })}
              </span>
              <span className="text-sm font-semibold text-foreground">{format(parseISO(d), "d")}</span>
              <span className="mt-0.5 flex gap-px" aria-hidden="true">
                {PRAYERS.map((p, i) => (
                  <span
                    key={p.key}
                    className={cn(
                      "h-1 w-1 rounded-full",
                      i < count ? "bg-primary-500" : "bg-neutral-200 dark:bg-neutral-700",
                    )}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-5 gap-1.5">
        {PRAYERS.map((p) => {
          const open = prayerOpen(p.key, date, today, schedule, minutes);
          const checked = log[p.key];
          return (
            <button
              key={p.key}
              type="button"
              aria-pressed={checked}
              disabled={readOnly || (!open && !checked)}
              onClick={() => onPatch({ [p.key]: !checked })}
              title={!open && !checked ? "Belum masuk waktunya" : undefined}
              className={cn(
                "flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-colors disabled:cursor-not-allowed",
                checked
                  ? "border-primary-600 bg-primary-600 text-white"
                  : open
                    ? "border-border bg-card text-foreground hover:border-primary-300 hover:bg-primary-50 dark:hover:bg-primary-950/40"
                    : "border-dashed border-border bg-muted/50 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full",
                  checked ? "bg-white/20" : "bg-muted",
                )}
                aria-hidden="true"
              >
                {checked ? <Check size={14} /> : !open ? <Lock size={12} /> : null}
              </span>
              {p.label}
              {date === today && schedule && (
                <span className={cn("text-[10px] font-normal tabular-nums", checked ? "text-white/80" : "text-muted-foreground")}>
                  {schedule.times[p.key]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="mb-2 mt-4 text-xs font-semibold text-muted-foreground">Amalan sunnah</p>
      <div className="flex flex-wrap gap-1.5">
        {SUNNAH_ITEMS.map((item) => {
          const checked = Boolean(log[item.key]);
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={checked}
              disabled={readOnly}
              onClick={() => onPatch({ [item.key]: !checked })}
              className={cn(
                chip,
                "disabled:cursor-not-allowed disabled:opacity-60",
                checked
                  ? "border-primary-200 bg-primary-50 text-primary-800 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-100"
                  : "border-border bg-card text-foreground hover:bg-muted",
              )}
            >
              {checked && <Check size={13} aria-hidden="true" />}
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2">
        <span className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-foreground">
          <BookOpen size={16} className="text-primary-600 dark:text-primary-300" aria-hidden="true" />
          Tilawah<span className="hidden sm:inline"> Al-Qur&apos;an</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Kurangi halaman"
            disabled={readOnly || log.tilawah_pages <= 0}
            onClick={() => setTilawah(log.tilawah_pages - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground shadow-sm disabled:opacity-40"
          >
            <Minus size={14} />
          </button>
          <span className="min-w-[4.5rem] text-center text-sm tabular-nums text-foreground" aria-live="polite">
            {log.tilawah_pages} halaman
          </span>
          <button
            type="button"
            aria-label="Tambah halaman"
            disabled={readOnly || log.tilawah_pages >= 604}
            onClick={() => setTilawah(log.tilawah_pages + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground shadow-sm disabled:opacity-40"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
      {readOnly && (
        <p className="mt-3 text-xs text-muted-foreground">
          Akun hanya-lihat tidak dapat mencatat ibadah.
        </p>
      )}
    </section>
  );
}
