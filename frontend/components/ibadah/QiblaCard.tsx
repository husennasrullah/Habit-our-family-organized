"use client";

import { useState } from "react";
import { Compass, Maximize2, Navigation } from "lucide-react";
import { compassLabel } from "@/lib/ibadah";
import { QiblaCompassModal } from "@/components/ibadah/QiblaCompassModal";

type PermissionApi = { requestPermission?: () => Promise<"granted" | "denied"> };
type SensorState = "active" | "denied" | "unsupported";

/**
 * Ringkasan arah kiblat. Ketuk untuk membuka kompas besar; izin sensor iOS
 * diminta langsung dari ketukan itu (wajib berasal dari gestur pengguna).
 */
export function QiblaCard({ qibla, city }: { qibla: number; city: string }) {
  const [sensor, setSensor] = useState<SensorState | null>(null);

  const openCompass = async () => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setSensor("unsupported");
      return;
    }
    const api = DeviceOrientationEvent as unknown as PermissionApi;
    if (api.requestPermission) {
      try {
        setSensor((await api.requestPermission()) === "granted" ? "active" : "denied");
      } catch {
        setSensor("denied");
      }
      return;
    }
    setSensor("active");
  };

  return (
    <section aria-labelledby="qibla-title" className="rounded-2xl border border-border bg-card p-4">
      <h2 id="qibla-title" className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Compass size={17} className="text-primary-600 dark:text-primary-300" aria-hidden="true" />
        Arah kiblat
      </h2>
      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          onClick={() => void openCompass()}
          aria-label="Buka kompas kiblat"
          className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-primary-100 bg-primary-50 transition-colors hover:border-primary-300 dark:border-primary-900 dark:bg-primary-950/40 dark:hover:border-primary-700"
        >
          <span className="absolute top-0.5 text-[10px] font-bold text-muted-foreground">U</span>
          <Navigation
            size={30}
            aria-hidden="true"
            className="text-primary-600 dark:text-primary-300"
            style={{ transform: `rotate(${qibla - 45}deg)` }}
            fill="currentColor"
          />
        </button>
        <div className="min-w-0 text-sm">
          <p className="text-2xl font-bold tabular-nums text-foreground">{qibla.toFixed(0)}°</p>
          <p className="text-xs text-muted-foreground">
            dari utara, ke arah {compassLabel(qibla)} · {city}
          </p>
          <button
            type="button"
            onClick={() => void openCompass()}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary-50 px-2.5 py-1.5 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100 dark:bg-primary-950 dark:text-primary-200 dark:hover:bg-primary-900"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Buka kompas
          </button>
        </div>
      </div>
      {sensor && (
        <QiblaCompassModal
          qibla={qibla}
          city={city}
          sensor={sensor}
          onClose={() => setSensor(null)}
        />
      )}
    </section>
  );
}
