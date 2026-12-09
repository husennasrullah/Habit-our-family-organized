"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/budget/MoneyInput";
import { EXPENSE_CATEGORIES } from "@/lib/finance";
import { billToday } from "@/lib/bills";
import type { BillFormValues } from "@/hooks/useBills";
import type { Bill, FamilyMember } from "@/types";

const inputClass =
  "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/20";
const labelClass = "mb-1 block text-xs font-medium text-foreground";

const empty = (): BillFormValues => ({
  name: "",
  category: "Tagihan & Utilitas",
  amount: 0,
  cycle: "monthly",
  next_due_date: billToday(),
  reminder_days: 3,
  payer_id: null,
  notes: "",
});

export function BillModal({
  open,
  bill,
  members,
  saving,
  onClose,
  onSave,
}: {
  open: boolean;
  bill: Bill | null;
  members: FamilyMember[];
  saving: boolean;
  onClose: () => void;
  onSave: (values: BillFormValues) => void;
}) {
  const [form, setForm] = useState<BillFormValues>(empty);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    setForm(
      bill
        ? {
            name: bill.name,
            category: bill.category,
            amount: bill.amount,
            cycle: bill.cycle,
            next_due_date: bill.next_due_date.slice(0, 10),
            reminder_days: bill.reminder_days,
            payer_id: bill.payer_id,
            notes: bill.notes,
          }
        : empty(),
    );
  }, [bill, open]);

  if (!open) return null;
  const set = <K extends keyof BillFormValues>(key: K, value: BillFormValues[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const adults = members.filter((m) => m.role === "admin" || m.role === "member");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) return setError("Nama tagihan wajib diisi");
    if (!Number.isFinite(form.amount) || form.amount <= 0)
      return setError("Nominal harus lebih dari 0");
    if (Math.abs(form.amount * 100 - Math.round(form.amount * 100)) > 0.001)
      return setError("Nominal maksimal dua angka desimal");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.next_due_date))
      return setError("Tanggal jatuh tempo wajib diisi");
    setError("");
    onSave({ ...form, name: form.name.trim(), notes: form.notes.trim() });
  };

  return (
    <ModalFrame
      className="finance-dialog fixed inset-0 z-50 flex items-center justify-center p-4"
      onClose={onClose}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        onSubmit={submit}
        noValidate
        className="finance-dialog-card relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-card p-4 shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            {bill ? "Ubah tagihan" : "Tambah tagihan"}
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

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className={labelClass} htmlFor="bill-name">
              Nama tagihan <span className="text-red-500">*</span>
            </label>
            <input
              id="bill-name"
              className={inputClass}
              maxLength={80}
              placeholder="cth: Listrik PLN, BPJS, SPP Aruna"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>
          <div className="col-span-2">
            <label className={labelClass} htmlFor="bill-amount">
              Nominal biasa <span className="text-red-500">*</span>
            </label>
            <MoneyInput
              id="bill-amount"
              value={form.amount || null}
              onChange={(v) => set("amount", v ?? 0)}
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Kalau nominalnya berubah tiap bulan (mis. listrik), isi perkiraannya. Saat membayar bisa diubah.
            </p>
          </div>
          <div>
            <label className={labelClass} htmlFor="bill-cycle">
              Siklus
            </label>
            <select
              id="bill-cycle"
              className={inputClass}
              value={form.cycle}
              onChange={(e) => set("cycle", e.target.value as BillFormValues["cycle"])}
            >
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="bill-due">
              {bill ? "Jatuh tempo berikutnya" : "Jatuh tempo pertama"}{" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              id="bill-due"
              type="date"
              className={inputClass}
              value={form.next_due_date}
              onChange={(e) => set("next_due_date", e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="bill-reminder">
              Ingatkan
            </label>
            <select
              id="bill-reminder"
              className={inputClass}
              value={form.reminder_days}
              onChange={(e) => set("reminder_days", Number(e.target.value))}
            >
              {[0, 1, 3, 5, 7, 14].map((d) => (
                <option key={d} value={d}>
                  {d === 0 ? "Pada hari H" : `${d} hari sebelumnya`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="bill-category">
              Kategori pengeluaran
            </label>
            <select
              id="bill-category"
              className={inputClass}
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
            >
              {(EXPENSE_CATEGORIES.includes(form.category)
                ? EXPENSE_CATEGORIES
                : [form.category, ...EXPENSE_CATEGORIES]
              ).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className={labelClass} htmlFor="bill-payer">
              Penanggung jawab
            </label>
            <select
              id="bill-payer"
              className={inputClass}
              value={form.payer_id ?? ""}
              onChange={(e) => set("payer_id", e.target.value || null)}
            >
              <option value="">Siapa saja</option>
              {adults.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className={labelClass} htmlFor="bill-notes">
              Catatan
            </label>
            <textarea
              id="bill-notes"
              rows={2}
              maxLength={500}
              className={inputClass}
              placeholder="cth: ID pelanggan, nomor VA, atau cara bayar"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs text-red-600">
            {error}
          </p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Menyimpan…" : bill ? "Simpan" : "Tambah tagihan"}
          </Button>
        </div>
      </form>
    </ModalFrame>
  );
}
