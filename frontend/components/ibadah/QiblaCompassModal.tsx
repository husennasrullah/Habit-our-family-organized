"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { angleDelta, compassLabel } from "@/lib/ibadah";
import { cn } from "@/lib/utils";

type OrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };

const ALIGNED_DEG = 5;
const CARDINALS = [
  { deg: 0, label: "U" },
  { deg: 90, label: "T" },
  { deg: 180, label: "S" },
  { deg: 270, label: "B" },
];

/**
 * Kompas kiblat ukuran besar. Piringan berputar mengikuti arah HP sehingga
 * "U" selalu menunjuk utara sungguhan; penanda Ka'bah ada di sudut kiblat.
 * Saat arah HP (penunjuk atas) sejajar kiblat ±5°, tampilan berubah hijau.
 */
export function QiblaCompassModal({
  qibla,
  city,
  sensor,
  onClose,
}: {
  qibla: number;
  city: string;
  /** "active" bila izin sensor sudah didapat (iOS meminta lewat ketukan). */
  sensor: "active" | "denied" | "unsupported";
  onClose: () => void;
}) {
  const [heading, setHeading] = useState<number | null>(null);
  const [status, setStatus] = useState(sensor);
  // Rotasi kumulatif agar animasi tidak berputar balik saat melewati 0°/360°.
  const [dial, setDial] = useState(0);
  const last = useRef<number | null>(null);
  const buzzed = useRef(false);

  useEffect(() => {
    if (status !== "active") return;
    let received = false;
    const onOrientation = (event: Event) => {
      const e = event as OrientationEvent;
      let h: number | null = null;
      if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
      else if (e.absolute && typeof e.alpha === "number") h = (360 - e.alpha) % 360;
      if (h === null) return;
      received = true;
      setHeading(h);
      // Hitung di luar updater: updater harus murni (StrictMode memanggilnya dua kali).
      const previous = last.current;
      last.current = h;
      const step = previous === null ? null : angleDelta(previous, h);
      setDial((prev) => (step === null ? -h! : prev - step));
    };
    window.addEventListener("deviceorientationabsolute", onOrientation);
    window.addEventListener("deviceorientation", onOrientation);
    const timer = window.setTimeout(() => {
      if (!received) setStatus("unsupported");
    }, 3000);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("deviceorientationabsolute", onOrientation);
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, [status]);

  const diff = heading === null ? null : angleDelta(heading, qibla);
  const aligned = diff !== null && Math.abs(diff) <= ALIGNED_DEG;

  useEffect(() => {
    if (aligned && !buzzed.current) {
      buzzed.current = true;
      navigator.vibrate?.(60);
    } else if (!aligned && diff !== null && Math.abs(diff) > ALIGNED_DEG * 2) {
      buzzed.current = false;
    }
  }, [aligned, diff]);

  // Tanpa sensor: piringan diam dengan utara di atas.
  const rotation = heading === null ? 0 : dial;

  return (
    <ModalFrame
      onClose={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <section
        aria-labelledby="qibla-modal-title"
        className={cn(
          "relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border p-5 text-white shadow-2xl transition-colors duration-500",
          aligned
            ? "border-emerald-300/40 bg-gradient-to-b from-emerald-700 to-emerald-950"
            : "border-white/10 bg-gradient-to-b from-primary-900 to-primary-950",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="qibla-modal-title" className="text-base font-semibold">
              Arah kiblat
            </h2>
            <p className="text-xs text-white/70">
              {qibla.toFixed(0)}° dari utara · ke {compassLabel(qibla)} · {city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kompas"
            className="rounded-xl p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mx-auto mt-6 aspect-square w-full max-w-[18rem]">
          {/* Penunjuk arah HP (tetap di atas) */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute left-1/2 top-[-10px] z-10 h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[16px] border-x-transparent transition-colors",
              aligned ? "border-t-emerald-300" : "border-t-amber-300",
            )}
          />
          <svg
            viewBox="0 0 200 200"
            role="img"
            aria-label={`Kompas: kiblat ${qibla.toFixed(0)} derajat dari utara`}
            className="h-full w-full transition-transform duration-200 ease-out"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            <circle cx="100" cy="100" r="96" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
            {Array.from({ length: 72 }, (_, i) => i * 5).map((deg) => {
              const major = deg % 30 === 0;
              return (
                <line
                  key={deg}
                  x1="100"
                  y1="6"
                  x2="100"
                  y2={major ? 16 : 11}
                  stroke={major ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.3)"}
                  strokeWidth={major ? 1.6 : 0.8}
                  transform={`rotate(${deg} 100 100)`}
                />
              );
            })}
            {CARDINALS.map((c) => (
              <text
                key={c.label}
                x="100"
                y="32"
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill={c.deg === 0 ? "#fca5a5" : "rgba(255,255,255,0.85)"}
                transform={`rotate(${c.deg} 100 100)`}
              >
                {c.label}
              </text>
            ))}
            {/* Garis & penanda kiblat */}
            <g transform={`rotate(${qibla} 100 100)`}>
              <line x1="100" y1="100" x2="100" y2="44" stroke={aligned ? "#6ee7b7" : "#fcd34d"} strokeWidth="3" strokeLinecap="round" />
              <g transform="translate(100 34)">
                <rect x="-9" y="-9" width="18" height="18" rx="2" fill="#111827" stroke={aligned ? "#6ee7b7" : "#fcd34d"} strokeWidth="1.5" />
                <rect x="-9" y="-4" width="18" height="3" fill="#d4a017" />
              </g>
            </g>
            <circle cx="100" cy="100" r="5" fill="white" />
          </svg>
        </div>

        <div className="mt-6 text-center" aria-live="polite">
          {status === "active" ? (
            heading === null ? (
              <p className="text-sm text-white/80">Menunggu sensor kompas…</p>
            ) : aligned ? (
              <>
                <p className="text-lg font-bold">Sudah menghadap kiblat</p>
                <p className="mt-1 text-xs text-white/75">Arah HP {Math.round(heading)}°</p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold">
                  Putar ke {diff! > 0 ? "kanan" : "kiri"} {Math.abs(Math.round(diff!))}°
                </p>
                <p className="mt-1 text-xs text-white/75">
                  Arah HP {Math.round(heading)}° · kiblat {qibla.toFixed(0)}°
                </p>
              </>
            )
          ) : (
            <p className="text-sm text-white/80">
              {status === "denied"
                ? "Izin sensor ditolak. Kompas ditampilkan dengan utara di atas."
                : "Perangkat ini tidak punya sensor kompas. Kompas ditampilkan dengan utara di atas."}
            </p>
          )}
          <p className="mt-4 text-[11px] leading-relaxed text-white/60">
            Pegang HP mendatar dan jauhkan dari benda logam atau magnet. Bila
            arah terasa meleset, gerakkan HP membentuk angka 8 untuk kalibrasi.
          </p>
        </div>
      </section>
    </ModalFrame>
  );
}
