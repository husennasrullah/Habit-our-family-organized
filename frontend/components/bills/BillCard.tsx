"use client";

import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import {
  CheckCircle2,
  History,
  Pause,
  Pencil,
  Play,
  Trash2,
  UserRound,
} from "lucide-react";
import { CategoryIcon } from "@/components/budget/CategoryIcon";
import { ActionMenu } from "@/components/shared/ActionMenu";
import { CalendarDateLink } from "@/components/shared/CalendarDateLink";
import { cn } from "@/lib/utils";
import { rupiah } from "@/lib/finance";
import {
  billDueLabel,
  billState,
  canPayNow,
  cycleLabel,
  paidThisMonth,
} from "@/lib/bills";
import type { Bill } from "@/types";

const tone = {
  overdue: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-200",
  soon: "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200",
  paid: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200",
  upcoming: "bg-muted text-muted-foreground",
  paused: "bg-muted text-muted-foreground",
};

const day = (d: string, pattern: string) =>
  format(parseISO(d.slice(0, 10)), pattern, { locale });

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
  const lunas = bill.is_active && paidThisMonth(bill, today);
  const payable = canPayNow(bill, today);
  const schedule =
    bill.cycle === "yearly"
      ? `tiap ${day(due, "d MMM")}`
      : `tiap tgl ${bill.due_day}`;

  return (
    <article
      data-calendar-record={bill.id}
      className={cn(
        "flex flex-col rounded-2xl border bg-card p-4",
        state === "overdue"
          ? "border-red-200 dark:border-red-900"
          : "border-border",
        state === "paused" && "opacity-70",
      )}
    >
      <div className="flex items-start gap-3">
        <CategoryIcon category={bill.category} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">{bill.name}</h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {cycleLabel(bill.cycle)} · {schedule}
          </p>
        </div>
        <div className="flex shrink-0 items-start gap-0.5">
          <p className="pt-0.5 text-sm font-semibold tabular-nums">
            {rupiah(bill.amount)}
          </p>
          <div className="-mr-2 -mt-1.5">
            <ActionMenu
              label={`Aksi ${bill.name}`}
              items={[
                {
                  label: "Bayar lebih awal",
                  icon: CheckCircle2,
                  onSelect: onPay,
                  hidden: !bill.is_active || payable,
                },
                {
                  label: "Riwayat pembayaran",
                  icon: History,
                  onSelect: onHistory,
                },
                { label: "Ubah tagihan", icon: Pencil, onSelect: onEdit },
                {
                  label: bill.is_active ? "Jeda pengingat" : "Aktifkan lagi",
                  icon: bill.is_active ? Pause : Play,
                  onSelect: onToggleActive,
                },
                {
                  label: "Hapus tagihan",
                  icon: Trash2,
                  onSelect: onDelete,
                  danger: true,
                },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        {lunas && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold",
              tone.paid,
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Lunas {day(bill.last_payment!.due_date, "MMMM")}
          </span>
        )}
        {state !== "paid" && (
          <span
            className={cn("rounded-full px-2.5 py-1 font-semibold", tone[state])}
          >
            {billDueLabel(bill, today)}
          </span>
        )}
        {bill.is_active && (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <CalendarDateLink date={due} source="bill">
              {state === "paid" ? "Berikutnya " : ""}
              {day(due, "d MMM yyyy")}
            </CalendarDateLink>
          </span>
        )}
      </div>

      {(payerName || bill.notes) && (
        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
          {payerName && (
            <p className="flex items-center gap-1">
              <UserRound className="h-3.5 w-3.5" />
              {payerName}
            </p>
          )}
          {bill.notes && <p className="line-clamp-2">{bill.notes}</p>}
        </div>
      )}

      <div className="mt-auto pt-4">
        {!bill.is_active ? (
          <button
            type="button"
            onClick={onToggleActive}
            className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted"
          >
            <Play className="h-4 w-4" />
            Aktifkan lagi
          </button>
        ) : payable ? (
          <button
            type="button"
            onClick={onPay}
            className={cn(
              "inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-white",
              state === "overdue"
                ? "bg-red-600 hover:bg-red-700"
                : "bg-primary-600 hover:bg-primary-700",
            )}
          >
            <CheckCircle2 className="h-4 w-4" />
            Tandai sudah dibayar
          </button>
        ) : bill.last_payment ? (
          <p className="border-t border-border pt-3 text-xs text-muted-foreground">
            Terakhir dibayar {day(bill.last_payment.paid_date, "d MMM yyyy")} ·{" "}
            <span className="font-medium text-foreground tabular-nums">
              {rupiah(bill.last_payment.amount)}
            </span>
          </p>
        ) : (
          <p className="border-t border-border pt-3 text-xs text-muted-foreground">
            Tombol bayar muncul 14 hari sebelum jatuh tempo.
          </p>
        )}
      </div>
    </article>
  );
}
