"use client";

import {
  BookOpen,
  Briefcase,
  Bus,
  Gift,
  HandHeart,
  HeartPulse,
  Home,
  PiggyBank,
  Popcorn,
  Receipt,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Store,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  "Makanan & Minuman": UtensilsCrossed,
  "Belanja Rumah": ShoppingBasket,
  Transportasi: Bus,
  "Tagihan & Utilitas": Receipt,
  "Sekolah & Pendidikan": BookOpen,
  Kesehatan: HeartPulse,
  Pakaian: Shirt,
  Hiburan: Popcorn,
  "Sedekah & Sosial": HandHeart,
  "Tabungan & Investasi": PiggyBank,
  Gaji: Briefcase,
  "Bonus & THR": Sparkles,
  "Usaha & Sampingan": Store,
  "Hasil Investasi": TrendingUp,
  Hadiah: Gift,
  Rumah: Home,
};

export function CategoryIcon({
  category,
  kind = "expense",
  size = "md",
}: {
  category: string;
  kind?: "expense" | "income";
  size?: "sm" | "md";
}) {
  const Icon = ICONS[category] ?? Wallet;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl",
        size === "sm" ? "h-8 w-8" : "h-10 w-10",
        kind === "income"
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
          : "bg-muted text-foreground/75",
      )}
    >
      <Icon className={size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]"} />
    </span>
  );
}
