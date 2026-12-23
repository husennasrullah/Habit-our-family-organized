# Pengujian

## Backend

```bash
cd backend
go vet ./...
go test ./...
```

Tanpa database tes, tes integrasi dilewati. Untuk menjalankan semuanya, arahkan ke PostgreSQL khusus tes:

```bash
docker run -d --rm --name habit-test-db \
  -e POSTGRES_PASSWORD=test -e POSTGRES_DB=habit_test \
  -p 127.0.0.1:55432:5432 postgres:15-alpine

cd backend
HABIT_TEST_DATABASE_URL="host=127.0.0.1 port=55432 user=postgres password=test dbname=habit_test sslmode=disable" \
  go test ./...

docker stop habit-test-db
```

Tes membuat schema sementara dan menghapusnya setelah selesai. Jangan arahkan ke database yang berisi data asli.

## Frontend

```bash
cd frontend
npm run lint
npx tsc --noEmit
TZ=UTC npm test
TZ=Asia/Jakarta npm test
npm run build
```

Tes dijalankan di dua zona waktu karena tanggal bisnis harus tetap mengikuti WIB.

## Landing page

```bash
cd landing
npm run typecheck
npm run build
```

## API

Cara tercepat adalah memakai [Postman collection](../api/README.md#postman). Koleksi yang sama bisa dijalankan dari terminal:

```bash
npx newman run docs/api/habit.postman_collection.json \
  -e docs/api/habit.postman_environment.json \
  --env-var user_password=<password-uji> \
  --ignore-redirects
```

Jalankan hanya ke backend lokal karena koleksi ini membuat dan menghapus data. Request unggah file perlu dipilihkan file lebih dulu di Postman.

## QA browser

Script `frontend/scripts/*-qa.cjs` memeriksa alur dan tampilan memakai Chrome dan data tiruan. Script ini membutuhkan `puppeteer-core` dan `axe-core`, yang sengaja tidak masuk dependency proyek.

```bash
# Sekali saja
mkdir -p /tmp/habit-qa && npm install --prefix /tmp/habit-qa puppeteer-core axe-core@4.10.3

# Build terpisah agar tidak mengganggu npm run dev
cd frontend
NEXT_BUILD_DIR=.next-qa npm run build
NEXT_BUILD_DIR=.next-qa npm start -- -p 3100
```

Di terminal lain, dari root repo:

```bash
HABIT_QA_MODULES=/tmp/habit-qa/node_modules \
HABIT_QA_URL=http://localhost:3100 \
  node frontend/scripts/finance-qa.cjs
```

| Variabel | Fungsi |
| --- | --- |
| `HABIT_QA_URL` | Alamat aplikasi |
| `HABIT_QA_MODULES` | Lokasi `node_modules` berisi Puppeteer |
| `HABIT_AXE_PATH` | Lokasi `axe.min.js`, untuk beberapa script |
| `CHROME_PATH` | Lokasi Chrome, untuk beberapa script |

Sebagian script memakai lokasi Chrome tetap di `/usr/bin/google-chrome`. Hasil dan screenshot disimpan di `docs/qa/`, yang diabaikan Git.

## Yang masih perlu perangkat fisik

Kompas kiblat, push notification, pemasangan PWA, dan perilaku form di iOS tidak bisa dipastikan lewat tes otomatis.

## CI

| Workflow | Dijalankan saat | Isi |
| --- | --- | --- |
| `ci.yml` | Push ke `main`/`develop`, PR ke `main` | Vet, tes, dan build backend; lint, tes, typecheck, dan build frontend |
| `cd.yml` | Push ke `main`, tag versi | Build image dan deploy |
| `landing.yml` | Perubahan di `landing/` | Typecheck dan build landing |
