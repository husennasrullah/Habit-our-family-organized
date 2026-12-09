"use client";

import { useAuthStore } from "@/stores/authStore";
import { canManageFinance } from "@/lib/finance";

export function useCanManageFinance() {
  return canManageFinance(useAuthStore((s) => s.user?.role));
}
