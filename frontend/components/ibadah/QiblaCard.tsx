"use client";

import { useEffect, useState } from "react";
import { Compass, Navigation } from "lucide-react";
import { compassLabel } from "@/lib/ibadah";

type OrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };
type PermissionApi = { requestPermission?: () => Promise<"granted" | "denied"> };

/**
 * Arah kiblat dari utara. Di HP, kompas memutar panah mengikuti arah perangkat
 * (iOS meminta izin sensor lewat ketukan tombol).
 */
export function QiblaCard({ qibla, city }: { qibla: number; city: string }) {
  const [heading, setHeading] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "active" | "unsupported" | "denied">("idle");

  useEffect(() => {
    if (state !== "active") return;
    let received = false;
    const onOrientation = (event: Event) => {
      const e = event as OrientationEvent;
      if (typeof e.webkitCompassHeading === "number") {
        received = true;
        setHeading(e.webkitCompassHeading);
      } else if (e.absolute && typeof e.alpha === "number") {
        received = true;
        setHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener("deviceorientationabsolute", onOrientation);
    window.addEventListener("deviceorientation", onOrientation);
    // Laptop/desktop sering punya API-nya tapi tanpa sensor: jangan menunggu selamanya.
    const timer = window.setTimeout(() => {
      if (!received) setState("unsupported");
    }, 3000);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("deviceorientationabsolute", onOrientation);
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, [state]);

  const startCompass = async () => {
    setHeading(null);
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setState("unsupported");
      return;
    }
    const api = DeviceOrientationEvent as unknown as PermissionApi;
    if (api.requestPermission) {
      try {
        if ((await api.requestPermission()) !== "granted") {
          setState("denied");
          return;
        }
      } catch {
        setState("denied");
        return;
      }
    }
    setState("active");
  };

  const rotation = heading === null ? qibla : qibla - heading;

  return (
    <section aria-labelledby="qibla-title" className="rounded-2xl border border-border bg-card p-4">
      <h2 id="qibla-title" className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Compass size={17} className="text-primary-600 dark:text-primary-300" aria-hidden="true" />
        Arah kiblat
      </h2>
      <div className="mt-3 flex items-center gap-4">
        <div
          className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-primary-100 bg-primary-50 dark:border-primary-900 dark:bg-primary-950/40"
          aria-hidden="true"
        >
          <span className="absolute top-0.5 text-[10px] font-bold text-muted-foreground">U</span>
          <Navigation
            size={30}
            className="text-primary-600 transition-transform duration-300 dark:text-primary-300"
            style={{ transform: `rotate(${rotation - 45}deg)` }}
            fill="currentColor"
          />
        </div>
        <div className="min-w-0 text-sm">
          <p className="text-2xl font-bold tabular-nums text-foreground">{qibla.toFixed(0)}°</p>
          <p className="text-xs text-muted-foreground">
            dari utara, ke arah {compassLabel(qibla)} · {city}
          </p>
          {state === "active" ? (
            <p className="mt-1 text-xs text-primary-700 dark:text-primary-300">
              {heading === null
                ? "Menunggu sensor kompas…"
                : "Panah menunjuk kiblat. Pegang HP mendatar."}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void startCompass()}
              className="mt-1 text-xs font-semibold text-primary-700 underline-offset-2 hover:underline dark:text-primary-300"
            >
              Pakai kompas HP
            </button>
          )}
          {state === "unsupported" && (
            <p className="mt-1 text-xs text-muted-foreground">Perangkat ini tidak punya sensor kompas.</p>
          )}
          {state === "denied" && (
            <p className="mt-1 text-xs text-muted-foreground">Izin sensor ditolak.</p>
          )}
        </div>
      </div>
    </section>
  );
}
