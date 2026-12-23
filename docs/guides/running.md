# Menjalankan Habit

Panduan setup lokal, memasang PWA, dan mengaktifkan notifikasi. Untuk server production, baca [Deployment](deployment.md).

## Kebutuhan

| Alat | Versi |
| --- | --- |
| Docker + Compose | Docker 24, Compose 2.20 atau lebih baru |
| Go | 1.25 (lihat `backend/go.mod`) |
| Node.js | 20.9 atau lebih baru |

## Setup

### 1. Siapkan environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Nilai contohnya sudah cocok dengan `docker-compose.yml`, jadi login email bisa langsung dipakai. Login Google dan push notification perlu konfigurasi tambahan. Penjelasan tiap variabel ada di [Environment variable](environment.md).

> File `.env.example` di root hanya untuk **production**. Jangan menyalinnya untuk development karena password Redis-nya berbeda dari `backend/.env`.

### 2. Jalankan layanan pendukung

```bash
docker compose up -d postgres redis minio
docker compose ps
```

### 3. Jalankan backend

```bash
cd backend
go run ./cmd/main.go
```

Tabel dibuat otomatis saat backend pertama kali berjalan. Cek hasilnya:

```bash
curl http://localhost:8080/health
```

### 4. Jalankan frontend

```bash
cd frontend
npm ci
npm run dev
```

Buka <http://localhost:3000>, daftar akun, lalu buat keluarga.

### Data contoh (opsional)

```bash
cd backend
go run ./cmd/seed/main.go
```

Perintah ini membuat **Keluarga Demo** dengan akun `admin@keluarga.dev` dan `member@keluarga.dev`, password `password123`. Data demo sebelumnya akan dihapus dan dibuat ulang.

> Jangan jalankan seed di production. Password akun demo diketahui publik.

## Alamat layanan

| Layanan | Alamat |
| --- | --- |
| Aplikasi | <http://localhost:3000> |
| API | <http://localhost:8080/api/v1> |
| Health check | <http://localhost:8080/health> |
| WebSocket | `ws://localhost:8080/ws` |
| Konsol MinIO | <http://localhost:9001> |

Landing page dijalankan terpisah. Lihat [`landing/README.md`](../../landing/README.md).

## Backend di Docker

```bash
docker compose --profile full up -d --build
```

Profil `full` menambahkan container backend; frontend tetap dijalankan dengan npm. Di `backend/.env`, ganti host ke nama service: `DB_HOST=postgres`, `REDIS_HOST=redis`, dan `STORAGE_ENDPOINT=minio:9000`.

`docker compose down` menghentikan layanan. Menambahkan `-v` juga **menghapus seluruh data lokal**.

## PWA

Service worker tidak aktif saat `npm run dev`. Untuk mencobanya:

```bash
cd frontend
npm run build
npm start
```

| Perangkat | Cara memasang |
| --- | --- |
| Android (Chrome) | Menu ⋮ → **Instal aplikasi** |
| iPhone/iPad (Safari) | Bagikan → **Tambah ke Layar Utama** |
| Laptop (Chrome/Edge) | Ikon instal di address bar |

Memasang PWA membutuhkan HTTPS, kecuali di `localhost`. Untuk mencoba dari HP, pakai domain HTTPS atau tunnel, lalu isi `NEXT_PUBLIC_API_URL` dengan alamat API yang bisa dijangkau HP dan build ulang frontend.

Saat offline, aplikasi hanya menampilkan halaman offline. Data keluarga tidak disimpan untuk dibaca offline.

## Push notification

1. Buat pasangan kunci VAPID:

   ```bash
   npx web-push generate-vapid-keys
   ```

2. Isi `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, dan `VAPID_SUBJECT` di `backend/.env`, lalu restart backend.
3. Di production build, buka **Pengaturan** atau **Jadwal Makan**, lalu aktifkan notifikasi dan beri izin di browser.

| Notifikasi | Jadwal (WIB) | Penerima |
| --- | --- | --- |
| Jadwal Makan | 04.00, `NOTIFICATION_TIME` | Anggota yang berlangganan |
| Tugas | 06.30 | Anggota sesuai tugasnya |
| Tagihan | 07.00, `BILL_NOTIFICATION_TIME` | Admin dan member |
| Ibadah | Mengikuti jadwal sholat dan zona waktu keluarga | Sesuai pengaturan |

Di iPhone, notifikasi membutuhkan iOS 16.4 atau lebih baru dan PWA yang sudah dipasang di layar utama.

## Masalah umum

| Gejala | Yang perlu dicek |
| --- | --- |
| Backend gagal terhubung ke database | Container `postgres` sudah `healthy`, dan `DB_HOST=localhost` saat backend berjalan di luar Docker |
| Redis menolak password | `REDIS_PASSWORD` di `backend/.env` sama dengan yang dipakai Compose (nilai awal `redis_pass`) |
| Password database ditolak setelah diganti | Volume PostgreSQL masih memakai password lama. Samakan nilainya; menghapus volume juga menghapus data |
| Port sudah dipakai | `lsof -i :8080`, lalu hentikan prosesnya |
| Unggah file gagal | MinIO berjalan dan `STORAGE_*` benar. Lihat [Object storage](../technical/storage.md) |
| Frontend tidak bisa memanggil API | `NEXT_PUBLIC_API_URL` benar. Build ulang jika memakai production build |
| Tombol notifikasi tidak muncul atau gagal | Gunakan HTTPS atau `localhost`, dan pastikan `/api/v1/push/vapid-key` tidak membalas 503 |
| PWA masih memakai versi lama | Tutup semua tab aplikasi, lalu buka lagi |
