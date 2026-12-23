# Keamanan

Repo ini publik. Anggap semua yang pernah di-push bisa dibaca siapa pun, termasuk file yang sudah dihapus dari commit terbaru.

## Yang tidak boleh di-commit

- File `.env` selain `.env.example`
- Kunci privat, sertifikat, dan keystore
- Client secret Google, access key storage, atau token GitHub
- Dump database dan file milik keluarga
- Environment Postman yang berisi token atau akun asli

`.gitignore` sudah menutup pola umum tersebut, tetapi tidak berpengaruh pada file yang telanjur dilacak Git.

## Cek sebelum push

```bash
# Hanya boleh menampilkan file .env.example
git ls-files | grep -E '(^|/)\.env'

# Lihat isi yang akan di-commit
git diff --cached
```

## Jika secret telanjur ter-push

1. **Ganti secret-nya lebih dulu.** Menghapus file atau riwayat tidak membuat nilai lama aman lagi.
2. Hentikan pelacakan file tanpa menghapus salinan lokal: `git rm --cached <file>`.
3. Bila perlu, bersihkan riwayat dengan `git filter-repo`. Langkah ini mengubah semua commit dan butuh force push, jadi koordinasikan dulu.

> **Catatan:** `backend/.env` pernah dilacak di repo ini dan masih ada di riwayat Git. Password database dan `JWT_SECRET` dari file itu tidak boleh dipakai di server mana pun.

Dampak mengganti secret:

| Secret | Dampak |
| --- | --- |
| `JWT_SECRET` | Semua pengguna harus login ulang |
| `DB_PASSWORD` | Ubah juga password user di PostgreSQL |
| Kunci VAPID | Pengguna harus mengaktifkan ulang notifikasi |
| `DOCUMENT_ENCRYPTION_KEY` | **Dokumen terenkripsi tidak bisa dibuka lagi.** Jangan diganti tanpa rencana migrasi |

## Checklist production

- [ ] `JWT_SECRET` diisi nilai acak: `openssl rand -base64 48`
- [ ] Password PostgreSQL, Redis, dan MinIO bukan nilai contoh
- [ ] Hanya port 80 dan 443 yang terbuka. Compose membuka 3001 dan 8081 di semua interface, jadi batasi lewat firewall
- [ ] HTTPS aktif dan `APP_ENV=production`
- [ ] Bucket storage privat
- [ ] Seed tidak dijalankan karena password akun demo diketahui publik
- [ ] Database, storage, dan `DOCUMENT_ENCRYPTION_KEY` dicadangkan

## Perlindungan yang sudah ada

- Password disimpan sebagai hash bcrypt, dan refresh token sebagai hash SHA-256.
- Sesi, peran, dan keluarga diperiksa ke database pada setiap request.
- Data difilter per keluarga, dan peran dibatasi di API.
- File diperiksa jenis dan ukurannya. Dokumen, foto kenangan, dan foto profil dibuka lewat API privat.
- WebSocket memakai tiket sekali pakai yang berlaku 30 detik.

## Keterbatasan

- Belum ada rate limit untuk login, registrasi, dan gabung keluarga.
- CORS mengizinkan semua origin tanpa kredensial cookie.
- Access token disimpan di `localStorage`, sehingga pencegahan XSS sangat penting.
- Callback Google mengirim token lewat query URL sebelum dihapus frontend.
- Belum ada reset password dan 2FA.
