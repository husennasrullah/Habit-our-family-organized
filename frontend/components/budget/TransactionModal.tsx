"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Loader2, Trash2, X } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/budget/MoneyInput";
import { localDateKey } from "@/lib/dashboard";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/finance";
import { cn } from "@/lib/utils";
import type { Expense, Income, ShoppingItem } from "@/types";

export type TransactionKind = "expense" | "income";
export interface TransactionValues {
  amount: number;
  category: string;
  description: string;
  date: string;
}

const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/20";

/**
 * Satu form untuk pengeluaran dan pemasukan. Jenis hanya bisa dipilih saat
 * mencatat baru; saat mengedit atau menyelesaikan belanja jenisnya tetap.
 */
export function TransactionModal({
  kind: initialKind = "expense",
  expense,
  income,
  shoppingItems,
  extraCategories = [],
  saving,
  deleting,
  onClose,
  onSave,
  onDelete,
}: {
  kind?: TransactionKind;
  expense?: Expense;
  income?: Income;
  shoppingItems?: ShoppingItem[];
  extraCategories?: string[];
  saving: boolean;
  deleting?: boolean;
  onClose: () => void;
  onSave: (kind: TransactionKind, values: TransactionValues) => void;
  onDelete?: () => void;
}) {
  const editing = expense ?? income;
  const lockedKind = !!editing || !!shoppingItems;
  const [kind, setKind] = useState<TransactionKind>(
    income ? "income" : expense || shoppingItems ? "expense" : initialKind,
  );
  const [amount, setAmount] = useState<number | null>(editing?.amount ?? null);
  const [category, setCategory] = useState(
    editing?.category ?? (shoppingItems ? "Belanja Rumah" : ""),
  );
  const [description, setDescription] = useState(editing?.description ?? "");
  const [date, setDate] = useState(
    editing?.date.slice(0, 10) ?? localDateKey(new Date()),
  );
  const [error, setError] = useState("");

  const base = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const options = Array.from(
    new Set([
      ...base,
      ...(kind === "expense" ? extraCategories : []),
      ...(category ? [category] : []),
    ]),
  );
  const title = shoppingItems
    ? "Selesaikan belanja"
    : editing
      ? kind === "income"
        ? "Edit pemasukan"
        : "Edit pengeluaran"
      : "Catat transaksi";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (amount === null || amount <= 0)
      return setError("Isi nominal lebih dari Rp 0.");
    if (Math.abs(amount * 100 - Math.round(amount * 100)) > 0.001)
      return setError("Nominal maksimal dua angka di belakang koma.");
    if (!category) return setError("Pilih kategori.");
    if (!date) return setError("Isi tanggal.");
    if (description.trim().length > 200)
      return setError("Keterangan maksimal 200 karakter.");
    setError("");
    onSave(kind, {
      amount,
      category,
      description: description.trim(),
      date,
    });
  }

  return (
    <ModalFrame
      className="finance-dialog fixed inset-0 z-50 flex items-center justify-center p-4"
      onClose={onClose}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        onSubmit={submit}
        noValidate
        className="finance-dialog-card relative z-10 w-full max-w-sm rounded-2xl bg-card shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-4 py-4">
          {!lockedKind && (
            <div
              role="radiogroup"
              aria-label="Jenis transaksi"
              className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
            >
              {(
                [
                  ["expense", "Uang keluar", ArrowUpRight],
                  ["income", "Uang masuk", ArrowDownLeft],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={kind === value}
                  onClick={() => {
                    if (kind === value) return;
                    setKind(value);
                    setCategory("");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors",
                    kind === value
                      ? value === "income"
                        ? "bg-card text-emerald-700 shadow-sm dark:text-emerald-300"
                        : "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          )}

          {shoppingItems && (
            <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">
              {shoppingItems.length} barang:{" "}
              <span className="text-foreground">
                {shoppingItems.map((i) => i.name).join(", ")}
              </span>
              . Isi total sesuai struk.
            </p>
          )}

          <div>
            <label
              htmlFor="trx-amount"
              className="mb-1 block text-xs font-medium"
            >
              Nominal
            </label>
            <MoneyInput
              id="trx-amount"
              size="lg"
              value={amount}
              onChange={setAmount}
              quick={!editing}
              autoFocus={!editing}
              invalid={!!error && (amount === null || amount <= 0)}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium" id="trx-cat-label">
              Kategori
            </span>
            <div
              role="radiogroup"
              aria-labelledby="trx-cat-label"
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
                      ? kind === "income"
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-primary-600 bg-primary-600 text-white"
                      : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <div className="min-w-0">
              <label
                htmlFor="trx-desc"
                className="mb-1 block text-xs font-medium"
              >
                Keterangan
              </label>
              <input
                id="trx-desc"
                value={description}
                maxLength={200}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  kind === "income" ? "cth. Gaji Desember" : "Opsional"
                }
                className={fieldClass}
              />
            </div>
            <div>
              <label
                htmlFor="trx-date"
                className="mb-1 block text-xs font-medium"
              >
                Tanggal
              </label>
              <input
                id="trx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={cn(fieldClass, "w-[9.5rem]")}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-border px-4 py-3">
          {editing && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting || saving}
              className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-950/40"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Hapus
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={saving || deleting}>
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {shoppingItems ? "Catat belanja" : "Simpan"}
            </Button>
          </div>
        </div>
      </form>
    </ModalFrame>
  );
}
