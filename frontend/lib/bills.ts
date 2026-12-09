import type { Bill } from "@/types";

export type BillState = "overdue" | "soon" | "upcoming" | "paused";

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

export function billState(bill: Bill, today: string): BillState {
  if (!bill.is_active) return "paused";
  const days = billDaysLeft(bill, today);
  if (days < 0) return "overdue";
  return days <= Math.max(bill.reminder_days, 3) ? "soon" : "upcoming";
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

export const BILL_GROUPS: { state: BillState; title: string }[] = [
  { state: "overdue", title: "Lewat jatuh tempo" },
  { state: "soon", title: "Segera dibayar" },
  { state: "upcoming", title: "Berikutnya" },
  { state: "paused", title: "Dijeda" },
];

export function groupBills(bills: Bill[], today: string) {
  const groups: Record<BillState, Bill[]> = {
    overdue: [],
    soon: [],
    upcoming: [],
    paused: [],
  };
  for (const bill of bills) groups[billState(bill, today)].push(bill);
  for (const list of Object.values(groups))
    list.sort(
      (a, b) =>
        a.next_due_date.localeCompare(b.next_due_date) ||
        a.name.localeCompare(b.name),
    );
  return groups;
}

/**
 * Ringkasan bulan berjalan: yang masih harus dibayar sampai akhir bulan,
 * yang terlambat, dan yang sudah dibayar bulan ini (dari pembayaran terakhir).
 */
export function billSummary(bills: Bill[], today: string) {
  const month = today.slice(0, 7);
  const active = bills.filter((b) => b.is_active);
  const unpaid = active.filter((b) => b.next_due_date.slice(0, 7) <= month);
  const overdue = active.filter((b) => billDaysLeft(b, today) < 0);
  const paid = bills.filter(
    (b) => b.last_payment?.paid_date.slice(0, 7) === month,
  );
  const sum = (list: Bill[], pick: (b: Bill) => number) =>
    list.reduce((total, b) => total + pick(b), 0);
  return {
    unpaidCount: unpaid.length,
    unpaidTotal: sum(unpaid, (b) => b.amount),
    overdueCount: overdue.length,
    overdueTotal: sum(overdue, (b) => b.amount),
    paidCount: paid.length,
    paidTotal: sum(paid, (b) => b.last_payment?.amount ?? 0),
  };
}

/** Tagihan yang perlu tampil di dashboard: terlambat atau jatuh tempo dalam 7 hari. */
export function upcomingBills(bills: Bill[], today: string, limit = 3) {
  return bills
    .filter((b) => b.is_active && billDaysLeft(b, today) <= 7)
    .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date))
    .slice(0, limit);
}
