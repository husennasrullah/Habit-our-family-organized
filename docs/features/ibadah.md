# Ibadah

Jadwal sholat, tanggal Hijriah, arah kiblat, dan catatan ibadah harian untuk setiap anggota.

## Jadwal sholat

- Dihitung di backend tanpa layanan luar memakai kriteria Kemenag: Subuh 20°, Isya 18°, dan ihtiyath 2 menit.
- Lokasi dan zona waktu (WIB, WITA, atau WIT) diatur per keluarga. Koordinat harus cocok dengan zona waktunya.
- Tiap waktu sholat bisa dikoreksi −10 sampai +10 menit.
- Tanggal Hijriah memakai kalender tabular, jadi bisa berbeda sekitar satu hari dari penetapan resmi. Koreksinya −2 sampai +2 hari.

## Catatan harian

- Berisi lima waktu sholat, tahajud, dhuha, dzikir pagi dan petang, puasa, sedekah, serta halaman tilawah (0–604).
- Setiap anggota mengisi catatannya sendiri. Admin dan member bisa mengisikan catatan anak.
- Catatan bisa diubah sampai 30 hari ke belakang, tetapi tidak untuk tanggal yang akan datang.

## Pengingat

Semua pengingat bisa diaktifkan terpisah: waktu sholat (0–30 menit sebelumnya), dzikir, puasa sunnah, dan Jumat. Pengecekan berjalan setiap menit mengikuti zona waktu keluarga.

## Batasan

- Kompas kiblat membutuhkan sensor perangkat dan belum diuji pada berbagai HP fisik.
- Fitur Ibadah tidak akan dikunci di paket berbayar. Lihat [Freemium](../plans/freemium.md).

## Kode terkait

`frontend/app/(dashboard)/ibadah/`, `backend/internal/prayer/`, `backend/internal/services/ibadah_service.go`, `backend/internal/scheduler/ibadah_notifier.go`, dan migrasi `017`.
