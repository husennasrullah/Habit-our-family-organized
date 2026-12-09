import { canManageFinance } from "@/lib/finance";
import { canManageKids } from "@/lib/kids";
import {
  House,
  CalendarDays,
  ListChecks,
  Wallet,
  Receipt,
  MoonStar,
  UtensilsCrossed,
  Plane,
  Images,
  Baby,
  FolderOpen,
  Settings,
  ArrowUpRight,
  ArrowDownLeft,
  CalendarPlus,
  ShoppingCart,
  Camera,
  ListPlus,
  type LucideIcon,
} from "lucide-react";

export const NAV_GROUPS = ["Harian", "Keuangan", "Keluarga", "Akun"] as const;
export type NavGroup = (typeof NAV_GROUPS)[number];

/** Urutan menu mengikuti seberapa sering dibuka dalam satu grup. */
export const navigation: {
  href: string;
  label: string;
  group: NavGroup;
  icon: LucideIcon;
}[] = [
  { href: "/dashboard", label: "Beranda", group: "Harian", icon: House },
  { href: "/ibadah", label: "Ibadah", group: "Harian", icon: MoonStar },
  { href: "/tasks", label: "Tugas", group: "Harian", icon: ListChecks },
  { href: "/calendar", label: "Kalender", group: "Harian", icon: CalendarDays },
  { href: "/meals", label: "Jadwal Makan", group: "Harian", icon: UtensilsCrossed },
  { href: "/budget", label: "Keuangan", group: "Keuangan", icon: Wallet },
  { href: "/bills", label: "Tagihan", group: "Keuangan", icon: Receipt },
  { href: "/kids", label: "Anak", group: "Keluarga", icon: Baby },
  { href: "/trips", label: "Liburan", group: "Keluarga", icon: Plane },
  { href: "/memories", label: "Kenangan", group: "Keluarga", icon: Images },
  { href: "/documents", label: "Dokumen", group: "Keluarga", icon: FolderOpen },
  { href: "/settings", label: "Pengaturan", group: "Akun", icon: Settings },
];

export function isNavigationActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

const adultOnly: Record<string, (role?: string) => boolean> = {
  "/budget": canManageFinance,
  "/bills": canManageFinance,
  "/kids": canManageKids,
  "/documents": canManageKids,
};

/** Menu yang datanya dibatasi backend disembunyikan untuk peran anak/hanya-lihat. */
export function canSeeNavigation(href: string, role?: string) {
  return adultOnly[href]?.(role) ?? true;
}

const isAdult = (role?: string) => role === "admin" || role === "member";

/**
 * Menu bawah HP: 2 kiri + tombol tambah + 2 kanan. Untuk peran tanpa akses
 * Keuangan, slot itu diganti Jadwal Makan agar tetap seimbang.
 */
export function bottomNavigation(role?: string) {
  const pick = (href: string) => navigation.find((n) => n.href === href)!;
  const right = canManageFinance(role) ? "/budget" : "/meals";
  return {
    left: [pick("/dashboard"), pick("/ibadah")],
    right: [pick("/tasks"), pick(right)],
  };
}

export interface QuickAction {
  id: string;
  label: string;
  hint: string;
  href: string;
  icon: LucideIcon;
  tone: string;
}

/**
 * Aksi tombol "+" di menu bawah. Membuka halaman tujuan dengan `?new=` yang
 * langsung memunculkan form-nya (lihat `useQuickAction`).
 */
const QUICK_ACTIONS: (QuickAction & { allowed: (role?: string) => boolean })[] = [
  {
    id: "expense",
    label: "Pengeluaran",
    hint: "Catat uang keluar",
    href: "/budget?new=expense",
    icon: ArrowUpRight,
    tone: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200",
    allowed: canManageFinance,
  },
  {
    id: "income",
    label: "Pemasukan",
    hint: "Gaji, bonus, usaha",
    href: "/budget?new=income",
    icon: ArrowDownLeft,
    tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200",
    allowed: canManageFinance,
  },
  {
    id: "task",
    label: "Tugas",
    hint: "Bagi pekerjaan rumah",
    href: "/tasks?new=task",
    icon: ListPlus,
    tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-200",
    allowed: (role) => role !== "view_only",
  },
  {
    id: "event",
    label: "Agenda",
    hint: "Jadwal keluarga",
    href: "/calendar?new=event",
    icon: CalendarPlus,
    tone: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200",
    allowed: (role) => role !== "view_only",
  },
  {
    id: "shopping",
    label: "Belanja",
    hint: "Tambah ke daftar",
    href: "/budget?new=shopping",
    icon: ShoppingCart,
    tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
    allowed: canManageFinance,
  },
  {
    id: "memory",
    label: "Kenangan",
    hint: "Simpan momen & foto",
    href: "/memories?new=memory",
    icon: Camera,
    tone: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-200",
    allowed: isAdult,
  },
];

export function quickActions(role?: string): QuickAction[] {
  return QUICK_ACTIONS.filter((a) => a.allowed(role)).map((a) => ({
    id: a.id,
    label: a.label,
    hint: a.hint,
    href: a.href,
    icon: a.icon,
    tone: a.tone,
  }));
}
