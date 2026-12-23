# Arsitektur

```mermaid
flowchart LR
  user[Browser / PWA] -->|HTTPS| nginx[Nginx]
  nginx -->|/| fe[Frontend Next.js]
  nginx -->|/api, /ws| be[Backend Go Fiber]
  be --> pg[(PostgreSQL)]
  be --> redis[(Redis)]
  be --> s3[(MinIO / S3 / R2)]
  be -->|Web Push| push[Layanan push browser]
  push --> user
```

Frontend memanggil API langsung dari browser. Landing page adalah situs statis terpisah dan tidak terhubung ke API.

| Penyimpanan | Isi |
| --- | --- |
| PostgreSQL | Semua data utama, termasuk sesi login |
| Redis | Data sementara, seperti tiket WebSocket |
| Object storage | Foto dan dokumen. Lihat [Object storage](storage.md) |

## Backend

```text
backend/
├── cmd/main.go           Wiring, daftar route, dan scheduler
├── cmd/seed/             Data contoh untuk development
├── internal/
│   ├── handlers/         Request dan response HTTP
│   ├── services/         Aturan bisnis dan validasi
│   ├── repositories/     Query dan transaksi
│   ├── models/           Model GORM
│   ├── middleware/       Autentikasi, peran, dan tiket WebSocket
│   ├── scheduler/        Pengingat push
│   ├── prayer/           Perhitungan jadwal sholat dan Hijriah
│   └── websocket/        Hub realtime per keluarga
├── pkg/{jwt,storage}/    JWT dan klien object storage
└── migrations/           SQL perubahan skema
```

Alur request:

1. Middleware memeriksa JWT, lalu mengambil sesi, peran, dan keluarga terbaru dari database.
2. `RequireRole` membatasi peran, jika route membutuhkannya.
3. Handler membaca input, service memeriksa aturan, dan repository menjalankan query dengan filter `family_id`.
4. Setelah penulisan berhasil, hub WebSocket mengabarkan perubahan ke anggota keluarga yang sama.

## Frontend

```text
frontend/
├── app/(auth)/, app/(dashboard)/   Halaman login dan aplikasi
├── components/                     Komponen bersama dan komponen fitur
├── hooks/                          Query dan mutation TanStack Query
├── lib/                            Klien API, validasi, navigasi, tanggal, dan realtime
├── stores/                         State UI dan sesi (Zustand)
├── tests/                          Tes logika dengan Node test runner
└── scripts/                        QA browser dan pembuat aset
```

- `middleware.ts` mengarahkan pengguna yang belum login dari halaman terlindungi. Keamanan data tetap dijaga API.
- Saat access token kedaluwarsa, semua request menunggu satu proses refresh yang sama.
- Service worker menyediakan halaman offline dan push. Data API selalu diambil dari jaringan.

## Sinkronisasi realtime

```mermaid
sequenceDiagram
  participant A as Perangkat A
  participant API
  participant B as Perangkat B
  B->>API: POST /api/v1/ws/ticket
  API-->>B: Tiket sekali pakai (30 detik)
  B->>API: GET /ws?ticket=...
  A->>API: Simpan perubahan
  API-->>A: Berhasil
  API-->>B: {"type":"sync","payload":{"resource":"tasks"}}
  B->>API: Ambil ulang data tugas
```

Pesan hanya berisi nama resource, bukan datanya. Resource dipetakan ke query di `frontend/lib/realtime.ts`. Jika terputus, klien mencoba lagi dengan jeda 1 sampai 30 detik.

Hub disimpan di memori proses, sehingga realtime saat ini hanya bekerja untuk **satu instance backend**. Scheduler juga berjalan di setiap instance; menambah instance akan mengirim pengingat ganda.

## Scheduler

| Pengingat | Jadwal | File |
| --- | --- | --- |
| Jadwal Makan | 04.00 WIB, bisa diubah | `meal_notifier.go` |
| Tugas | 06.30 WIB | `task_notifier.go` |
| Tagihan | 07.00 WIB, bisa diubah | `bill_notifier.go` |
| Ibadah | Setiap menit, mengikuti zona waktu keluarga | `ibadah_notifier.go` |

Semua pengingat nonaktif jika kunci VAPID kosong.

## Keputusan teknis

- **Isolasi keluarga.** `family_id`, pengguna, dan peran berasal dari sesi, bukan input klien.
- **Tanggal bisnis WIB.** Tanggal hari ini tidak mengikuti zona waktu perangkat. Ibadah memakai zona waktu keluarga.
- **Kalender tanpa salinan.** Tanggal dari menu lain digabung saat dibaca, bukan disalin ke tabel acara.
- **Transaksi dan row lock.** Dipakai untuk perubahan yang saling bergantung, seperti bayar tagihan dan setoran tabungan.
- **Storage opsional.** API tetap berjalan ketika storage gagal; hanya fitur file yang nonaktif.
