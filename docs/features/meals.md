# Jadwal Makan

Merencanakan sarapan, makan siang, dan makan malam per minggu. Bisa dipakai semua anggota yang sudah login.

## Aturan

- Satu waktu makan boleh berisi beberapa masakan.
- Nama maksimal 150 karakter, catatan 2.000 karakter, dan tautan resep 2.048 karakter. Tautan harus HTTP(S) tanpa kredensial.
- Tanggal dan waktu makan bisa dipindahkan saat mengedit.
- Tautan lama yang tidak aman tidak ditampilkan sebagai link.

## Notifikasi menu

- Menu hari ini dikirim setiap hari pukul 04.00 WIB. Jadwalnya bisa diubah lewat `NOTIFICATION_TIME`.
- Semua masakan pada waktu makan yang sama digabung dalam satu pesan.
- Langganan push terikat pada anggota dan sesi. Browser yang masih terdaftar untuk akun lain ditolak dengan status 409.
- Provider yang diterima: Google FCM, Mozilla, Apple, dan Windows.

Cara mengaktifkannya ada di [Menjalankan Habit](../guides/running.md#push-notification). Pengiriman ke perangkat fisik belum diuji menyeluruh.

## Kode terkait

`frontend/app/(dashboard)/meals/`, `frontend/lib/pushNotification.ts`, `backend/internal/scheduler/`, dan `backend/internal/pushvalidation/`.
