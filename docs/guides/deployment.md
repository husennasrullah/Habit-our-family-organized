# Deployment

Production berjalan di VPS dengan Docker Compose. GitHub Actions membangun image, menyimpannya di GHCR, lalu memperbarui server lewat SSH.

```mermaid
flowchart LR
  push[Push ke main] --> ci[CI: vet, lint, tes, build]
  push --> build[CD: build image]
  build --> ghcr[(GHCR)]
  ghcr --> deploy[Deploy lewat SSH]
  deploy --> vps[VPS]
```

> CI dan CD berjalan **terpisah**. Deploy tetap berjalan walaupun CI gagal, jadi jalankan pemeriksaan lokal sebelum push ke `main`.

Perubahan yang hanya menyentuh `landing/`, `docs/`, atau file `.md` tidak memicu CI/CD aplikasi. Tag `v*.*.*` membangun image versi, tetapi tidak men-deploy.

## 1. Siapkan server

Server membutuhkan Docker, Compose plugin, Git, dan Nginx.

```bash
git clone https://github.com/husennasrullah/Habit-our-family-organized.git /home/ubuntu/habit
cd /home/ubuntu/habit
cp .env.example .env
chmod 600 .env
```

Isi `.env`. Nilai yang wajib diganti:

- `FRONTEND_URL` dan `BACKEND_URL`
- `IMAGE_OWNER`, yaitu pemilik repo dalam huruf kecil
- `DB_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`, dan `MINIO_ROOT_PASSWORD`
- Kunci VAPID dan kredensial Google, jika dipakai

Daftar lengkapnya ada di [Environment variable](environment.md), dan checklist-nya di [Keamanan](security.md).

PostgreSQL, Redis, dan MinIO ikut berjalan di Compose. Service MinIO memakai image `minio-local:latest`, yang harus sudah tersedia di server. Jika memakai S3 atau R2, MinIO tidak perlu dijalankan.

## 2. Siapkan GitHub Actions

Di **Settings → Secrets and variables → Actions**, tambahkan:

| Secret | Isi |
| --- | --- |
| `SSH_HOST`, `SSH_USER` | Alamat dan user server |
| `SSH_PRIVATE_KEY` | Kunci privat khusus deploy |
| `DEPLOY_PATH` | Folder repo di server |
| `NEXT_PUBLIC_API_URL` | `https://habit.senlabs.web.id/api/v1` |
| `NEXT_PUBLIC_APP_URL` | `https://habit.senlabs.web.id` |
| `VAPID_PUBLIC_KEY` | Kunci publik VAPID |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional. Jika diisi, nilainya ditulis ke `.env` server setiap deploy |

Port SSH saat ini tetap `22`. Aktifkan juga **Settings → Actions → General → Read and write permissions** agar workflow bisa mengunggah image.

## 3. Siapkan login Google

1. Di Google Cloud Console, buat **OAuth client ID** jenis Web application.
2. Tambahkan redirect URI `https://habit.senlabs.web.id/api/v1/auth/google/callback`.
3. Simpan client ID dan secret di GitHub Secrets atau `.env` server.

Selama consent screen berstatus Testing, hanya akun di daftar Test users yang bisa login.

## 4. Atur Nginx

```nginx
server {
    listen 80;
    server_name habit.senlabs.web.id;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name habit.senlabs.web.id;

    ssl_certificate     /etc/letsencrypt/live/habit.senlabs.web.id/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/habit.senlabs.web.id/privkey.pem;

    # Unggahan API maksimal 50 MB
    client_max_body_size 50m;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    location /api/ {
        proxy_pass http://127.0.0.1:8081;
    }

    location /ws {
        proxy_pass http://127.0.0.1:8081;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 120s;
        access_log off; # URL berisi tiket sekali pakai
    }

    location / {
        proxy_pass http://127.0.0.1:3001;
    }
}
```

## 5. Rilis pertama

Setelah image tersedia di GHCR:

```bash
docker login ghcr.io
export IMAGE_TAG=main
docker compose -f docker-compose.prod.yml pull backend frontend
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
curl http://127.0.0.1:8081/health
```

Rilis berikutnya berjalan otomatis setelah push ke `main`: `git pull`, unduh image `main`, lalu buat ulang container backend dan frontend.

## Rollback

Setiap build punya tag `sha-<commit>`.

```bash
export IMAGE_TAG=sha-abc1234
docker compose -f docker-compose.prod.yml up -d --no-deps backend frontend
```

Migrasi hanya menambah kolom dan tabel, tetapi tetap cadangkan database sebelum rilis yang mengubah skema:

```bash
docker exec habit_postgres sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > habit-$(date +%F).sql.gz
```

## Masalah umum

| Gejala | Yang perlu dicek |
| --- | --- |
| Image gagal diunduh | `IMAGE_OWNER`, `IMAGE_TAG`, dan login GHCR |
| Backend terus restart | `docker compose -f docker-compose.prod.yml logs backend`, lalu cek koneksi database dan Redis |
| Login Google gagal | Redirect URI harus sama persis dengan `BACKEND_URL` + `/api/v1/auth/google/callback` |
| Data tidak realtime | Header `Upgrade` pada `location /ws` |
| Unggah membalas 413 | `client_max_body_size` di Nginx |
| Unggah membalas 503 | Konfigurasi [object storage](../technical/storage.md) |

`docker compose -f docker-compose.prod.yml down -v` **menghapus database dan semua file**. Jangan dipakai untuk restart.
