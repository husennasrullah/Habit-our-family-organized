# Pengaturan, Keluarga, dan Sesi

## Keluarga dan anggota

- Pengguna bisa mengubah profilnya sendiri. Admin bisa mengubah semua anggota di keluarganya.
- Peran: `admin`, `member`, `child`, dan `view_only`. Anggota baru selalu masuk sebagai `member`.
- Admin terakhir tidak bisa diturunkan atau dikeluarkan, dan admin tidak bisa mengeluarkan dirinya sendiri.
- Mengeluarkan anggota melepasnya dari keluarga serta mencabut semua sesi dan notifikasinya. Akun dan riwayat datanya tetap ada.
- Kode undangan hanya terlihat oleh admin dan berlaku tujuh hari. Membuat kode baru langsung mematikan kode lama.
- Foto profil JPG atau PNG, maksimal 2 MB dan 2048×2048 px, lalu dipotong menjadi 256×256 px.

## Sesi login

- Setiap login membuat sesi sendiri di tabel `auth_sessions`. Database hanya menyimpan hash refresh token.
- Access token berlaku 15 menit dan refresh token 7 hari. Keduanya punya jenis berbeda dan tidak bisa saling menggantikan.
- Setiap request memeriksa sesi, peran, dan keluarga terbaru di database. Logout dan perubahan peran langsung berlaku.
- Refresh token tidak dirotasi, sehingga beberapa tab bisa memperbarui token bersamaan.
- Mengganti password mencabut sesi di perangkat lain. Akun yang hanya memakai Google mengatur password lewat Google.
- Jika database gagal saat memeriksa sesi, API membalas 503 dan klien tidak logout otomatis.

## Login Google

State OAuth diperiksa lewat cookie HttpOnly yang berlaku 10 menit, dan email Google harus terverifikasi. Token dikirim ke frontend lewat query `/auth/callback`, lalu dihapus dari URL.

## Batasan

- Belum ada reset password lewat email, 2FA, daftar perangkat, atau undangan email.
- Koneksi WebSocket yang sudah terbuka tidak ditutup paksa saat sesi dicabut.

## Kode terkait

`frontend/app/(dashboard)/settings/`, `frontend/stores/authStore.ts`, `backend/internal/services/auth_service.go`, `family_service.go`, `family_avatar.go`, dan migrasi `014`.
