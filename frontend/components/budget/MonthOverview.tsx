"use client";

import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Receipt,
} from "lucide-react";
import { rupiah } from "@/lib/finance";
import { cn } from "@/lib/utils";

/** Kartu utama "Bulan ini": sisa uang, uang masuk/keluar, dan pemakaian batas. */
export function MonthOverview({
  period,
  income,
  spent,
  allocated,
  loading,
  error,
  onPrev,
  onNext,
  onSetLimit,
  onAddIncome,
  billsDue,
}: {
  period: string;
  income: number;
  spent: number;
  allocated: number;
  loading: boolean;
  error: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSetLimit: () => void;
  onAddIncome: () => void;
  /** Tagihan aktif yang belum dibayar sampai akhir bulan (hanya bulan berjalan). */
  billsDue?: { total: number; count: number; overdue: number };
}) {
  const net = Math.round((income - spent) * 100) / 100;
  const hasIncome = income > 0;
  const limitPct = allocated > 0 ? Math.round((spent / allocated) * 100) : 0;
  const over = allocated > 0 && spent > allocated;
  const show = (v: string) => (error ? "—" : loading ? "…" : v);

  return (
    <section
      aria-labelledby="finance-overview-title"
      className="overflow-hidden rounded-2xl border border-primary-900/10 bg-gradient-to-br from-primary-900 via-primary-800 to-primary-950 text-white shadow-sm dark:border-primary-300/15"
    >
      <div className="flex items-center justify-between gap-2 px-2 pt-2">
        <button
          type="button"
          aria-label="Bulan sebelumnya"
          onClick={onPrev}
          className="rounded-xl p-2 text-primary-100/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h2
          id="finance-overview-title"
          className="text-sm font-semibold capitalize text-primary-50"
        >
          {period}
        </h2>
        <button
          type="button"
          aria-label="Bulan berikutnya"
          onClick={onNext}
          className="rounded-xl p-2 text-primary-100/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="px-4 pb-4 pt-1 sm:px-5" aria-live="polite">
        <p className="text-xs font-medium text-primary-100/75">
          {hasIncome ? "Sisa uang bulan ini" : "Total pengeluaran"}
        </p>
        <p
          className={cn(
            "mt-1 break-words text-3xl font-bold tracking-tight tabular-nums",
            hasIncome && net < 0 && "text-red-200",
          )}
        >
          {show(
            hasIncome
              ? `${net < 0 ? "−" : ""}${rupiah(Math.abs(net))}`
              : rupiah(spent),
          )}
        </p>
        {!loading && !error && (
          <p className="mt-1 text-xs text-primary-100/75">
            {hasIncome ? (
              net < 0 ? (
                "Pengeluaran lebih besar dari pemasukan bulan ini."
              ) : (
                "Pemasukan dikurangi pengeluaran."
              )
            ) : (
              <>
                Belum ada pemasukan tercatat.{" "}
                <button
                  type="button"
                  onClick={onAddIncome}
                  className="font-semibold text-white underline underline-offset-2"
                >
                  Catat pemasukan
                </button>{" "}
                supaya sisa uang terlihat.
              </>
            )}
          </p>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-white/10 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-primary-100/80">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-200">
                <ArrowDownLeft className="h-3 w-3" />
              </span>
              Masuk
            </dt>
            <dd className="mt-1 truncate text-base font-semibold tabular-nums">
              {show(rupiah(income))}
            </dd>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-primary-100/80">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-400/20 text-red-200">
                <ArrowUpRight className="h-3 w-3" />
              </span>
              Keluar
            </dt>
            <dd className="mt-1 truncate text-base font-semibold tabular-nums">
              {show(rupiah(spent))}
            </dd>
          </div>
        </dl>

        {billsDue && billsDue.count > 0 && (
          <Link
            href="/bills"
            className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs transition-colors hover:bg-white/15"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-primary-100/85">
              <Receipt className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                Tagihan belum dibayar ({billsDue.count}
                {billsDue.overdue > 0 ? `, ${billsDue.overdue} telat` : ""})
              </span>
            </span>
            <span
              className={cn(
                "shrink-0 font-semibold tabular-nums",
                billsDue.overdue > 0 ? "text-red-200" : "text-white",
              )}
            >
              {rupiah(billsDue.total)}
            </span>
          </Link>
        )}

        {!loading && !error && (
          <div className="mt-4">
            {allocated > 0 ? (
              <>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
                  <span className="text-primary-100/80">
                    Batas belanja {rupiah(allocated)}
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      over ? "text-red-200" : "text-primary-50",
                    )}
                  >
                    {over
                      ? `Lebih ${rupiah(spent - allocated)}`
                      : `Sisa ${rupiah(allocated - spent)}`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Batas belanja terpakai"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(limitPct, 100)}
                  aria-valuetext={`${limitPct}% terpakai`}
                  className="h-2 overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      over
                        ? "bg-red-400"
                        : limitPct >= 80
                          ? "bg-amber-300"
                          : "bg-emerald-300",
                    )}
                    style={{ width: `${Math.min(limitPct, 100)}%` }}
                  />
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={onSetLimit}
                className="w-full rounded-xl border border-dashed border-white/25 px-3 py-2 text-left text-xs text-primary-100/85 transition-colors hover:bg-white/10"
              >
                Belum ada batas belanja.{" "}
                <span className="font-semibold text-white">Atur batas</span>{" "}
                biar tahu kapan harus mengerem.
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
