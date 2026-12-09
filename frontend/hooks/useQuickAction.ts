"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export const QUICK_ACTION_EVENT = "habit:quick-action";

/**
 * Membuka form saat halaman dibuka dari tombol "+" (`?new=<action>`), lalu
 * menghapus parameternya agar refresh/kembali tidak membuka form lagi.
 * `enabled` dipakai untuk menunggu data/peran siap.
 */
export function useQuickAction(
  actions: Record<string, () => void>,
  enabled = true,
) {
  const pathname = usePathname();
  const latest = useRef(actions);
  latest.current = actions;

  useEffect(() => {
    if (!enabled) return;
    const run = () => {
      const url = new URL(window.location.href);
      const action = url.searchParams.get("new");
      if (!action) return;
      // Hapus dulu: pemanggilan ganda (StrictMode/event) tidak membuka form dua kali.
      url.searchParams.delete("new");
      window.history.replaceState(
        window.history.state,
        "",
        url.pathname + url.search + url.hash,
      );
      latest.current[action]?.();
    };
    run();
    // Tombol "+" saat sudah berada di halaman yang sama hanya mengubah query.
    window.addEventListener(QUICK_ACTION_EVENT, run);
    return () => window.removeEventListener(QUICK_ACTION_EVENT, run);
  }, [enabled, pathname]);
}

/** Jalankan aksi cepat: pindah halaman, atau langsung bila sudah di halamannya. */
export function launchQuickAction(
  href: string,
  pathname: string,
  push: (href: string) => void,
) {
  const target = new URL(href, window.location.origin);
  if (target.pathname === pathname) {
    window.history.replaceState(
      window.history.state,
      "",
      target.pathname + target.search,
    );
    window.dispatchEvent(new Event(QUICK_ACTION_EVENT));
  } else {
    push(href);
  }
}
