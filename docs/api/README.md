# API Habit

Base URL lokal: `http://localhost:8080/api/v1`
Base URL production: `https://habit.senlabs.web.id/api/v1`

## Postman

1. Impor [koleksi](habit.postman_collection.json) dan [environment lokal](habit.postman_environment.json).
2. Pilih environment **Habit — Local**, lalu isi `user_password` (minimal 8 karakter).
3. Jalankan **Auth → Register** atau **Login**, lalu **Keluarga → Buat keluarga**.

Token dan ID hasil request disimpan otomatis ke variabel koleksi, jadi request berikutnya bisa langsung dijalankan. Untuk unggahan, pilih file di tab Body.

Jangan commit environment yang berisi token atau password asli. Simpan versi pribadi dengan nama berakhiran `.local.postman_environment.json` agar diabaikan Git.

## Autentikasi

```http
Authorization: Bearer <access_token>
```

- `POST /auth/login` mengembalikan `access_token` (15 menit), `refresh_token` (7 hari), dan data anggota.
- `POST /auth/refresh` menerima `refresh_token` di body atau cookie HttpOnly.
- Logout mencabut sesi, sehingga kedua token langsung tidak berlaku.
- Keluarga dan peran selalu diambil dari sesi. Mengirim `family_id` tidak berpengaruh.

## Format respons

```json
{ "data": { "id": "…" }, "message": "berhasil" }
```

```json
{ "message": "token tidak ditemukan", "code": "UNAUTHORIZED" }
```

`code` tidak selalu ada. Nilai yang dipakai: `UNAUTHORIZED`, `INVALID_TOKEN`, `FORBIDDEN`, `INVALID_CREDENTIALS`, dan `INVALID_REFRESH_TOKEN`.

| Status | Arti |
| --- | --- |
| `400` | Input tidak valid atau melanggar aturan |
| `401` | Belum login, atau sesi tidak berlaku |
| `403` | Peran tidak diizinkan |
| `404` | Data tidak ada di keluarga ini |
| `409` | Konflik, misalnya tagihan sudah dibayar |
| `503` | Storage, push, atau pemeriksaan sesi sedang tidak tersedia |

## Aturan umum

- Tanggal memakai `YYYY-MM-DD` dan mengikuti WIB. Waktu acara memakai RFC 3339.
- Nominal berupa angka dalam IDR, maksimal dua desimal.
- ID berupa UUID.
- Ukuran request maksimal 50 MB. Batas tiap unggahan lebih kecil: foto profil 2 MB, foto kenangan 8 MB per foto, serta dokumen dan lampiran liburan 10 MB.
- Belum ada pagination. Sebagian daftar difilter lewat query, misalnya `month` dan `year`.

## Endpoint

Path relatif terhadap `/api/v1`, kecuali `/health`. Contoh body dan pilihan nilai tersedia di Postman.

| Akses | Peran |
| --- | --- |
| Publik | Tanpa login |
| Semua | Semua anggota yang login |
| Dewasa | `admin` dan `member` |
| Dewasa, anak | `admin`, `member`, dan `child` |
| Admin | `admin` |

Beberapa endpoint punya aturan tambahan di service. Misalnya, anggota biasa hanya bisa mengubah profilnya sendiri, dan anak hanya bisa menyelesaikan tugasnya sendiri.

