import type {
  IbadahLog,
  IbadahTimezone,
  PrayerName,
  PrayerScheduleDay,
  ScheduleTimeName,
} from "@/types";

export const PRAYERS: { key: PrayerName; label: string }[] = [
  { key: "subuh", label: "Subuh" },
  { key: "dzuhur", label: "Dzuhur" },
  { key: "ashar", label: "Ashar" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isya", label: "Isya" },
];

export const SCHEDULE_TIMES: { key: ScheduleTimeName; label: string; prayer: boolean }[] = [
  { key: "imsak", label: "Imsak", prayer: false },
  { key: "subuh", label: "Subuh", prayer: true },
  { key: "terbit", label: "Terbit", prayer: false },
  { key: "dhuha", label: "Dhuha", prayer: false },
  { key: "dzuhur", label: "Dzuhur", prayer: true },
  { key: "ashar", label: "Ashar", prayer: true },
  { key: "maghrib", label: "Maghrib", prayer: true },
  { key: "isya", label: "Isya", prayer: true },
];

/** Amalan sunnah yang bisa dicentang (selain lima waktu dan tilawah). */
export const SUNNAH_ITEMS: { key: keyof IbadahLog; label: string }[] = [
  { key: "tahajud", label: "Tahajud" },
  { key: "dhuha", label: "Dhuha" },
  { key: "dzikir_pagi", label: "Dzikir pagi" },
  { key: "dzikir_petang", label: "Dzikir petang" },
  { key: "puasa", label: "Puasa" },
  { key: "sedekah", label: "Sedekah" },
];

export const ZONES: { value: IbadahTimezone; label: string }[] = [
  { value: "Asia/Jakarta", label: "WIB" },
  { value: "Asia/Makassar", label: "WITA" },
  { value: "Asia/Jayapura", label: "WIT" },
];

export interface CityPreset {
  name: string;
  lat: number;
  lng: number;
  tz: IbadahTimezone;
}

const WIB: IbadahTimezone = "Asia/Jakarta";
const WITA: IbadahTimezone = "Asia/Makassar";
const WIT: IbadahTimezone = "Asia/Jayapura";

/** Ibu kota provinsi dan kota besar; koordinat pusat kota. */
export const CITY_PRESETS: CityPreset[] = [
  { name: "Banda Aceh", lat: 5.5483, lng: 95.3238, tz: WIB },
  { name: "Medan", lat: 3.5952, lng: 98.6722, tz: WIB },
  { name: "Padang", lat: -0.9471, lng: 100.4172, tz: WIB },
  { name: "Pekanbaru", lat: 0.5071, lng: 101.4478, tz: WIB },
  { name: "Batam", lat: 1.0456, lng: 104.0305, tz: WIB },
  { name: "Jambi", lat: -1.6101, lng: 103.6131, tz: WIB },
  { name: "Palembang", lat: -2.9761, lng: 104.7754, tz: WIB },
  { name: "Bengkulu", lat: -3.7928, lng: 102.2608, tz: WIB },
  { name: "Bandar Lampung", lat: -5.3971, lng: 105.2668, tz: WIB },
  { name: "Pangkal Pinang", lat: -2.1316, lng: 106.1169, tz: WIB },
  { name: "Jakarta", lat: -6.1754, lng: 106.8272, tz: WIB },
  { name: "Bogor", lat: -6.5971, lng: 106.806, tz: WIB },
  { name: "Depok", lat: -6.4025, lng: 106.7942, tz: WIB },
  { name: "Tangerang", lat: -6.1783, lng: 106.6319, tz: WIB },
  { name: "Bekasi", lat: -6.2383, lng: 106.9756, tz: WIB },
  { name: "Serang", lat: -6.1104, lng: 106.164, tz: WIB },
  { name: "Bandung", lat: -6.9175, lng: 107.6191, tz: WIB },
  { name: "Cirebon", lat: -6.7063, lng: 108.557, tz: WIB },
  { name: "Semarang", lat: -6.9667, lng: 110.4167, tz: WIB },
  { name: "Yogyakarta", lat: -7.7956, lng: 110.3695, tz: WIB },
  { name: "Surakarta", lat: -7.5755, lng: 110.8243, tz: WIB },
  { name: "Surabaya", lat: -7.2575, lng: 112.7521, tz: WIB },
  { name: "Malang", lat: -7.9666, lng: 112.6326, tz: WIB },
  { name: "Pontianak", lat: -0.0263, lng: 109.3425, tz: WIB },
  { name: "Palangka Raya", lat: -2.2161, lng: 113.9135, tz: WIB },
  { name: "Denpasar", lat: -8.6705, lng: 115.2126, tz: WITA },
  { name: "Mataram", lat: -8.5833, lng: 116.1167, tz: WITA },
  { name: "Kupang", lat: -10.1772, lng: 123.607, tz: WITA },
  { name: "Banjarmasin", lat: -3.3186, lng: 114.5944, tz: WITA },
  { name: "Samarinda", lat: -0.5022, lng: 117.1536, tz: WITA },
  { name: "Balikpapan", lat: -1.2379, lng: 116.8529, tz: WITA },
  { name: "Tarakan", lat: 3.3, lng: 117.633, tz: WITA },
  { name: "Makassar", lat: -5.1477, lng: 119.4327, tz: WITA },
  { name: "Mamuju", lat: -2.6748, lng: 118.8885, tz: WITA },
  { name: "Palu", lat: -0.8917, lng: 119.8707, tz: WITA },
  { name: "Kendari", lat: -3.9985, lng: 122.5129, tz: WITA },
  { name: "Gorontalo", lat: 0.5435, lng: 123.0568, tz: WITA },
  { name: "Manado", lat: 1.4748, lng: 124.8421, tz: WITA },
  { name: "Ambon", lat: -3.6954, lng: 128.1814, tz: WIT },
  { name: "Ternate", lat: 0.7893, lng: 127.3842, tz: WIT },
  { name: "Sorong", lat: -0.8762, lng: 131.2558, tz: WIT },
  { name: "Manokwari", lat: -0.8615, lng: 134.062, tz: WIT },
  { name: "Jayapura", lat: -2.5337, lng: 140.7181, tz: WIT },
  { name: "Merauke", lat: -8.4932, lng: 140.4018, tz: WIT },
];

/** Jarak lingkaran besar (km). */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Kota preset terdekat untuk koordinat GPS, dipakai sebagai nama dan zona waktu awal. */
export function nearestCity(lat: number, lng: number) {
  let best = CITY_PRESETS[0];
  let bestKm = Infinity;
  for (const city of CITY_PRESETS) {
    const km = distanceKm(lat, lng, city.lat, city.lng);
    if (km < bestKm) {
      best = city;
      bestKm = km;
    }
  }
  return { city: best, km: bestKm };
}

/** Tanggal (YYYY-MM-DD) dan menit sejak tengah malam di zona waktu keluarga. */
export function zonedNow(timezone: string, now: Date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    seconds: Number(parts.second),
  };
}

