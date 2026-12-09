"use client";

import { format, parseISO } from "date-fns";
import { id as locale } from "date-fns/locale";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { QueryError } from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { useBillPayments } from "@/hooks/useBills";
import { rupiah } from "@/lib/finance";
import type { Bill, BillPayment } from "@/types";

const fmt = (date: string, pattern: string) =>
  format(parseISO(date.slice(0, 10)), pattern, { locale });

export function BillHistoryModal({
  bill,
  undoing,
  onUndo,
  onClose,
}: {
  bill: Bill;
  undoing: boolean;
  onUndo: (payment: BillPayment) => void;
  onClose: () => void;
}) {
  const query = useBillPayments(bill.id);
  const period = (p: BillPayment) =>
    bill.cycle === "yearly" ? fmt(p.due_date, "yyyy") : fmt(p.due_date, "MMMM yyyy");
  return (
    <ModalFrame
      onClose={onClose}
      className="finance-dialog fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <section className="finance-dialog-card relative max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Riwayat pembayaran</h2>
            <p className="text-sm text-muted-foreground">{bill.name}</p>
          </div>
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </div>
        {query.isPending ? (
          <p role="status" className="text-sm">
            Memuat riwayat…
          </p>
        ) : query.isError ? (
          <QueryError retry={() => void query.refetch()} />
        ) : query.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada pembayaran yang dicatat.
          </p>
        ) : (
          <ol className="space-y-3">
            {query.data.map((payment, index) => (
              <li key={payment.id} className="rounded-xl border border-border p-3">
                <div className="flex justify-between gap-2 text-sm">
                  <strong>Periode {period(payment)}</strong>
                  <strong>{rupiah(payment.amount)}</strong>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Dibayar {fmt(payment.paid_date, "d MMM yyyy")}
                  {payment.payer_name ? ` oleh ${payment.payer_name}` : ""}
                </p>
                {payment.note && <p className="mt-1 text-xs">{payment.note}</p>}
                {index === 0 && (
                  <button
                    type="button"
                    disabled={undoing}
                    onClick={() => onUndo(payment)}
                    className="mt-2 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    Batalkan pembayaran ini
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </ModalFrame>
  );
}