### Sistem

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/health` | Publik | Health check |

### Auth

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Publik | Register |
| `POST` | `/auth/login` | Publik | Login |
| `POST` | `/auth/refresh` | Publik | Refresh token |
| `GET` | `/auth/google` | Publik | Login Google |
| `GET` | `/auth/google/callback` | Publik | Callback Google |
| `GET` | `/auth/me` | Semua | Profil saya |
| `PUT` | `/auth/password` | Semua | Ganti password |
| `POST` | `/auth/logout` | Semua | Logout |

### Keluarga

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `POST` | `/family` | Semua | Buat keluarga |
| `GET` | `/family` | Semua | Detail keluarga |
| `PUT` | `/family` | Admin | Ubah nama keluarga |
| `POST` | `/family/invite-code` | Admin | Ganti kode undangan |
| `POST` | `/family/avatar` | Semua | Unggah foto profil |
| `GET` | `/family/members/:id/avatar` | Semua | Foto anggota |
| `POST` | `/family/join` | Semua | Gabung keluarga |
| `GET` | `/family/members` | Semua | Daftar anggota |
| `PUT` | `/family/members/:id` | Semua | Ubah anggota |
| `DELETE` | `/family/members/:id` | Admin | Keluarkan anggota |

### Kalender

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/events` | Semua | Daftar acara |
| `POST` | `/events` | Semua | Buat acara |
| `PUT` | `/events/:id` | Semua | Ubah acara |
| `DELETE` | `/events/:id` | Semua | Hapus acara |

### Tugas

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/tasks` | Semua | Daftar tugas |
| `GET` | `/tasks/leaderboard` | Semua | Papan poin |
| `GET` | `/tasks/settings` | Semua | Pengaturan tugas |
| `PUT` | `/tasks/settings` | Admin | Ubah pengaturan tugas |
| `POST` | `/tasks` | Dewasa | Buat tugas |
| `PUT` | `/tasks/:id` | Dewasa | Ubah tugas |
| `PATCH` | `/tasks/:id/complete` | Dewasa, anak | Selesaikan tugas |
| `PATCH` | `/tasks/:id/reopen` | Dewasa, anak | Buka kembali tugas |
| `PATCH` | `/tasks/:id/approve` | Dewasa | Setujui tugas anak |
| `DELETE` | `/tasks/:id` | Dewasa | Hapus tugas |

### Keuangan

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/expenses` | Dewasa | Daftar pengeluaran |
| `GET` | `/expenses/summary` | Dewasa | Ringkasan bulanan |
| `POST` | `/expenses` | Dewasa | Catat pengeluaran |
| `PUT` | `/expenses/:id` | Dewasa | Ubah pengeluaran |
| `DELETE` | `/expenses/:id` | Dewasa | Hapus pengeluaran |
| `GET` | `/incomes` | Dewasa | Daftar pemasukan |
| `POST` | `/incomes` | Dewasa | Catat pemasukan |
| `PUT` | `/incomes/:id` | Dewasa | Ubah pemasukan |
| `DELETE` | `/incomes/:id` | Dewasa | Hapus pemasukan |
| `GET` | `/budgets` | Dewasa | Daftar batas |
| `POST` | `/budgets` | Dewasa | Simpan batas |
| `DELETE` | `/budgets/:id` | Dewasa | Hapus batas |
| `GET` | `/shopping-items` | Dewasa | Daftar item |
| `POST` | `/shopping-items` | Dewasa | Tambah item |
| `POST` | `/shopping-items/checkout` | Dewasa | Selesaikan belanja |
| `PATCH` | `/shopping-items/:id/check` | Dewasa | Centang item |
| `DELETE` | `/shopping-items/clear-checked` | Dewasa | Hapus item tercentang |
| `DELETE` | `/shopping-items/:id` | Dewasa | Hapus item |
| `GET` | `/financial-goals` | Dewasa | Daftar target |
| `GET` | `/financial-goals/:id/entries` | Dewasa | Riwayat target |
| `POST` | `/financial-goals` | Dewasa | Buat target |
| `PUT` | `/financial-goals/:id` | Dewasa | Ubah target |
| `PATCH` | `/financial-goals/:id/progress` | Dewasa | Tambah dana |
| `DELETE` | `/financial-goals/:id` | Dewasa | Hapus target |
| `GET` | `/bills` | Dewasa | Daftar tagihan |
| `POST` | `/bills` | Dewasa | Buat tagihan |
| `PUT` | `/bills/:id` | Dewasa | Ubah tagihan |
| `DELETE` | `/bills/:id` | Dewasa | Hapus tagihan |
| `POST` | `/bills/:id/pay` | Dewasa | Bayar tagihan |
| `GET` | `/bills/:id/payments` | Dewasa | Riwayat pembayaran |
| `DELETE` | `/bills/:id/payments/:payment_id` | Dewasa | Batalkan pembayaran |