export function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Daftar tanggal `count` hari yang berakhir di `end` (inklusif), dari yang terlama. */
export function lastDays(end: string, count: number) {
  return Array.from({ length: count }, (_, i) => addDays(end, i - count + 1));
}

export interface NextPrayer {
  key: PrayerName;
  label: string;
  time: string;
  minutesLeft: number;
  tomorrow: boolean;
}

/**
 * Sholat wajib berikutnya dari `minutes` (zona keluarga). Setelah Isya, dipakai Subuh besok
 * bila jadwal besok tersedia.
 */
export function nextPrayer(
  today: PrayerScheduleDay | undefined,
  tomorrow: PrayerScheduleDay | undefined,
  minutes: number,
): NextPrayer | null {
  if (!today) return null;
  for (const p of PRAYERS) {
    const at = toMinutes(today.times[p.key]);
    if (at > minutes)
      return { ...p, time: today.times[p.key], minutesLeft: at - minutes, tomorrow: false };
  }
  if (!tomorrow) return null;
  const at = toMinutes(tomorrow.times.subuh);
  return {
    key: "subuh",
    label: "Subuh",
    time: tomorrow.times.subuh,
    minutesLeft: 24 * 60 - minutes + at,
    tomorrow: true,
  };
}

/** Waktu sholat yang sedang berlangsung (Subuh berakhir saat terbit). */
export function currentPrayer(today: PrayerScheduleDay | undefined, minutes: number): PrayerName | null {
  if (!today) return null;
  let current: PrayerName | null = null;
  for (const p of PRAYERS) if (toMinutes(today.times[p.key]) <= minutes) current = p.key;
  if (current === "subuh" && minutes >= toMinutes(today.times.terbit)) return null;
  return current;
}

