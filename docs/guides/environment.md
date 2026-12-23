# Environment Variable

| File | Dipakai untuk | Contoh |
| --- | --- | --- |
| `backend/.env` | Backend lokal | `backend/.env.example` |
| `frontend/.env.local` | Frontend lokal | `frontend/.env.example` |
| `.env` di root server | `docker-compose.prod.yml` | `.env.example` |

Ketiganya diabaikan Git. Hanya `.env.example` yang boleh di-commit, dan isinya harus nilai contoh.

## Backend

### Aplikasi, database, dan Redis

| Variabel | Nilai awal | Keterangan |
| --- | --- | --- |
| `APP_ENV` | `development` | `production` mengaktifkan atribut Secure pada cookie |
| `APP_PORT` | `8080` | Port HTTP |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | `localhost`, `5432`, `keluarga` | Koneksi PostgreSQL |
| `DB_USER`, `DB_PASSWORD` | Nilai development | **Wajib diganti di production** |
| `DB_SSL_MODE` | `disable` | Mode SSL PostgreSQL |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB` | `localhost`, `6379`, `0` | Koneksi Redis |
| `REDIS_PASSWORD` | Kosong | Harus sama dengan password server Redis |

### Autentikasi

| Variabel | Nilai awal | Keterangan |
| --- | --- | --- |
| `JWT_SECRET` | Nilai contoh publik | **Wajib diisi di production**, minimal 32 karakter acak |
| `JWT_ACCESS_EXPIRY` | `15m` | Format durasi Go |
| `JWT_REFRESH_EXPIRY` | 7 hari | Pakai jam, misalnya `168h`. Go tidak mengenal satuan `d`; nilai yang tidak valid kembali ke 7 hari |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Kosong | Login Google |
| `GOOGLE_REDIRECT_URL` | URL lokal | Harus sama persis dengan yang didaftarkan di Google |
| `FRONTEND_BASE_URL` | `http://localhost:3000` | Tujuan setelah login Google |

Jika `JWT_SECRET` kosong, backend tetap berjalan memakai nilai bawaan yang terlihat di source code. Siapa pun bisa memalsukan token dengan nilai itu, jadi pastikan variabel ini terisi sebelum rilis.

### Push notification

| Variabel | Nilai awal | Keterangan |
| --- | --- | --- |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Kosong | Tanpa keduanya, semua pengingat nonaktif |
| `VAPID_SUBJECT` | `mailto:admin@keluarga.dev` | Kontak pengirim |
| `NOTIFICATION_TIME` | `0 4 * * *` | Cron menu makan, WIB |
| `BILL_NOTIFICATION_TIME` | `0 7 * * *` | Cron tagihan, WIB |

### Object storage

`STORAGE_*` dan `DOCUMENT_ENCRYPTION_KEY` dijelaskan di [Object storage](../technical/storage.md).

## Frontend

| Variabel | Wajib | Keterangan |
| --- | :---: | --- |
| `NEXT_PUBLIC_API_URL` | ✓ | URL API lengkap dengan `/api/v1` |
| `NEXT_PUBLIC_WS_URL` | – | Bila kosong, dibentuk dari URL API |
| `NEXT_PUBLIC_QUERY_DEVTOOLS` | – | Menampilkan TanStack Query Devtools |
| `NEXT_BUILD_DIR` | – | Folder build terpisah untuk QA, misalnya `.next-qa` |

Nilai `NEXT_PUBLIC_*` ikut tertanam di JavaScript browser saat build. Jangan mengisinya dengan secret. Kunci publik VAPID diambil dari API, jadi tidak perlu diisi di frontend.

## Production

`docker-compose.prod.yml` membentuk beberapa variabel backend dari `.env` di root:

| Variabel | Keterangan |
| --- | --- |
| `FRONTEND_URL`, `BACKEND_URL` | Membentuk URL redirect Google dan URL frontend |
| `IMAGE_OWNER` | Pemilik image di GHCR, huruf kecil. **Wajib** jika bukan `senlabs` |
| `IMAGE_TAG` | Tag image. Workflow deploy mengisinya dengan `main` |
| `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD` | Akun MinIO, juga dipakai backend bila `STORAGE_ACCESS_KEY` kosong |

`DB_HOST` dan `REDIS_HOST` sudah diatur ke nama service, jadi tidak perlu diisi.
