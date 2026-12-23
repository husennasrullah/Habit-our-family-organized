<p align="center">
  <img src="docs/brand/habit-v3/habit-app-icon-512.png" alt="Logo Habit" width="96">
</p>

<h1 align="center">Habit</h1>

<p align="center">
  <strong>Kebiasaan kecil. Keluarga lebih dekat.</strong><br>
  Aplikasi web untuk mengatur jadwal, tugas, keuangan, ibadah, dan catatan keluarga di satu tempat.
</p>

<p align="center">
  <a href="https://habit.senlabs.web.id">Buka aplikasi</a> ·
  <a href="docs/README.md">Dokumentasi</a> ·
  <a href="docs/api/README.md">API</a>
</p>

<p align="center">
  <img src="landing/public/previews/tasks.webp" alt="Halaman Tugas" width="49%">
  <img src="landing/public/previews/budget.webp" alt="Halaman Keuangan" width="49%">
  <img src="landing/public/previews/ibadah.webp" alt="Halaman Ibadah" width="49%">
  <img src="landing/public/previews/bills.webp" alt="Halaman Tagihan" width="49%">
</p>

## Fitur

| Kelompok | Menu | Yang bisa dilakukan |
| --- | --- | --- |
| Harian | **Kalender** | Mencatat acara dan melihat tanggal penting dari menu lain |
| | **Tugas** | Membagi tugas sekali atau berulang, menyetujui tugas anak, dan mengumpulkan poin |
| | **Ibadah** | Melihat jadwal sholat, tanggal Hijriah, dan arah kiblat, serta mengisi catatan harian |
| | **Jadwal Makan** | Merencanakan sarapan, makan siang, dan makan malam |
| Keuangan | **Keuangan** | Mencatat pemasukan, pengeluaran, batas belanja, tabungan, dan daftar belanja |
| | **Tagihan** | Mengingat jatuh tempo dan mencatat pembayaran sebagai pengeluaran |
| Keluarga | **Anak** | Mencatat pertumbuhan, vaksin, milestone, dan kesehatan |
| | **Liburan** | Menyusun itinerary, barang bawaan, biaya patungan, dan dokumen perjalanan |
| | **Kenangan** | Menyimpan cerita dan foto keluarga |
| | **Dokumen** | Menyimpan dokumen privat, dengan enkripsi opsional |

Habit adalah PWA, jadi bisa dipasang di HP tanpa toko aplikasi. Data tersinkron antarperangkat secara realtime, tersedia pengingat lewat push notification, dan akses diatur per peran: admin, anggota, anak, dan hanya-lihat.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, TanStack Query, Zustand |
| Backend | Go 1.25, Fiber v2, GORM |
| Data | PostgreSQL, Redis |
| File | MinIO, AWS S3, atau Cloudflare R2 |
| Landing page | Next.js 16, ekspor statis |
| Deployment | Docker Compose, GitHub Actions, GHCR |

## Menjalankan di lokal

Siapkan Docker dengan Compose, Go 1.25, dan Node.js 20.

```bash
git clone https://github.com/husennasrullah/Habit-our-family-organized.git
cd Habit-our-family-organized

# 1. Siapkan konfigurasi development
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# 2. Jalankan PostgreSQL, Redis, dan MinIO
docker compose up -d postgres redis minio

# 3. Jalankan backend
cd backend && go run ./cmd/main.go
```

Di terminal lain:

```bash
cd frontend
npm ci
npm run dev
```

Buka <http://localhost:3000>. API berjalan di <http://localhost:8080>, dan konsol MinIO di <http://localhost:9001>.

Panduan lengkap, termasuk pemasangan PWA dan notifikasi, ada di [Menjalankan Habit](docs/guides/running.md).

## Struktur repo

```text
.
├── backend/     API Go, WebSocket, scheduler, dan migrasi
├── frontend/    Aplikasi utama (PWA)
├── landing/     Landing page statis
├── docs/        Panduan, dokumentasi teknis, API, dan rencana
└── AGENTS.md    Aturan kerja untuk AI agent
```

## Dokumentasi

| Kebutuhan | Dokumen |
| --- | --- |
| Menjalankan aplikasi | [Panduan lokal](docs/guides/running.md) · [Environment variable](docs/guides/environment.md) |
| Merilis ke server | [Deployment](docs/guides/deployment.md) · [Keamanan](docs/guides/security.md) |
| Memahami sistem | [Arsitektur](docs/technical/architecture.md) · [Database](docs/technical/database.md) · [Storage](docs/technical/storage.md) |
| Memakai API | [Referensi API](docs/api/README.md) · [Postman collection](docs/api/habit.postman_collection.json) |
| Menguji perubahan | [Pengujian](docs/technical/testing.md) |
| Melihat rencana | [Rencana produk](docs/plans/README.md) |

## Keamanan

Jangan commit file `.env`, token, atau kunci privat. Repo hanya menyimpan `.env.example` berisi nilai contoh. Baca [panduan keamanan](docs/guides/security.md) sebelum merilis.
