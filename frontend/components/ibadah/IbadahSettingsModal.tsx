"use client";

import { useState } from "react";
import Link from "next/link";
import { LocateFixed, X } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CITY_PRESETS,
  PRAYERS,
  ZONES,
  guessTimezone,
  nearestCity,
} from "@/lib/ibadah";
import type { IbadahSettingsPayload } from "@/hooks/useIbadah";
import type { IbadahSettings, IbadahTimezone, PrayerName } from "@/types";

const inputClass =
  "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/20";
const labelClass = "mb-1 block text-xs font-medium text-foreground";
const CUSTOM = "__custom";

interface FormState {
  city: string;
  latitude: string;
  longitude: string;
  timezone: IbadahTimezone;
  hijri_offset: number;
  adjustments: Record<PrayerName, number>;
  prayer_reminder: boolean;
  prayer_lead_minutes: number;
  dzikir_reminder: boolean;
  fasting_reminder: boolean;
  friday_reminder: boolean;
}

const fromSettings = (s: IbadahSettings): FormState => ({
  city: s.city,
  latitude: String(s.latitude),
  longitude: String(s.longitude),
  timezone: s.timezone,
  hijri_offset: s.hijri_offset,
  adjustments: { ...s.adjustments },
  // Pengaturan pertama kali: sarankan pengingat sholat dan puasa aktif.
  prayer_reminder: s.configured ? s.prayer_reminder : true,
  prayer_lead_minutes: s.prayer_lead_minutes,
  dzikir_reminder: s.dzikir_reminder,
  fasting_reminder: s.configured ? s.fasting_reminder : true,
  friday_reminder: s.configured ? s.friday_reminder : true,
});

function presetFor(form: FormState) {
  const lat = Number(form.latitude);
  const lng = Number(form.longitude);
  return (
    CITY_PRESETS.find(
      (c) => c.name === form.city && Math.abs(c.lat - lat) < 1e-4 && Math.abs(c.lng - lng) < 1e-4,
    )?.name ?? CUSTOM
  );
}

