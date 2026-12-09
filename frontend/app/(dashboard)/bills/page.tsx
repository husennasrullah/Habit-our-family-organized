"use client";

import { useMemo, useState } from "react";
import { Plus, Receipt } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { ContentState } from "@/components/shared/ContentState";
import { QueryError } from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BillCard } from "@/components/bills/BillCard";
import { BillModal } from "@/components/bills/BillModal";
import { PayBillModal } from "@/components/bills/PayBillModal";
import { BillHistoryModal } from "@/components/bills/BillHistoryModal";
import { useCanManageFinance } from "@/hooks/useFinanceAccess";
import { useCalendarContext } from "@/hooks/useCalendarContext";
import { useFamilyMembers } from "@/hooks/useFamilyMembers";
import {
  useBills,
  useDeleteBill,
  usePayBill,
  useSaveBill,
  useUndoBillPayment,
  type BillFormValues,
} from "@/hooks/useBills";
import { BILL_GROUPS, billSummary, billToday, groupBills } from "@/lib/bills";
import { rupiah } from "@/lib/finance";
import type { Bill, BillPayment } from "@/types";

const message = (error: unknown, fallback: string) =>
  isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : fallback;

export default function BillsPage() {
  const allowed = useCanManageFinance();
  if (!allowed)
    return (
      <div className="space-y-4">
        <PageHeader title="Tagihan" description="Tagihan rutin keluarga." />
        <ContentState
          title="Akses terbatas"
          description="Menu Tagihan hanya tersedia untuk anggota dewasa keluarga."
        />
      </div>
    );
  return <BillsContent />;
}

