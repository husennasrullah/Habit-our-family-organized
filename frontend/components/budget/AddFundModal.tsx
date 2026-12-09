"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/budget/MoneyInput";
import { rupiah } from "@/lib/finance";
import type { FinancialGoal } from "@/types";

export function AddFundModal({
  goal,
  onClose,
  onConfirm,
  isSaving,
}: {
  goal: FinancialGoal | null;
  onClose: () => void;
  onConfirm: (amount: number, note: string) => void;
  isSaving?: boolean;
}) {
  const [amount, setAmount] = useState<number | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    setAmount(null);
    setNote("");
  }, [goal?.id]);
  if (!goal) return null;

  const remaining = Math.max(goal.target_amount - goal.current_amount, 0);
  const valid = amount !== null && amount > 0;

  return (
    <ModalFrame
      className="finance-dialog fixed inset-0 z-50 flex items-center justify-center p-4"
      onClose={onClose}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onConfirm(amount, note.trim());
        }}
        className="finance-dialog-card relative z-10 w-full max-w-sm rounded-2xl bg-card p-4 shadow-xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold">Tambah dana</h2>
            <p className="truncate text-xs text-muted-foreground">
              {goal.title}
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

        <div className="mb-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-muted p-2.5">
            <p className="text-muted-foreground">Terkumpul</p>
            <p className="mt-0.5 font-semibold tabular-nums">
              {rupiah(goal.current_amount)}
            </p>
          </div>
          <div className="rounded-xl bg-muted p-2.5">
            <p className="text-muted-foreground">Kurang</p>
            <p className="mt-0.5 font-semibold tabular-nums text-primary-700 dark:text-primary-200">
              {rupiah(remaining)}
            </p>
          </div>
        </div>

        <label htmlFor="fund-amount" className="mb-1 block text-xs font-medium">
          Nominal setoran
        </label>
        <MoneyInput
          id="fund-amount"
          size="lg"
          value={amount}
          onChange={setAmount}
          quick
          autoFocus
        />
        {remaining > 0 && (
          <button
            type="button"
            onClick={() => setAmount(remaining)}
            className="mt-2 text-xs font-semibold text-primary-700 hover:underline dark:text-primary-200"
          >
            Genapkan target (+{rupiah(remaining)})
          </button>
        )}

        <label htmlFor="deposit-note" className="mb-1 mt-4 block text-xs font-medium">
          Catatan (opsional)
        </label>
        <input
          id="deposit-note"
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
          placeholder="cth. Sisa gaji Desember"
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/20"
        />

        <p className="mt-3 text-[11px] text-muted-foreground">
          Setoran tabungan tidak dihitung sebagai pengeluaran bulanan.
        </p>

        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={isSaving || !valid}>
            {isSaving ? "Menyimpan…" : "Simpan setoran"}
          </Button>
        </div>
      </form>
    </ModalFrame>
  );
}
