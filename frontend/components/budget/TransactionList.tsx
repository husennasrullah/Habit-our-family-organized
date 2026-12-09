"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { CategoryIcon } from "@/components/budget/CategoryIcon";
import { Button } from "@/components/ui/button";
import {
  groupByDay,
  rupiah,
  type Transaction,
} from "@/lib/finance";
import { cn } from "@/lib/utils";

type Filter = "all" | "income" | "expense";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "income", label: "Masuk" },
  { value: "expense", label: "Keluar" },
];

/** Riwayat transaksi bulan ini, dikelompokkan per tanggal. */
export function TransactionList({
  transactions,
  today,
  onOpen,
  onAdd,
}: {
  transactions: Transaction[];
  today: string;
  onOpen: (t: Transaction) => void;
  onAdd: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const filtered =
    filter === "all"
      ? transactions
      : transactions.filter((t) => t.kind === filter);
  const days = groupByDay(filtered, today);

  return (
    <section
      aria-labelledby="trx-title"
      className="rounded-2xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-4">
        <h2 id="trx-title" className="text-sm font-semibold">
          Transaksi
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
            {transactions.length}
          </span>
        </h2>
        <div
          role="radiogroup"
          aria-label="Saring transaksi"
          className="flex rounded-lg bg-muted p-0.5"
        >
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                filter === f.value
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {days.length === 0 ? (
        <div className="px-4 pb-8 pt-6 text-center">
          <Wallet className="mx-auto h-8 w-8 text-primary-600 dark:text-primary-300" />
          <p className="mt-2 text-sm font-medium">
            {filter === "income"
              ? "Belum ada pemasukan bulan ini"
              : filter === "expense"
                ? "Belum ada pengeluaran bulan ini"
                : "Belum ada transaksi bulan ini"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Catat uang masuk dan keluar supaya keuangan keluarga mudah dipantau.
          </p>
          <Button className="mt-4" onClick={onAdd}>
            Catat transaksi
          </Button>
        </div>
      ) : (
        <div className="pb-2">
          {days.map((day) => (
            <div key={day.date}>
              <div className="flex items-baseline justify-between gap-2 bg-muted/50 px-4 py-1.5 text-xs">
                <span className="font-semibold capitalize text-muted-foreground">
                  {day.label}
                </span>
                <span className="flex gap-2 tabular-nums text-muted-foreground">
                  {day.income > 0 && (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      +{rupiah(day.income)}
                    </span>
                  )}
                  {day.expense > 0 && <span>−{rupiah(day.expense)}</span>}
                </span>
              </div>
              <ul className="px-2">
                {day.items.map((t) => (
                  <li key={`${t.kind}-${t.id}`}>
                    <button
                      type="button"
                      data-calendar-record={t.id}
                      onClick={() => onOpen(t)}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-muted"
                    >
                      <CategoryIcon category={t.category} kind={t.kind} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {(t.kind === "expense" && t.source.bill_name) ||
                            t.description ||
                            t.category}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {t.kind === "expense" && t.source.bill_name
                            ? `Tagihan · ${t.category}`
                            : t.description
                              ? t.category
                              : t.kind === "income"
                                ? "Pemasukan"
                                : "Pengeluaran"}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 text-sm font-semibold tabular-nums",
                          t.kind === "income"
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-foreground",
                        )}
                      >
                        {t.kind === "income" ? "+" : "−"}
                        {rupiah(t.amount)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