### Ibadah

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/ibadah/settings` | Semua | Pengaturan |
| `PUT` | `/ibadah/settings` | Dewasa | Ubah pengaturan |
| `GET` | `/ibadah/schedule` | Semua | Jadwal sholat |
| `GET` | `/ibadah/islamic-days` | Semua | Hari besar Islam |
| `GET` | `/ibadah/logs` | Semua | Catatan ibadah |
| `PUT` | `/ibadah/logs/:date` | Dewasa, anak | Simpan catatan |

### Jadwal Makan

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/meal-plans` | Semua | Daftar menu |
| `POST` | `/meal-plans` | Semua | Tambah menu |
| `PUT` | `/meal-plans/:id` | Semua | Ubah menu |
| `DELETE` | `/meal-plans/:id` | Semua | Hapus menu |

### Anak

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/kids` | Dewasa | Daftar anak |
| `POST` | `/kids` | Dewasa | Tambah anak |
| `PUT` | `/kids/:id` | Dewasa | Ubah anak |
| `DELETE` | `/kids/:id` | Dewasa | Hapus anak |
| `GET` | `/kids/:id/growth` | Dewasa | Daftar pertumbuhan |
| `POST` | `/kids/:id/growth` | Dewasa | Tambah pertumbuhan |
| `GET` | `/kids/:id/vaccines` | Dewasa | Daftar vaksin |
| `POST` | `/kids/:id/vaccines` | Dewasa | Tambah vaksin |
| `PATCH` | `/kids/:id/vaccines/:vaccine_id/given` | Dewasa | Tandai sudah diberikan |
| `GET` | `/kids/:id/milestones` | Dewasa | Daftar milestone |
| `POST` | `/kids/:id/milestones` | Dewasa | Tambah milestone |
| `PATCH` | `/kids/:id/milestones/:milestone_id/toggle` | Dewasa | Toggle milestone — endpoint lama |
| `GET` | `/kids/:id/health` | Dewasa | Daftar kesehatan |
| `POST` | `/kids/:id/health` | Dewasa | Tambah kesehatan |
| `PUT` | `/kids/:id/growth/:record_id` | Dewasa | Ubah pertumbuhan |
| `DELETE` | `/kids/:id/growth/:record_id` | Dewasa | Hapus pertumbuhan |
| `PUT` | `/kids/:id/vaccines/:record_id` | Dewasa | Ubah vaksin |
| `DELETE` | `/kids/:id/vaccines/:record_id` | Dewasa | Hapus vaksin |
| `PUT` | `/kids/:id/milestones/:record_id` | Dewasa | Ubah milestone |
| `DELETE` | `/kids/:id/milestones/:record_id` | Dewasa | Hapus milestone |
| `PUT` | `/kids/:id/health/:record_id` | Dewasa | Ubah kesehatan |
| `DELETE` | `/kids/:id/health/:record_id` | Dewasa | Hapus kesehatan |
| `PATCH` | `/kids/:id/milestones/:milestone_id/achievement` | Dewasa | Atur pencapaian |

### Liburan

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/trips` | Semua | Daftar liburan |
| `POST` | `/trips` | Semua | Buat liburan |
| `GET` | `/trips/:id` | Semua | Detail liburan |
| `PUT` | `/trips/:id` | Semua | Ubah liburan |
| `DELETE` | `/trips/:id` | Semua | Hapus liburan |
| `POST` | `/trips/:id/itineraries` | Semua | Tambah kegiatan |
| `PUT` | `/trips/:id/itineraries/:itinerary_id` | Semua | Ubah kegiatan |
| `DELETE` | `/trips/:id/itineraries/:itinerary_id` | Semua | Hapus kegiatan |
| `POST` | `/trips/:id/itineraries/:itinerary_id/budgets` | Semua | Tambah rincian biaya |
| `DELETE` | `/trips/:id/itineraries/:itinerary_id/budgets/:budget_id` | Semua | Hapus rincian biaya |
| `POST` | `/trips/:id/packing` | Semua | Tambah barang |
| `PATCH` | `/trips/:id/packing/:item_id/toggle` | Semua | Centang barang |
| `DELETE` | `/trips/:id/packing/:item_id` | Semua | Hapus barang |
| `POST` | `/trips/:id/expenses` | Semua | Tambah biaya |
| `PUT` | `/trips/:id/expenses/:expense_id` | Semua | Ubah biaya |
| `DELETE` | `/trips/:id/expenses/:expense_id` | Semua | Hapus biaya |
| `PATCH` | `/trips/:id/expenses/:expense_id/splits/:split_id/toggle` | Semua | Tandai patungan lunas |
| `POST` | `/trips/:id/documents` | Semua | Unggah dokumen |
| `GET` | `/trips/:id/documents/:doc_id/download` | Semua | Unduh dokumen |
| `DELETE` | `/trips/:id/documents/:doc_id` | Semua | Hapus dokumen |