function Toggle({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <span className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-foreground">
          {label}
        </label>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          checked ? "bg-primary-600" : "bg-neutral-300 dark:bg-neutral-600",
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-[22px]" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}

export function IbadahSettingsModal({
  settings,
  saving,
  onClose,
  onSave,
}: {
  settings: IbadahSettings;
  saving: boolean;
  onClose: () => void;
  onSave: (values: IbadahSettingsPayload) => void;
}) {
  const [form, setForm] = useState<FormState>(() => fromSettings(settings));
  const [preset, setPreset] = useState(() => presetFor(fromSettings(settings)));
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const [advanced, setAdvanced] = useState(
    () => settings.hijri_offset !== 0 || Object.values(settings.adjustments).some((v) => v !== 0),
  );

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const choosePreset = (name: string) => {
    setPreset(name);
    const city = CITY_PRESETS.find((c) => c.name === name);
    if (city)
      setForm((f) => ({
        ...f,
        city: city.name,
        latitude: String(city.lat),
        longitude: String(city.lng),
        timezone: city.tz,
      }));
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setError("Browser tidak mendukung lokasi. Pilih kota dari daftar.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        const near = nearestCity(lat, lng);
        setPreset(CUSTOM);
        setForm((f) => ({
          ...f,
          city:
            near.km <= 40
              ? near.city.name
              : near.km <= 150
                ? `Sekitar ${near.city.name}`
                : "Lokasi saya",
          latitude: String(lat),
          longitude: String(lng),
          timezone: near.km <= 150 ? near.city.tz : guessTimezone(lng),
        }));
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError("Lokasi tidak bisa dibaca. Izinkan akses lokasi atau pilih kota dari daftar.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    if (!form.city.trim()) return setError("Nama kota wajib diisi");
    if (form.latitude.trim() === "" || !Number.isFinite(latitude) || latitude < -65 || latitude > 65)
      return setError("Lintang harus angka antara -65 dan 65");
    if (form.longitude.trim() === "" || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)
      return setError("Bujur harus angka antara -180 dan 180");
    if (Object.values(form.adjustments).some((v) => !Number.isInteger(v) || v < -10 || v > 10))
      return setError("Koreksi menit harus bilangan bulat -10 sampai 10");
    setError("");
    onSave({ ...form, city: form.city.trim(), latitude, longitude });
  };

  return (
    <ModalFrame className="fixed inset-0 z-50 flex items-center justify-center p-4" onClose={onClose}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        onSubmit={submit}
        noValidate
        className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-card p-4 shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Pengaturan ibadah</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Lokasi jadwal
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={labelClass} htmlFor="ibadah-preset">
                Kota
              </label>
              <div className="flex gap-2">
                <select
                  id="ibadah-preset"
                  className={inputClass}
                  value={preset}
                  onChange={(e) => choosePreset(e.target.value)}
                >
                  {ZONES.map((z) => (
                    <optgroup key={z.value} label={z.label}>
                      {CITY_PRESETS.filter((c) => c.tz === z.value).map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <option value={CUSTOM}>Lainnya / koordinat sendiri</option>
                </select>
                <Button
                  type="button"
                  variant="outline"
                  onClick={useMyLocation}
                  loading={locating}
                  aria-label="Pakai lokasi saya"
                  title="Pakai lokasi saya"
                  className="shrink-0"
                >
                  <LocateFixed size={16} />
                  <span className="hidden sm:inline">Lokasi saya</span>
                </Button>
              </div>
            </div>
            {preset === CUSTOM && (
              <>
                <div className="col-span-2">
                  <label className={labelClass} htmlFor="ibadah-city">
                    Nama lokasi
                  </label>
                  <input
                    id="ibadah-city"
                    className={inputClass}
                    maxLength={80}
                    value={form.city}
                    onChange={(e) => set("city", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="ibadah-lat">
                    Lintang
                  </label>
                  <input
                    id="ibadah-lat"
                    inputMode="decimal"
                    className={inputClass}
                    value={form.latitude}
                    onChange={(e) => set("latitude", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="ibadah-lng">
                    Bujur
                  </label>
                  <input
                    id="ibadah-lng"
                    inputMode="decimal"
                    className={inputClass}
                    value={form.longitude}
                    onChange={(e) => set("longitude", e.target.value)}
                  />
                </div>
              </>
            )}
            <div>
              <label className={labelClass} htmlFor="ibadah-zone">
                Zona waktu
              </label>
              <select
                id="ibadah-zone"
                className={inputClass}
                value={form.timezone}
                onChange={(e) => set("timezone", e.target.value as IbadahTimezone)}
              >
                {ZONES.map((z) => (
                  <option key={z.value} value={z.value}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Pengingat
          </legend>
          <p className="text-xs text-muted-foreground">
            Dikirim ke perangkat anggota dewasa yang mengaktifkan notifikasi di{" "}
            <Link href="/settings" className="font-semibold text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
              Pengaturan
            </Link>
            .
          </p>
          <div className="divide-y divide-border">
            <Toggle
              id="ibadah-prayer"
              label="Waktu sholat"
              description="Lima waktu, sesuai jadwal di atas."
              checked={form.prayer_reminder}
              onChange={(v) => set("prayer_reminder", v)}
            />
            {form.prayer_reminder && (
              <div className="flex items-center justify-between gap-3 py-2">
                <label htmlFor="ibadah-lead" className="text-sm text-foreground">
                  Kirim
                </label>
                <select
                  id="ibadah-lead"
                  className={cn(inputClass, "w-auto")}
                  value={form.prayer_lead_minutes}
                  onChange={(e) => set("prayer_lead_minutes", Number(e.target.value))}
                >
                  <option value={0}>Tepat waktu</option>
                  <option value={5}>5 menit sebelumnya</option>
                  <option value={10}>10 menit sebelumnya</option>
                  <option value={15}>15 menit sebelumnya</option>
                  <option value={30}>30 menit sebelumnya</option>
                </select>
              </div>
            )}
            <Toggle
              id="ibadah-dzikir"
              label="Dzikir pagi & petang"
              description="20 menit setelah Subuh dan Ashar."
              checked={form.dzikir_reminder}
              onChange={(v) => set("dzikir_reminder", v)}
            />
            <Toggle
              id="ibadah-fasting"
              label="Puasa"
              description="Malam sebelum puasa sunnah (20.00) dan sahur saat Ramadhan."
              checked={form.fasting_reminder}
              onChange={(v) => set("fasting_reminder", v)}
            />
            <Toggle
              id="ibadah-friday"
              label="Jumat"
              description="Jumat pagi 06.30: Al-Kahfi, shalawat, sholat Jumat."
              checked={form.friday_reminder}
              onChange={(v) => set("friday_reminder", v)}
            />
          </div>
        </fieldset>

        <div className="mt-4">
          <button
            type="button"
            aria-expanded={advanced}
            onClick={() => setAdvanced((v) => !v)}
            className="text-xs font-semibold text-primary-700 underline-offset-2 hover:underline dark:text-primary-300"
          >
            {advanced ? "Sembunyikan koreksi" : "Koreksi jadwal & tanggal Hijriah"}
          </button>
          {advanced && (
            <div className="mt-3 space-y-3 rounded-xl bg-muted/50 p-3">
              <div>
                <label className={labelClass} htmlFor="ibadah-hijri">
                  Koreksi tanggal Hijriah
                </label>
                <select
                  id="ibadah-hijri"
                  className={inputClass}
                  value={form.hijri_offset}
                  onChange={(e) => set("hijri_offset", Number(e.target.value))}
                >
                  {[-2, -1, 0, 1, 2].map((v) => (
                    <option key={v} value={v}>
                      {v === 0 ? "Tanpa koreksi" : `${v > 0 ? "+" : ""}${v} hari`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className={labelClass}>Koreksi menit (samakan dengan masjid setempat)</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {PRAYERS.map((p) => (
                    <div key={p.key}>
                      <label htmlFor={`adj-${p.key}`} className="block text-center text-[11px] text-muted-foreground">
                        {p.label}
                      </label>
                      <input
                        id={`adj-${p.key}`}
                        type="number"
                        inputMode="numeric"
                        min={-10}
                        max={10}
                        step={1}
                        className={cn(inputClass, "px-1 text-center")}
                        value={form.adjustments[p.key]}
                        onChange={(e) =>
                          set("adjustments", {
                            ...form.adjustments,
                            [p.key]: e.target.value === "" ? 0 : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={saving}>
            Simpan
          </Button>
        </div>
      </form>
    </ModalFrame>
  );
}
