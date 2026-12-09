import type { Budget, CategorySummary, Expense, Income } from "@/types";

export const EXPENSE_CATEGORIES = [
  "Makanan & Minuman",
  "Belanja Rumah",
  "Transportasi",
  "Tagihan & Utilitas",
  "Sekolah & Pendidikan",
  "Kesehatan",
  "Pakaian",
  "Hiburan",
  "Sedekah & Sosial",
  "Lainnya",
];

export const INCOME_CATEGORIES = [
  "Gaji",
  "Bonus & THR",
  "Usaha & Sampingan",
  "Hasil Investasi",
  "Hadiah",
  "Lainnya",
];

/** Tombol nominal cepat di kolom Rupiah. */
export const QUICK_AMOUNTS = [50_000, 100_000, 250_000, 500_000, 1_000_000];

export function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/** 50.000 → "50rb", 1.500.000 → "1,5jt" (untuk chip dan label sempit). */
export function shortRupiah(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const fmt = (n: number) =>
    new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n);
  if (abs >= 1_000_000_000) return `${sign}${fmt(abs / 1_000_000_000)}M`;
  if (abs >= 1_000_000) return `${sign}${fmt(abs / 1_000_000)}jt`;
  if (abs >= 1_000) return `${sign}${fmt(abs / 1_000)}rb`;
  return `${sign}${fmt(abs)}`;
}

/** Tampilan angka di kolom input: 1500000 → "1.500.000", 12,5 → "12,5". */
export function formatMoneyInput(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "";
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Membaca ketikan Rupiah ala Indonesia: titik = pemisah ribuan, koma = desimal
 * (maks. 2 digit). Mengembalikan null bila kosong atau tidak bisa dibaca.
 */
export function parseMoneyInput(text: string): number | null {
  const cleaned = text.replace(/rp/gi, "").replace(/[\s.]/g, "");
  if (!cleaned) return null;
  const match = /^(\d+)(?:,(\d{0,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, "");
  const value = Number(`${whole}.${match[2] || "0"}`);
  return Number.isFinite(value) && value <= 9_999_999_999_999.99
    ? value
    : null;
}

/** Menulis ulang ketikan dengan pemisah ribuan tanpa membuang koma yang sedang diketik. */
export function reformatMoneyInput(text: string) {
  const cleaned = text.replace(/[^\d,]/g, "");
  const [rawWhole, ...rest] = cleaned.split(",");
  const whole = rawWhole.replace(/^0+(?=\d)/, "");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (rest.length === 0) return grouped;
  return `${grouped || "0"},${rest.join("").slice(0, 2)}`;
}

export function financeOverview(budgets: Budget[], actuals: CategorySummary[]) {
  const allocated = budgets.reduce((sum, b) => sum + b.amount, 0);
  const spent = actuals.reduce((sum, a) => sum + a.total, 0);
  const unallocated = actuals.filter(
    (a) => !budgets.some((b) => b.category === a.category && b.amount > 0),
  );
  return {
    allocated,
    spent,
    remaining: Math.round((allocated - spent) * 100) / 100,
    unallocated,
  };
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Ringkasan arus kas bulan ini: masuk − keluar. */
export function monthBalance(incomes: Income[], spent: number) {
  const income = cents(incomes.reduce((sum, i) => sum + i.amount, 0));
  return { income, spent: cents(spent), net: cents(income - spent) };
}

export type LimitStatus = "over" | "warn" | "ok" | "none";
export interface LimitRow {
  category: string;
  budget?: Budget;
  limit: number;
  spent: number;
  count: number;
  /** Persentase terpakai tanpa batas atas (bisa > 100). */
  percent: number;
  status: LimitStatus;
}

/**
 * Satu baris per kategori yang punya batas atau pengeluaran. Urutan: yang
 * paling mendesak dulu (melebihi → hampir habis → aman), lalu kategori tanpa
 * batas berdasarkan nominal terbesar.
 */
export function limitRows(budgets: Budget[], actuals: CategorySummary[]) {
  const names = Array.from(
    new Set([
      ...budgets.map((b) => b.category),
      ...actuals.map((a) => a.category),
    ]),
  );
  const rows: LimitRow[] = names.map((category) => {
    const budget = budgets.find((b) => b.category === category && b.amount > 0);
    const actual = actuals.find((a) => a.category === category);
    const limit = budget?.amount ?? 0;
    const spent = actual?.total ?? 0;
    const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const status: LimitStatus =
      limit <= 0
        ? "none"
        : spent > limit
          ? "over"
          : percent >= 80
            ? "warn"
            : "ok";
    return {
      category,
      budget,
      limit,
      spent,
      count: actual?.count ?? 0,
      percent,
      status,
    };
  });
  const rank: Record<LimitStatus, number> = { over: 0, warn: 1, ok: 2, none: 3 };
  return rows.sort(
    (a, b) =>
      rank[a.status] - rank[b.status] ||
      (a.status === "none" ? b.spent - a.spent : b.percent - a.percent) ||
      a.category.localeCompare(b.category, "id"),
  );
}

export type Transaction =
  | { kind: "expense"; id: string; date: string; amount: number; category: string; description: string; created_at: string; source: Expense }
  | { kind: "income"; id: string; date: string; amount: number; category: string; description: string; created_at: string; source: Income };

/** Gabungkan pengeluaran dan pemasukan, terbaru di atas. */
export function mergeTransactions(expenses: Expense[], incomes: Income[]) {
  const list: Transaction[] = [
    ...expenses.map((e) => ({
      kind: "expense" as const,
      id: e.id,
      date: e.date.slice(0, 10),
      amount: e.amount,
      category: e.category,
      description: e.description,
      created_at: e.created_at,
      source: e,
    })),
    ...incomes.map((i) => ({
      kind: "income" as const,
      id: i.id,
      date: i.date.slice(0, 10),
      amount: i.amount,
      category: i.category,
      description: i.description,
      created_at: i.created_at,
      source: i,
    })),
  ];
  return list.sort(
    (a, b) =>
      b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at),
  );
}

function shiftDay(key: string, days: number) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dayLabel(key: string, today: string) {
  if (key === today) return "Hari ini";
  if (key === shiftDay(today, -1)) return "Kemarin";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${key}T00:00:00Z`));
}

export interface TransactionDay {
  date: string;
  label: string;
  items: Transaction[];
  income: number;
  expense: number;
}

/** Kelompokkan transaksi (sudah terurut) per tanggal. */
export function groupByDay(list: Transaction[], today: string) {
  const days: TransactionDay[] = [];
  for (const item of list) {
    let day = days[days.length - 1];
    if (!day || day.date !== item.date) {
      day = {
        date: item.date,
        label: dayLabel(item.date, today),
        items: [],
        income: 0,
        expense: 0,
      };
      days.push(day);
    }
    day.items.push(item);
    if (item.kind === "income") day.income = cents(day.income + item.amount);
    else day.expense = cents(day.expense + item.amount);
  }
  return days;
}

/** Keuangan hanya untuk admin dan anggota dewasa; selaras dengan RequireRole di backend. */
export const canManageFinance = (role?: string) =>
  role === "admin" || role === "member";