### Kenangan

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/memories` | Semua | Daftar kenangan |
| `POST` | `/memories` | Dewasa | Buat kenangan |
| `GET` | `/memories/:id` | Semua | Detail kenangan |
| `PUT` | `/memories/:id` | Dewasa | Ubah kenangan |
| `DELETE` | `/memories/:id` | Dewasa | Hapus kenangan |
| `POST` | `/memories/:id/photos` | Dewasa | Unggah foto |
| `DELETE` | `/memories/:id/photos/:photo_id` | Dewasa | Hapus foto |
| `GET` | `/memories/:id/photos/:photo_id/serve` | Semua | Lihat foto |

### Dokumen

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/documents` | Dewasa | Daftar dokumen |
| `POST` | `/documents` | Dewasa | Unggah dokumen |
| `GET` | `/documents/capabilities` | Dewasa | Kemampuan server |
| `GET` | `/documents/:id/download` | Dewasa | Unduh / pratinjau |
| `PUT` | `/documents/:id` | Dewasa | Ubah metadata |
| `DELETE` | `/documents/:id` | Dewasa | Hapus dokumen |

### Push Notification

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/push/subscription` | Semua | Status langganan |
| `GET` | `/push/vapid-key` | Publik | VAPID public key |
| `POST` | `/push/subscribe` | Dewasa, anak | Berlangganan |
| `DELETE` | `/push/subscribe` | Semua | Berhenti berlangganan |

### Realtime

| Method | Path | Akses | Fungsi |
| --- | --- | --- | --- |
| `POST` | `/ws/ticket` | Semua | Buat tiket WebSocket |

## WebSocket

1. Panggil `POST /ws/ticket` untuk mendapatkan tiket sekali pakai yang berlaku 30 detik. Pengguna harus sudah punya keluarga.
2. Buka `ws://localhost:8080/ws?ticket=<tiket>`. Di production, gunakan `wss://habit.senlabs.web.id/ws`.

Setelah data berubah, server mengirim nama resource yang perlu diambil ulang:

```json
{ "type": "sync", "family_id": "…", "payload": { "resource": "tasks" } }
```

Nilai `resource`: `family`, `events`, `tasks`, `expenses`, `incomes`, `budgets`, `shopping-items`, `financial-goals`, `bills`, `ibadah`, `meal-plans`, `kids`, `trips`, `memories`, dan `documents`.