function BillsContent() {
  useCalendarContext(); // sorot tagihan saat dibuka dari kalender/dashboard (?record=)
  const today = billToday();
  const query = useBills();
  const members = useFamilyMembers();
  const save = useSaveBill();
  const remove = useDeleteBill();
  const pay = usePayBill();
  const undo = useUndoBillPayment();
  const [editing, setEditing] = useState<Bill | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [paying, setPaying] = useState<Bill | null>(null);
  const [history, setHistory] = useState<Bill | null>(null);

  const bills = useMemo(() => query.data ?? [], [query.data]);
  const groups = useMemo(() => groupBills(bills, today), [bills, today]);
  const summary = useMemo(() => billSummary(bills, today), [bills, today]);
  const memberName = (id: string | null) =>
    id ? members.data?.find((m) => m.id === id)?.name : undefined;

  const openForm = (bill: Bill | null) => {
    setEditing(bill);
    setFormOpen(true);
  };

  const onSave = async (values: BillFormValues) => {
    try {
      await save.mutateAsync({ id: editing?.id, values });
      toast.success(editing ? "Tagihan diperbarui" : "Tagihan ditambahkan");
      setFormOpen(false);
      setEditing(null);
    } catch (error) {
      toast.error(message(error, "Gagal menyimpan tagihan"));
    }
  };

  const onPay = async (values: { amount: number; paid_date: string; note: string }) => {
    if (!paying) return;
    try {
      await pay.mutateAsync({
        id: paying.id,
        due_date: paying.next_due_date.slice(0, 10),
        ...values,
      });
      toast.success(`${paying.name} dicatat sudah dibayar`);
      setPaying(null);
    } catch (error) {
      toast.error(message(error, "Gagal mencatat pembayaran"));
    }
  };

  const onUndo = async (payment: BillPayment) => {
    if (!history) return;
    if (!window.confirm("Batalkan pembayaran ini? Pengeluarannya ikut dihapus dan jatuh tempo dikembalikan.")) return;
    try {
      await undo.mutateAsync({ id: history.id, paymentId: payment.id });
      toast.success("Pembayaran dibatalkan");
      setHistory(null);
    } catch (error) {
      toast.error(message(error, "Gagal membatalkan pembayaran"));
    }
  };

  const onToggle = async (bill: Bill) => {
    try {
      await save.mutateAsync({ id: bill.id, values: { is_active: !bill.is_active } });
      toast.success(bill.is_active ? "Tagihan dijeda" : "Tagihan aktif lagi");
    } catch (error) {
      toast.error(message(error, "Gagal mengubah status tagihan"));
    }
  };

  const onDelete = async (bill: Bill) => {
    if (!window.confirm(`Hapus tagihan ${bill.name}? Pengeluaran yang sudah dicatat tetap tersimpan.`)) return;
    try {
      await remove.mutateAsync(bill.id);
      toast.success("Tagihan dihapus");
    } catch (error) {
      toast.error(message(error, "Gagal menghapus tagihan"));
    }
  };

  const tiles = [
    {
      label: "Belum dibayar bulan ini",
      value: rupiah(summary.unpaidTotal),
      note: `${summary.unpaidCount} tagihan`,
    },
    {
      label: "Lewat jatuh tempo",
      value: rupiah(summary.overdueTotal),
      note: `${summary.overdueCount} tagihan`,
      alert: summary.overdueCount > 0,
    },
    {
      label: "Sudah dibayar bulan ini",
      value: rupiah(summary.paidTotal),
      note: `${summary.paidCount} tagihan`,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tagihan"
        description="Listrik, BPJS, SPP, internet: semua jatuh tempo keluarga di satu tempat."
        calendarDate={today}
        action={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} />
            Tambah tagihan
          </Button>
        }
      />

      {query.isPending ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <QueryError retry={() => void query.refetch()} />
      ) : bills.length === 0 ? (
        <ContentState
          title="Belum ada tagihan rutin"
          description="Catat tagihan bulanan atau tahunan, lalu Habit mengingatkan sebelum jatuh tempo dan mencatatnya ke Keuangan saat dibayar."
          illustration={<Receipt className="mx-auto h-16 w-16 text-primary-600" />}
          action={
            <Button onClick={() => openForm(null)}>
              <Plus size={16} />
              Tambah tagihan pertama
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="Ringkasan tagihan" className="grid gap-3 sm:grid-cols-3">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className={
                  tile.alert
                    ? "rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30"
                    : "rounded-2xl border border-border bg-card p-4"
                }
              >
                <p className="text-xs text-muted-foreground">{tile.label}</p>
                <p className="mt-1 text-lg font-semibold text-foreground">{tile.value}</p>
                <p className="text-xs text-muted-foreground">{tile.note}</p>
              </div>
            ))}
          </section>

          {BILL_GROUPS.filter((g) => groups[g.state].length > 0).map((group) => (
            <section key={group.state} aria-labelledby={`bills-${group.state}`}>
              <h2
                id={`bills-${group.state}`}
                className="mb-2 text-sm font-semibold text-foreground"
              >
                {group.title}{" "}
                <span className="text-muted-foreground">({groups[group.state].length})</span>
              </h2>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {groups[group.state].map((bill) => (
                  <BillCard
                    key={bill.id}
                    bill={bill}
                    today={today}
                    payerName={memberName(bill.payer_id)}
                    onPay={() => setPaying(bill)}
                    onEdit={() => openForm(bill)}
                    onHistory={() => setHistory(bill)}
                    onToggleActive={() => void onToggle(bill)}
                    onDelete={() => void onDelete(bill)}
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      <BillModal
        open={formOpen}
        bill={editing}
        members={members.data ?? []}
        saving={save.isPending}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSave={(values) => void onSave(values)}
      />
      <PayBillModal
        bill={paying}
        saving={pay.isPending}
        onClose={() => setPaying(null)}
        onConfirm={(values) => void onPay(values)}
      />
      {history && (
        <BillHistoryModal
          bill={history}
          undoing={undo.isPending}
          onUndo={(p) => void onUndo(p)}
          onClose={() => setHistory(null)}
        />
      )}
    </div>
  );
}
