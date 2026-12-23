# Dokumentasi Habit

## Panduan

| Dokumen | Isi |
| --- | --- |
| [Menjalankan Habit](guides/running.md) | Setup lokal, PWA, push notification, dan solusi masalah umum |
| [Environment variable](guides/environment.md) | Semua variabel backend, frontend, dan production |
| [Deployment](guides/deployment.md) | VPS, GitHub Actions, Nginx, dan Google OAuth |
| [Keamanan](guides/security.md) | Pengelolaan secret dan checklist rilis |

## Teknis

| Dokumen | Isi |
| --- | --- |
| [Arsitektur](technical/architecture.md) | Komponen, alur request, sesi, realtime, dan scheduler |
| [Database](technical/database.md) | Tabel, relasi, dan aturan migrasi |
| [Object storage](technical/storage.md) | MinIO, S3, R2, dan enkripsi dokumen |
| [Pengujian](technical/testing.md) | Tes backend, frontend, integrasi, dan QA browser |
| [API](api/README.md) | Autentikasi, daftar endpoint, WebSocket, dan Postman |

## Fitur

[Kalender](features/calendar.md) · [Tugas](features/tasks.md) · [Ibadah](features/ibadah.md) · [Jadwal Makan](features/meals.md) · [Keuangan](features/finance.md) · [Tagihan](features/bills.md) · [Anak](features/kids.md) · [Liburan](features/trips.md) · [Kenangan](features/memories.md) · [Pengaturan dan sesi](features/settings-and-sessions.md)

Aturan menu Dokumen ada di [Object storage](technical/storage.md#dokumen-keluarga).

## Desain dan landing page

| Dokumen | Isi |
| --- | --- |
| [Design system](design/design-system.md) | Warna, tipografi, layout, dan komponen bersama |
| [Logo](design/logo.md) | Identitas aktif dan cara membuat ulang ikon |
| [Ilustrasi](design/illustrations.md) | Inventaris aset dan prompt |
| [Landing page](landing/landing-page.md) | Implementasi, hosting, dan riwayat perubahan |
| [Copywriting](landing/copywriting.md) | Brief, naskah, dan dasar klaim |

## Rencana

[Status semua rencana](plans/README.md): penyimpanan Google Drive, freemium, Android TWA, dan ide fitur.

## Folder pendukung

- `brand/`: sumber SVG logo, dipakai oleh script pembuat ikon.
- `data/`: sumber data pertumbuhan WHO.
- `qa/`: tempat hasil script QA browser. Isinya tidak di-commit.
