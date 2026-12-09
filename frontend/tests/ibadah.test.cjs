const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const file = path.resolve(__dirname, "../lib/ibadah.ts");
const mod = new Module(file, module);
mod.paths = Module._nodeModulePaths(path.dirname(file));
mod._compile(
  ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
  file,
);
const {
  zonedNow,
  nextPrayer,
  currentPrayer,
  countdownLabel,
  prayerOpen,
  lastDays,
  recapMember,
  emptyLog,
  compassLabel,
  daysUntil,
  daysUntilLabel,
  nearestCity,
  guessTimezone,
} = mod.exports;

const day = (date, times = {}) => ({
  date,
  hijri: { year: 1448, month: 6, day: 28, label: "28 Jumadil Akhir 1448 H" },
  fasting: null,
  times: {
    imsak: "03:58",
    subuh: "04:08",
    terbit: "05:28",
    dhuha: "05:56",
    dzuhur: "11:47",
    ashar: "15:14",
    maghrib: "18:02",
    isya: "19:18",
    ...times,
  },
});
const hm = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

test("zonedNow memakai zona keluarga, bukan zona perangkat", () => {
  const instant = new Date("2026-12-09T16:30:00Z");
  assert.deepEqual(zonedNow("Asia/Jakarta", instant), { date: "2026-12-09", minutes: hm("23:30"), seconds: 0 });
  assert.deepEqual(zonedNow("Asia/Jayapura", instant), { date: "2026-12-10", minutes: hm("01:30"), seconds: 0 });
});

test("nextPrayer: sholat berikutnya hari ini, lalu Subuh besok setelah Isya", () => {
  const today = day("2026-12-09");
  const tomorrow = day("2026-12-10", { subuh: "04:07" });
  assert.deepEqual(nextPrayer(today, tomorrow, hm("12:00")), {
    key: "ashar",
    label: "Ashar",
    time: "15:14",
    minutesLeft: 194,
    tomorrow: false,
  });
  const late = nextPrayer(today, tomorrow, hm("20:00"));
  assert.equal(late.key, "subuh");
  assert.equal(late.tomorrow, true);
  assert.equal(late.time, "04:07");
  assert.equal(late.minutesLeft, 487); // 20:00 → 04:07
  assert.equal(nextPrayer(today, undefined, hm("20:00")), null);
  assert.equal(nextPrayer(today, tomorrow, hm("04:08")).key, "dzuhur");
});

test("currentPrayer: Subuh berakhir saat terbit", () => {
  const today = day("2026-12-09");
  assert.equal(currentPrayer(today, hm("04:30")), "subuh");
  assert.equal(currentPrayer(today, hm("06:00")), null);
  assert.equal(currentPrayer(today, hm("16:00")), "ashar");
  assert.equal(currentPrayer(today, hm("03:00")), null);
  assert.equal(currentPrayer(today, hm("23:00")), "isya");
});

test("countdownLabel", () => {
  assert.equal(countdownLabel(0), "sekarang");
  assert.equal(countdownLabel(45), "45 menit lagi");
  assert.equal(countdownLabel(120), "2 jam lagi");
  assert.equal(countdownLabel(194), "3 jam 14 menit lagi");
});

test("prayerOpen: hari ini terkunci sebelum waktunya, hari lalu selalu terbuka", () => {
  const today = day("2026-12-09");
  assert.equal(prayerOpen("ashar", "2026-12-09", "2026-12-09", today, hm("15:13")), false);
  assert.equal(prayerOpen("ashar", "2026-12-09", "2026-12-09", today, hm("15:14")), true);
  assert.equal(prayerOpen("isya", "2026-12-08", "2026-12-09", undefined, 0), true);
  assert.equal(prayerOpen("subuh", "2026-12-10", "2026-12-09", today, hm("23:00")), false);
});

test("lastDays melewati batas bulan dan tahun", () => {
  assert.deepEqual(lastDays("2027-01-02", 4), ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
});

test("recapMember: total, tilawah, puasa dan streak", () => {
  const days = lastDays("2026-12-09", 7);
  const full = { subuh: true, dzuhur: true, ashar: true, maghrib: true, isya: true };
  const logs = [
    { ...emptyLog("a", "2026-12-05"), ...full },
    { ...emptyLog("a", "2026-12-06"), ...full, tilawah_pages: 4 },
    { ...emptyLog("a", "2026-12-07T00:00:00Z"), ...full, puasa: true },
    { ...emptyLog("a", "2026-12-08"), ...full, tilawah_pages: 2 },
    { ...emptyLog("a", "2026-12-09"), subuh: true }, // hari ini belum selesai: tidak memutus streak
    { ...emptyLog("b", "2026-12-09"), ...full },
  ];
  const a = recapMember(logs, "a", days);
  assert.deepEqual(a.perDay, [0, 0, 5, 5, 5, 5, 1]);
  assert.equal(a.prayers, 21);
  assert.equal(a.tilawah, 6);
  assert.equal(a.fasting, 1);
  assert.equal(a.streak, 4);
  assert.equal(recapMember(logs, "b", days).streak, 1);
  assert.equal(recapMember(logs, "c", days).prayers, 0);
});

test("compassLabel dan hitung mundur hari", () => {
  assert.equal(compassLabel(295), "barat laut");
  assert.equal(compassLabel(0), "utara");
  assert.equal(compassLabel(359), "utara");
  assert.equal(daysUntil("2027-01-06", "2026-12-09"), 28);
  assert.equal(daysUntilLabel(0), "Hari ini");
  assert.equal(daysUntilLabel(1), "Besok");
  assert.equal(daysUntilLabel(28), "28 hari lagi");
});

test("nearestCity dan guessTimezone untuk lokasi GPS", () => {
  const near = nearestCity(-6.2, 106.85);
  assert.equal(near.city.name, "Jakarta");
  assert.ok(near.km < 10);
  assert.equal(nearestCity(-8.65, 115.22).city.tz, "Asia/Makassar");
  assert.equal(guessTimezone(110.4), "Asia/Jakarta");
  assert.equal(guessTimezone(119.4), "Asia/Makassar");
  assert.equal(guessTimezone(140.7), "Asia/Jayapura");
});

test("compass turn direction uses the shortest way round", () => {
  const { angleDelta } = mod.exports;
  assert.equal(angleDelta(0, 295), -65); // menghadap utara → kiblat di kiri
  assert.equal(angleDelta(270, 295), 25); // menghadap barat → putar kanan sedikit
  assert.equal(angleDelta(350, 10), 20); // melewati 0°
  assert.equal(angleDelta(10, 350), -20);
  assert.equal(angleDelta(0, 180), 180);
  assert.equal(angleDelta(180, 0), 180);
  assert.equal(angleDelta(295, 295), 0);
});
