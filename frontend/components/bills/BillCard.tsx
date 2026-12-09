"use client";

import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { CheckCircle2, History, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { CalendarDateLink } from "@/components/shared/CalendarDateLink";
import { cn } from "@/lib/utils";
import { rupiah } from "@/lib/finance";
import { billDueLabel, billState, cycleLabel } from "@/lib/bills";
import type { Bill } from "@/types";

const tone = {
  overdue: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-200",
  soon: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  upcoming: "bg-muted text-muted-foreground",
  paused: "bg-muted text-muted-foreground",
};

const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-neutral-200 dark:hover:bg-neutral-700";

export function BillCard({
  bill,
  today,
  payerName,
  onPay,
  onEdit,
  onHistory,
  onToggleActive,
  onDelete,
}: {
  bill: Bill;
  today: string;
  payerName?: string;
  onPay: () => void;
  onEdit: () => void;
  onHistory: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}) {
  const state = billState(bill, today);
  const due = bill.next_due_date.slice(0, 10);
  return (
    <article
      data-calendar-record={bill.id}
      className={cn(
        "rounded-2xl border bg-card p-4",
        state === "overdue" ? "border-red-200 dark:border-red-900" : "border-border",
        state === "paused" && "opacity-75",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">{bill.name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {cycleLabel(bill.cycle)} · {bill.category}
            {payerName ? ` · ${payerName}` : ""}
          </p>
        </div>
        <p className="shrink-0 text-base font-semibold text-foreground">{rupiah(bill.amount)}</p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className={cn("rounded-full px-2.5 py-1 font-semibold", tone[state])}>
          {billDueLabel(bill, today)}
        </span>
        {bill.is_active && (
          <CalendarDateLink date={due} source="bill">
            {format(parseISO(due), "d MMM yyyy", { locale })}
          </CalendarDateLink>
        )}
      </div>
      {bill.notes && (
        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{bill.notes}</p>
      )}
      {bill.last_payment && (
        <p className="mt-2 text-xs text-muted-foreground">
          Terakhir dibayar {format(parseISO(bill.last_payment.paid_date.slice(0, 10)), "d MMM yyyy", { locale })} ·{" "}
          {rupiah(bill.last_payment.amount)}
        </p>
      )}

      <div className="mt-4 flex items-center gap-2">
        {bill.is_active ? (
          <button
            type="button"
            onClick={onPay}
            className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-3 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <CheckCircle2 size={16} />
            Sudah dibayar
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleActive}
            className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted"
          >
            <Play size={16} />
            Aktifkan lagi
          </button>
        )}
        <button type="button" onClick={onHistory} className={iconButton} aria-label={`Riwayat ${bill.name}`}>
          <History size={16} />
        </button>
        <button type="button" onClick={onEdit} className={iconButton} aria-label={`Ubah ${bill.name}`}>
          <Pencil size={16} />
        </button>
        {bill.is_active && (
          <button type="button" onClick={onToggleActive} className={iconButton} aria-label={`Jeda ${bill.name}`}>
            <Pause size={16} />
          </button>
        )}
        <button
          type="button"
          onClick={onDelete}
          className={cn(iconButton, "text-red-600")}
          aria-label={`Hapus ${bill.name}`}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}
