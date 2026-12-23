# Habit — Panduan Agent

Habit adalah aplikasi manajemen keluarga (PWA) dari Senlabs Studio. Nama internal lama yang masih muncul di kode: Keluarga App, Family Hub.

## Mulai dari sini

1. Cek `git status` dan pertahankan perubahan pengguna yang sudah ada.
2. Baca dokumen yang terkait dengan tugas:

| Topik | Dokumen |
| --- | --- |
| Arsitektur dan alur data | `docs/technical/architecture.md` |
| Tabel dan migrasi | `docs/technical/database.md` |
| Endpoint, peran, dan realtime | `docs/api/README.md` |
| Perilaku tiap menu | `docs/features/` |
| Tampilan dan brand | `docs/design/` |
| Tes dan QA browser | `docs/technical/testing.md` |
| Rencana yang belum dikerjakan | `docs/plans/README.md` |

Jika dokumen berbeda dengan kode, kode yang berlaku. Perbaiki dokumennya.

## Struktur

```text
backend/    Go + Fiber: cmd, internal/{handlers,services,repositories,models,middleware,scheduler,websocket}, pkg
frontend/   Next.js 14: app, components, hooks, lib, stores, types, tests, scripts
landing/    Next.js 16 statis, build terpisah
docs/       Dokumentasi
```

## Cara kerja

- Kerjakan sesuai scope yang diminta. Untuk fitur lintas lapisan, selesaikan backend dulu, lalu frontend.
- Minta persetujuan sebelum menambah library, mengubah tagline/brand, atau memulai rencana di `docs/plans/`.
- Commit, push, atau deploy hanya jika pengguna meminta. Push ke `main` memicu **deploy production**, kecuali perubahannya hanya landing dan dokumentasi.
- Jangan ikutkan hasil build (`sw.js`, `workbox-*.js`, `.next*`) atau hasil QA (`docs/qa/`).
- Laporkan apa yang benar-benar diuji dan apa yang belum.
- Gunakan bahasa Indonesia santai saat berkomunikasi dengan pengguna.

### Memperbarui dokumentasi

Riwayat pekerjaan ada di git, jadi jangan menambah log sesi di file ini. Setelah perubahan:

- Perilaku menu berubah → perbarui `docs/features/`.
- Endpoint berubah → perbarui `docs/api/README.md` dan Postman collection.
- Tabel atau env berubah → perbarui `docs/technical/database.md` atau `docs/guides/environment.md`, serta `.env.example`.
- Keputusan pengguna atau pekerjaan terbuka berubah → perbarui bagian di bawah.

## Aturan yang wajib dijaga

### Isolasi keluarga

- Ambil `family_id`, `user_id`, dan `role` dari `c.Locals(...)`, tidak pernah dari body, query, atau path.
- Setiap query data keluarga harus memfilter `family_id`. Untuk data turunan, seperti catatan anak dan rincian liburan, periksa induknya.
- Batasi peran di route dengan `middleware.RequireRole`. Menyembunyikan menu di frontend saja tidak cukup.

### Backend

- Handler mengurus request/response, service mengurus aturan bisnis, repository mengurus query.
- Bentuk respons: `{ "data": ..., "message": "..." }`; error: `{ "message": "...", "code": "..." }` dengan `code` opsional.
- Perubahan yang bergantung pada nilai lama memakai transaksi dan row lock. Hindari `Save` pada snapshot karena bisa menimpa perubahan lain.
- Skema dibentuk oleh `AutoMigrate`. Setiap perubahan skema juga butuh file SQL baru di `backend/migrations/`; jangan ubah migrasi lama atau menghapus kolom.
- Route group baru yang menulis data memakai `wsHub.Notify("<resource>")`, dan petanya ditambah di `frontend/lib/realtime.ts`.
- Jangan mencatat token, kredensial, atau URL privat di log.

### Frontend

- Data server memakai TanStack Query; state UI dan sesi memakai Zustand.
- Pakai komponen bersama: `PageHeader`, `ModalFrame`, `ConfirmDialog`, `ActionMenu`, `ContentState`, `QueryError`.
- Setiap halaman punya loading, empty, dan error state, serta mendukung lebar 375 px dan tema gelap.
- Validasi form memakai Zod, dan backend tetap memvalidasi ulang. Hindari `any`.
- Menu, urutan, dan akses per peran diatur di `frontend/lib/navigation.ts`.

### Tanggal dan uang

- Hari bisnis mengikuti WIB, bukan zona perangkat. Pengecualian: Ibadah memakai zona keluarga (WIB/WITA/WIT).
- Jangan memakai `toISOString()` untuk menentukan tanggal hari ini.
- Mata uang IDR, maksimal dua desimal.

## Pemeriksaan

```bash
cd backend && go vet ./... && go test ./...
cd frontend && npm run lint && npx tsc --noEmit && npm test
cd landing && npm run typecheck && npm run build
```

Jalankan hanya bagian yang terkait perubahan. Tes integrasi database membutuhkan `HABIT_TEST_DATABASE_URL`; tanpanya tes itu dilewati.

## Keputusan pengguna

- Tagline tetap **“Kebiasaan kecil. Keluarga lebih dekat.”**
- Habit untuk seluruh keluarga, termasuk anak dengan akun dan peran sendiri. Anggota baru masuk sebagai `member`, lalu admin mengatur perannya.
- Keuangan, Tagihan, Anak, dan Dokumen hanya untuk admin dan anggota dewasa.
- Istilah di aplikasi: **Batas** untuk batas belanja per kategori, **Target** khusus tabungan.
- Landing tidak memakai tab Liburan. Liburan cukup disebut di ringkasan.
- Monetisasi memakai freemium per keluarga dan versi gratis maksimal 3 anggota. Konsepnya belum disetujui untuk diimplementasikan.
- Rencana storage: file keluarga pindah ke Google Drive pribadi anggota. Mulai dari Phase 0 (uji dua akun).

## Pekerjaan terbuka

- Landing: pilih domain publik, lalu tambahkan canonical, sitemap, dan Open Graph.
- Uji di HP fisik: kompas kiblat, menu bawah, Catat cepat, persetujuan anak, push notification, dan auto-zoom iOS pada form.
- `frontend/middleware.ts` belum memuat `/bills`, `/ibadah`, dan `/trips`. Halamannya masih dijaga di sisi klien.
- `window.confirm` masih dipakai di beberapa menu; gantinya `ConfirmDialog`.
- Belum ada rate limit untuk login, registrasi, dan gabung keluarga.
- Bergabung ke keluarga belum memicu sinkronisasi realtime.
- Backend tetap berjalan dengan `JWT_SECRET` bawaan jika variabelnya kosong. Sebaiknya ditolak saat `APP_ENV=production`.
