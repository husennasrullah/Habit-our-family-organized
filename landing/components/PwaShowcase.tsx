"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "./Icon";

const screens = [
  {
    id: "dashboard",
    label: "Beranda",
    title: "Beranda yang merangkum hari ini.",
    body: "Agenda, tugas, dan menu makan hari ini ada di satu layar.",
  },
  {
    id: "ibadah",
    label: "Ibadah",
    title: "Waktu sholat dalam genggaman.",
    body: "Hitung mundur ke sholat berikutnya, lalu centang ibadah harianmu.",
  },
  {
    id: "tasks",
    label: "Tugas",
    title: "Tugas anak, dicek orang tua.",
    body: "Anak mencentang tugasnya. Orang tua menyetujui atau memintanya diulang.",
  },
  {
    id: "budget",
    label: "Keuangan",
    title: "Sisa uang bulan ini, sekali lihat.",
    body: "Pemasukan, pengeluaran, dan batas belanja per kategori.",
  },
  {
    id: "bills",
    label: "Tagihan",
    title: "Tagihan yang perlu dibayar duluan.",
    body: "Yang terlambat ditandai merah. Satu ketukan untuk mencatat pembayaran.",
  },
  {
    id: "quick",
    label: "Catat cepat",
    title: "Tombol + untuk mencatat apa saja.",
    body: "Pengeluaran, pemasukan, tugas, agenda, belanja, atau kenangan.",
  },
];

const count = screens.length;
const SWIPE = 40;

/** Offset of slide `index` from the active one, wrapped to [-count/2, count/2). */
function offsetOf(index: number, active: number) {
  const half = Math.floor(count / 2);
  return ((((index - active + half) % count) + count) % count) - half;
}

export function PwaShowcase() {
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState(0);
  const [announce, setAnnounce] = useState(false);
  const previous = useRef<number[]>(screens.map((_, i) => offsetOf(i, 0)));
  const pointer = useRef<{ id: number; x: number; width: number } | null>(
    null,
  );
  const moved = useRef(false);

  const offsets = screens.map((_, i) => offsetOf(i, active));
  // A slide that wraps from one end of the arc to the other jumps without animating.
  const jumps = offsets.map((o, i) => Math.abs(o - previous.current[i]) > 1);
  useEffect(() => {
    previous.current = offsets;
  });

  const go = (next: number) => {
    setAnnounce(true);
    setActive(((next % count) + count) % count);
  };

  const screen = screens[active];

  return (
    <div className="pwa-showcase">
      <div
        className="pwa-stage"
        role="region"
        aria-roledescription="carousel"
        aria-label="Tampilan Habit di HP"
        tabIndex={0}
        style={{ "--drag": drag } as CSSProperties}
        data-dragging={drag !== 0 ? "" : undefined}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") go(active + 1);
          else if (event.key === "ArrowLeft") go(active - 1);
          else return;
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          pointer.current = {
            id: event.pointerId,
            x: event.clientX,
            width: event.currentTarget.clientWidth,
          };
          moved.current = false;
        }}
        onPointerMove={(event) => {
          const p = pointer.current;
          if (!p || p.id !== event.pointerId) return;
          const dx = event.clientX - p.x;
          if (!moved.current && Math.abs(dx) > 6) {
            moved.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          if (moved.current)
            setDrag(Math.max(-1, Math.min(1, dx / (p.width * 0.45))));
        }}
        onPointerUp={(event) => {
          const p = pointer.current;
          pointer.current = null;
          setDrag(0);
          if (!p || !moved.current) return;
          const dx = event.clientX - p.x;
          if (dx <= -SWIPE) go(active + 1);
          else if (dx >= SWIPE) go(active - 1);
        }}
        onPointerCancel={() => {
          pointer.current = null;
          setDrag(0);
        }}
      >
        <span className="pwa-arc-ring" aria-hidden="true" />
        <span className="pwa-arc-glow" aria-hidden="true" />
        {screens.map((s, i) => {
          const o = offsets[i];
          const distance = Math.abs(o);
          return (
            <div
              key={s.id}
              className="pwa-slot"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} dari ${count}: ${s.label}`}
              aria-hidden={o !== 0}
              data-jump={jumps[i] ? "" : undefined}
              data-far={distance > 2 ? "" : undefined}
              style={
                {
                  "--o": o,
                  "--d": distance,
                  zIndex: 10 - distance,
                } as CSSProperties
              }
              onClick={() => {
                if (!moved.current && o !== 0) go(i);
              }}
            >
              <div className="pwa-device">
                <span className="pwa-notch" />
                <Image
                  src={`/previews/mobile/${s.id}.webp`}
                  alt={`Tampilan ${s.label} Habit di HP, dengan data contoh`}
                  width={585}
                  height={1266}
                  sizes="(max-width: 599px) 190px, 250px"
                  draggable={false}
                  loading="eager"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="pwa-controls">
        <button
          type="button"
          className="pwa-arrow"
          aria-label="Tampilan sebelumnya"
          onClick={() => go(active - 1)}
        >
          <Icon name="arrow" size={18} style={{ transform: "scaleX(-1)" }} />
        </button>
        <div className="pwa-picker" aria-label="Pilih tampilan">
          {screens.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-current={i === active ? "true" : undefined}
              onClick={() => go(i)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="pwa-arrow"
          aria-label="Tampilan berikutnya"
          onClick={() => go(active + 1)}
        >
          <Icon name="arrow" size={18} />
        </button>
      </div>

      <div
        className="pwa-caption"
        aria-live={announce ? "polite" : "off"}
        aria-atomic="true"
      >
        <strong>{screen.title}</strong>
        <span>{screen.body}</span>
      </div>
      <p className="pwa-hint">
        Geser layar HP ke kiri atau kanan · data contoh
      </p>
    </div>
  );
}
