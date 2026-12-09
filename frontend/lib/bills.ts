import type { Bill } from "@/types";

export type BillState = "overdue" | "soon" | "paid" | "upcoming" | "paused";

const DAY = 86_400_000;
const dayNumber = (key: string) => Date.parse(`${key.slice(0, 10)}T00:00:00Z`) / DAY;

/** Tanggal hari ini (YYYY-MM-DD) di WIB, sama dengan acuan backend. */
export function billToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function billDaysLeft(bill: Pick<Bill, "next_due_date">, today: string) {
  return Math.round(dayNumber(bill.next_due_date) - dayNumber(today));
}

/** Tombol bayar baru muncul bila jatuh tempo ≤ 14 hari lagi (atau sudah lewat). */
export const PAYABLE_WITHIN_DAYS = 14;

/** Periode yang jatuh tempo di bulan berjalan sudah dibayar. */
export function paidThisMonth(bill: Bill, today: string) {
  return bill.last_payment?.due_date.slice(0, 7) === today.slice(0, 7);
}

export function canPayNow(bill: Bill, today: string) {
  return bill.is_active && billDaysLeft(bill, today) <= PAYABLE_WITHIN_DAYS;
}

export function billState(bill: Bill, today: string): BillState {
  if (!bill.is_active) return "paused";
  const days = billDaysLeft(bill, today);
  if (days < 0) return "overdue";
  if (days <= PAYABLE_WITHIN_DAYS) return "soon";
  if (paidThisMonth(bill, today)) return "paid";
  return "upcoming";
}

export function billDueLabel(bill: Bill, today: string) {
  if (!bill.is_active) return "Dijeda";
  const days = billDaysLeft(bill, today);
  if (days < -1) return `Terlambat ${-days} hari`;
  if (days === -1) return "Terlambat sejak kemarin";
  if (days === 0) return "Jatuh tempo hari ini";
  if (days === 1) return "Jatuh tempo besok";
  return `${days} hari lagi`;
}

export const cycleLabel = (cycle: Bill["cycle"]) =>
  cycle === "yearly" ? "Tahunan" : "Bulanan";

export type BillGroup = "attention" | "paid" | "upcoming" | "paused";
export const BILL_GROUPS: { group: BillGroup; title: string; hint: string }[] = [
  { group: "attention", title: "Perlu dibayar", hint: "Terlambat atau jatuh tempo dalam 14 hari" },
  { group: "paid", title: "Lunas bulan ini", hint: "Periode bulan ini sudah dibayar" },
  { group: "upcoming", title: "Berikutnya", hint: "Masih lebih dari 14 hari lagi" },
  { group: "paused", title: "Dijeda", hint: "Tidak diingatkan dan tidak dihitung" },
];

const GROUP_OF: Record<BillState, BillGroup> = {
  overdue: "attention",
  soon: "attention",
  paid: "paid",
  upcoming: "upcoming",
  paused: "paused",
};

export function groupBills(bills: Bill[], today: string) {
  const groups: Record<BillGroup, Bill[]> = {
    attention: [],
    paid: [],
    upcoming: [],
    paused: [],
  };
  for (const bill of bills) groups[GROUP_OF[billState(bill, today)]].push(bill);
  for (const list of Object.values(groups))
    list.sort(
      (a, b) =>
        a.next_due_date.localeCompare(b.next_due_date) ||
        a.name.localeCompare(b.name),
    );
  return groups;
}

/**
 * Ringkasan bulan berjalan tanpa tumpang tindih: "masih harus dibayar" =
 * tagihan aktif yang jatuh tempo sampai akhir bulan ini (termasuk yang
 * terlambat, dihitung juga terpisah sebagai bagian), dan "sudah dibayar" =
 * semua pembayaran bertanggal bayar bulan ini.
 */
export function billSummary(bills: Bill[], today: string) {
  const month = today.slice(0, 7);
  const active = bills.filter((b) => b.is_active);
  const due = active.filter((b) => b.next_due_date.slice(0, 7) <= month);
  const overdue = due.filter((b) => billDaysLeft(b, today) < 0);
  const sum = (list: Bill[]) => list.reduce((total, b) => total + b.amount, 0);
  return {
    dueCount: due.length,
    dueTotal: sum(due),
    overdueCount: overdue.length,
    overdueTotal: sum(overdue),
    paidCount: bills.reduce((n, b) => n + (b.paid_this_month_count ?? 0), 0),
    paidTotal:
      Math.round(
        bills.reduce((n, b) => n + (b.paid_this_month ?? 0), 0) * 100,
      ) / 100,
  };
}

/** Tagihan yang perlu tampil di dashboard: terlambat atau jatuh tempo dalam 7 hari. */
export function upcomingBills(bills: Bill[], today: string, limit = 3) {
  return bills
    .filter((b) => b.is_active && billDaysLeft(b, today) <= 7)
    .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date))
    .slice(0, limit);
}
