"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Button } from "@/components/ui/button";
import { rupiah } from "@/lib/finance";
import { billToday } from "@/lib/bills";
import type { Bill } from "@/types";

const inputClass =
  "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/20";

export function PayBillModal({
  bill,
  saving,
  onClose,
  onConfirm,
}: {
  bill: Bill | null;
  saving: boolean;
  onClose: () => void;
  onConfirm: (values: { amount: number; paid_date: string; note: string }) => void;
}) {
  const today = billToday();
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  useEffect(() => {
    setAmount(bill?.amount ?? 0);
    setDate(billToday());
    setNote("");
  }, [bill?.id, bill?.amount]);
  if (!bill) return null;
  const valid =
    Number.isFinite(amount) && amount > 0 && !!date && date <= today;

  return (
    <ModalFrame
      className="finance-dialog fixed inset-0 z-50 flex items-center justify-center p-4"
      onClose={onClose}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onConfirm({ amount, paid_date: date, note: note.trim() });
        }}
        className="finance-dialog-card relative z-10 w-full max-w-sm rounded-2xl bg-card p-4 shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Tandai sudah dibayar
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 rounded-xl bg-muted p-3 text-sm">
          <strong>{bill.name}</strong> · jatuh tempo{" "}
          {format(parseISO(bill.next_due_date.slice(0, 10)), "d MMMM yyyy", {
            locale,
          })}
          <span className="mt-1 block text-xs text-muted-foreground">
            Dicatat sebagai pengeluaran “{bill.category}” lalu jatuh tempo
            dipindah ke periode berikutnya.
          </span>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium" htmlFor="pay-amount">
              Nominal dibayar (Rp)
            </label>
            <input
              id="pay-amount"
              type="number"
              inputMode="decimal"
              min={1}
              step="0.01"
              className={inputClass}
              value={amount || ""}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium" htmlFor="pay-date">
              Tanggal bayar
            </label>
            <input
              id="pay-date"
              type="date"
              max={today}
              className={inputClass}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium" htmlFor="pay-note">
              Catatan (opsional)
            </label>
            <input
              id="pay-note"
              maxLength={200}
              className={inputClass}
              placeholder="cth: lewat m-banking"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        {amount !== bill.amount && amount > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Berbeda dari nominal biasa ({rupiah(bill.amount)}).
          </p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={saving || !valid}>
            {saving ? "Menyimpan…" : "Catat pembayaran"}
          </Button>
        </div>
      </form>
    </ModalFrame>
  );
}