export function countdownLabel(minutes: number) {
  if (minutes <= 0) return "sekarang";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} menit lagi`;
  return m === 0 ? `${h} jam lagi` : `${h} jam ${m} menit lagi`;
}

/** Sudah boleh dicentang? Untuk hari ini, sholat baru bisa dicentang setelah waktunya masuk. */
export function prayerOpen(
  prayer: PrayerName,
  date: string,
  today: string,
  schedule: PrayerScheduleDay | undefined,
  minutes: number,
) {
  if (date < today) return true;
  if (date > today || !schedule) return false;
  return toMinutes(schedule.times[prayer]) <= minutes;
}

export const emptyLog = (memberId: string, date: string): IbadahLog => ({
  member_id: memberId,
  date,
  subuh: false,
  dzuhur: false,
  ashar: false,
  maghrib: false,
  isya: false,
  tahajud: false,
  dhuha: false,
  dzikir_pagi: false,
  dzikir_petang: false,
  puasa: false,
  sedekah: false,
  tilawah_pages: 0,
});

export function prayerCount(log?: Pick<IbadahLog, PrayerName>) {
  return log ? PRAYERS.filter((p) => log[p.key]).length : 0;
}

export function findLog(logs: IbadahLog[], memberId: string, date: string) {
  return logs.find((l) => l.member_id === memberId && l.date.slice(0, 10) === date);
}

export interface MemberRecap {
  memberId: string;
  perDay: number[]; // jumlah sholat wajib per tanggal
  prayers: number;
  tilawah: number;
  fasting: number;
  streak: number; // hari berturut-turut (berakhir di hari terakhir rentang / kemarin) dengan 5 waktu lengkap
}

/** Rekap mingguan per anggota. Hari ini yang belum lengkap tidak memutus streak. */
export function recapMember(logs: IbadahLog[], memberId: string, days: string[]): MemberRecap {
  const perDay = days.map((d) => prayerCount(findLog(logs, memberId, d)));
  let tilawah = 0;
  let fasting = 0;
  for (const d of days) {
    const log = findLog(logs, memberId, d);
    tilawah += log?.tilawah_pages ?? 0;
    if (log?.puasa) fasting += 1;
  }
  let streak = 0;
  let i = perDay.length - 1;
  if (i >= 0 && perDay[i] < 5) i -= 1;
  for (; i >= 0 && perDay[i] === 5; i -= 1) streak += 1;
  return { memberId, perDay, prayers: perDay.reduce((a, b) => a + b, 0), tilawah, fasting, streak };
}

const COMPASS = ["utara", "timur laut", "timur", "tenggara", "selatan", "barat daya", "barat", "barat laut"];

export function compassLabel(deg: number) {
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

/** Sisa hari menuju tanggal (YYYY-MM-DD) dari `today`. */
export function daysUntil(date: string, today: string) {
  return Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000,
  );
}

export function daysUntilLabel(days: number) {
  if (days === 0) return "Hari ini";
  if (days === 1) return "Besok";
  return `${days} hari lagi`;
}

/** Zona waktu awal dari bujur saat memakai GPS (bisa diubah pengguna). */
export function guessTimezone(lng: number): IbadahTimezone {
  if (lng < 114.5) return WIB;
  if (lng < 126.5) return WITA;
  return WIT;
}

/** Selisih sudut terpendek dari a ke b dalam rentang (−180, 180]; positif = searah jarum jam. */
export function angleDelta(a: number, b: number) {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return d === -180 ? 180 : d;
}
