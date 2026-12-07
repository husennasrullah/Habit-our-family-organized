"use client";

import { useEffect, useState } from "react";
import { X, Download } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Banner "Install App" yang muncul otomatis jika:
 * 1. Browser support BeforeInstallPrompt (Android Chrome / Edge)
 * 2. Belum pernah di-dismiss dalam 7 hari
 * 3. App belum terinstall (tidak running standalone)
 */
export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Jangan tampil kalau sudah standalone (sudah diinstall)
    if (window.matchMedia("(display-mode: standalone)").matches) return;

    // Cek apakah user pernah dismiss dalam 7 hari terakhir
    const dismissed = localStorage.getItem("pwa-prompt-dismissed");
    if (dismissed) {
      const ts = Number(dismissed);
      if (Date.now() - ts < 7 * 24 * 60 * 60 * 1000) return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result.outcome === "accepted") {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    localStorage.setItem("pwa-prompt-dismissed", String(Date.now()));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-[calc(72px+env(safe-area-inset-bottom,0px))] left-3 right-3 z-20 flex items-center gap-2.5 rounded-2xl border border-primary-200 bg-card px-3 py-2.5 shadow-lg lg:bottom-4 lg:left-auto lg:right-4 lg:max-w-sm">
      {/* App icon */}
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary-500">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/habit-v3-192.png" alt="" className="h-7 w-7 rounded-lg" />
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-foreground">Pasang Habit</p>
        <p className="text-[10px] leading-tight text-muted-foreground">
          Buka ruang keluarga dari layar utama.
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={handleInstall}
          className="flex items-center gap-1 rounded-lg bg-primary-500 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-primary-600 transition-colors"
        >
          <Download className="h-3 w-3" />
          Pasang
        </button>
        <button
          onClick={handleDismiss}
          className="rounded-full p-1 text-muted-foreground hover:bg-muted transition-colors"
          aria-label="Tutup"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
