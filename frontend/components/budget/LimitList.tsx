"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { CategoryIcon } from "@/components/budget/CategoryIcon";
import { rupiah, type LimitRow } from "@/lib/finance";
import { cn } from "@/lib/utils";

const VISIBLE = 5;

/** Daftar batas per kategori; ketuk baris untuk mengatur/ubah batasnya. */
export function LimitList({
  rows,
  onEdit,
  onAdd,
}: {
  rows: LimitRow[];
  onEdit: (row: LimitRow) => void;
  onAdd: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? rows : rows.slice(0, VISIBLE);

  return (
    <section
      aria-labelledby="limit-title"
      className="rounded-2xl border border-border bg-card"
    >
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
        <div>
          <h2 id="limit-title" className="text-sm font-semibold">
            Batas per kategori
          </h2>
          <p className="text-xs text-muted-foreground">
            Ketuk kategori untuk mengatur batasnya.
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50 dark:text-primary-200 dark:hover:bg-primary-950"
        >
          <Plus className="h-3.5 w-3.5" />
          Atur batas
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="px-4 pb-5 pt-2 text-sm text-muted-foreground">
          Belum ada pengeluaran atau batas bulan ini.
        </p>
      ) : (
        <ul className="px-2 pb-2">
          {shown.map((row) => {
            const bar = Math.min(row.percent, 100);
            return (
              <li key={row.category}>
                <button
                  type="button"
                  data-calendar-record={row.budget?.id}
                  onClick={() => onEdit(row)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-muted"
                >
                  <CategoryIcon category={row.category} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {row.category}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 text-xs font-semibold tabular-nums",
                          row.status === "over"
                            ? "text-red-600 dark:text-red-300"
                            : row.status === "warn"
                              ? "text-amber-600 dark:text-amber-300"
                              : row.status === "none"
                                ? "text-muted-foreground"
                                : "text-foreground",
                        )}
                      >
                        {row.status === "none"
                          ? "Tanpa batas"
                          : row.status === "over"
                            ? `Lebih ${rupiah(row.spent - row.limit)}`
                            : `Sisa ${rupiah(row.limit - row.spent)}`}
                      </span>
                    </span>
                    {row.status === "none" ? (
                      <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">
                        {rupiah(row.spent)} terpakai
                      </span>
                    ) : (
                      <>
                        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                          <span
                            className={cn(
                              "block h-full rounded-full",
                              row.status === "over"
                                ? "bg-red-500"
                                : row.status === "warn"
                                  ? "bg-amber-500"
                                  : "bg-primary-500",
                            )}
                            style={{ width: `${bar}%` }}
                          />
                        </span>
                        <span className="mt-1 block text-[11px] text-muted-foreground tabular-nums">
                          {rupiah(row.spent)} dari {rupiah(row.limit)} ·{" "}
                          {row.percent}%
                        </span>
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {rows.length > VISIBLE && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full border-t border-border py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          {expanded ? "Tampilkan lebih sedikit" : `Lihat semua (${rows.length})`}
        </button>
      )}
    </section>
  );
}
