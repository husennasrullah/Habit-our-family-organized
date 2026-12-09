"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/budget/MoneyInput";
import { EXPENSE_CATEGORIES, rupiah } from "@/lib/finance";
import { cn } from "@/lib/utils";
import type { Budget } from "@/types";

export interface LimitValues {
  category: string;
  amount: number;
}

/** Atur batas pengeluaran satu kategori untuk bulan yang sedang dilihat. */
export function LimitModal({
  budget,
  initialCategory,
  categories,
  usedCategories,
  spent,
  period,
  pending,
  onSave,
  onDelete,
  onClose,
}: {
  budget?: Budget;
  initialCategory?: string;
  categories: string[];
  /** Kategori yang sudah punya batas (disembunyikan saat membuat baru). */
  usedCategories: string[];
  spent: (category: string) => number;
  period: string;
  pending: boolean;
  onSave: (values: LimitValues) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [category, setCategory] = useState(
    budget?.category ?? initialCategory ?? "",
  );
  const [amount, setAmount] = useState<number | null>(budget?.amount ?? null);
  const [error, setError] = useState("");
  const fixed = !!budget || !!initialCategory;
  const options = Array.from(new Set([...EXPENSE_CATEGORIES, ...categories]))
    .filter((c) => !usedCategories.includes(c));
  const used = category ? spent(category) : 0;

  return (
    <ModalFrame
      onClose={onClose}
      className="finance-dialog fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!category) return setError("Pilih kategori.");
          if (amount === null || amount <= 0)
            return setError("Isi batas lebih dari Rp 0.");
          setError("");
          onSave({ category, amount });
        }}
        className="finance-dialog-card relative z-10 w-full max-w-sm rounded-2xl bg-card p-4 shadow-xl"
      >
        <div className="mb-1 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">
              {budget ? "Ubah batas" : "Atur batas pengeluaran"}
            </h2>
            <p className="mt-0.5 text-xs capitalize text-muted-foreground">
              {period}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-muted-foreground">
          Batas = jumlah maksimal yang ingin dipakai untuk satu kategori dalam
          sebulan. Pengeluaran tetap bisa dicatat walau melewati batas.
        </p>

        {fixed ? (
          <p className="mb-4 rounded-xl bg-muted px-3 py-2 text-sm font-semibold">
            {category}
          </p>
        ) : (
          <div className="mb-4">
            <span className="mb-1.5 block text-xs font-medium" id="limit-cat">
              Kategori
            </span>
            {options.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Semua kategori sudah punya batas.
              </p>
            ) : (
              <div
                role="radiogroup"
                aria-labelledby="limit-cat"
                className="flex flex-wrap gap-1.5"
              >
                {options.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={category === c}
                    onClick={() => setCategory(c)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      category === c
                        ? "border-primary-600 bg-primary-600 text-white"
                        : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <label htmlFor="limit-amount" className="mb-1 block text-xs font-medium">
          Batas per bulan
        </label>
        <MoneyInput
          id="limit-amount"
          size="lg"
          value={amount}
          onChange={setAmount}
          quick={[100_000, 500_000, 1_000_000]}
          autoFocus={fixed}
        />
        {category && used > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Sudah terpakai bulan ini: {rupiah(used)}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center gap-2">
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={pending}
              className="rounded-lg px-2 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-950/40"
            >
              Hapus batas
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </div>
      </form>
    </ModalFrame>
  );
}
