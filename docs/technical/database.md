# Database

Habit memakai PostgreSQL lewat GORM: versi 15 di development dan CI, versi 16 di production. Zona waktu koneksi adalah `Asia/Jakarta`.

## Relasi utama

```mermaid
erDiagram
  families ||--o{ family_members : memiliki
  family_members ||--o{ auth_sessions : login
  auth_sessions ||--o{ push_subscriptions : menerima
  families ||--o{ events : ""
  families ||--o{ tasks : ""
  families ||--o{ meal_plans : ""
  families ||--o{ documents : ""
  families ||--|| ibadah_settings : ""
  family_members ||--o{ ibadah_logs : mengisi
  families ||--o{ expenses : ""
  families ||--o{ incomes : ""
  families ||--o{ budgets : ""
  families ||--o{ bills : ""
  bills ||--o{ bill_payments : dibayar
  bill_payments |o--|| expenses : mencatat
  expenses |o--o{ shopping_items : checkout
  financial_goals ||--o{ financial_goal_entries : riwayat
  families ||--o{ kid_profiles : ""
  kid_profiles ||--o{ growth_records : ""
  kid_profiles ||--o{ vaccine_records : ""
  kid_profiles ||--o{ milestones : ""
  kid_profiles ||--o{ health_records : ""
  families ||--o{ memories : ""
  memories ||--o{ memory_photos : ""
  families ||--o{ trips : ""
  trips ||--o{ trip_itineraries : ""
  trip_itineraries ||--o{ trip_itinerary_budgets : ""
  trips ||--o{ trip_packing_items : ""
  trips ||--o{ trip_expenses : ""
  trip_expenses ||--o{ trip_expense_splits : ""
  trips ||--o{ trip_documents : ""
  trips }o--o{ family_members : trip_members
```

Diagram ini menunjukkan relasi logis. Foreign key di database hanya ada pada anggota–keluarga, foto–kenangan, dan tabel liburan. Relasi lainnya dijaga oleh service dan repository.

## Tabel

| Kelompok | Tabel |
| --- | --- |
| Akun dan keluarga | `families`, `family_members`, `auth_sessions`, `push_subscriptions` |
| Harian | `events`, `tasks`, `meal_plans`, `ibadah_settings`, `ibadah_logs` |
| Keuangan | `expenses`, `incomes`, `budgets`, `shopping_items`, `financial_goals`, `financial_goal_entries`, `bills`, `bill_payments` |
| Anak | `kid_profiles`, `growth_records`, `vaccine_records`, `milestones`, `health_records` |
| Arsip | `memories`, `memory_photos`, `documents` |
| Liburan | `trips`, `trip_members`, `trip_itineraries`, `trip_itinerary_budgets`, `trip_packing_items`, `trip_expenses`, `trip_expense_splits`, `trip_documents` |

Definisi kolom ada di `backend/internal/models/`.

## Konvensi

- ID memakai UUID.
- Sebagian besar tabel punya `created_at`, `updated_at`, dan `deleted_at` (soft delete). Query mentah harus menambahkan `deleted_at IS NULL` sendiri.
- Tanggal bisnis memakai kolom `DATE`. Waktu acara disimpan sebagai UTC.
- Nominal memakai tipe numerik dengan dua desimal.
- File hanya disimpan sebagai object key, bukan URL publik.

Data turunan yang tidak punya `family_id`, seperti catatan anak dan foto kenangan, harus difilter lewat tabel induknya.

## Migrasi

Skema dibentuk oleh `database.AutoMigrate()` setiap kali backend berjalan. File di `backend/migrations/` mencatat perubahan yang sama dalam SQL. Backend tidak menjalankannya, tetapi beberapa tes integrasi memakainya.

Untuk mengubah skema:

1. Ubah model di `backend/internal/models/`. Daftarkan model baru di `AutoMigrate`.
2. Tambahkan file SQL dengan nomor berikutnya (terakhir: `019`). Buat agar aman dijalankan berulang.
3. Jangan mengubah file lama, menghapus kolom, atau mengganti nama kolom tanpa rencana migrasi data.
4. Jalankan tes integrasi. Lihat [Pengujian](testing.md).
