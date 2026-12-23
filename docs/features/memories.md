# Kenangan

Menyimpan cerita dan foto keluarga. Semua anggota bisa membaca; hanya admin dan member yang bisa menambah, mengubah, atau menghapus.

## Aturan foto

- Format JPG, PNG, atau WebP. Isi file diperiksa di server, bukan hanya ekstensinya.
- Maksimal 8 MB per foto, 40 MB per unggahan, dan 20 foto per kenangan.
- Foto dibuka lewat API yang membutuhkan login. Object key tidak pernah dikirim ke klien.

## Unggah dan hapus

- Seluruh foto diperiksa dulu sebelum diunggah. Jika satu gagal, seluruh unggahan dibatalkan.
- Jika kenangan tersimpan tetapi foto gagal, form tetap terbuka agar unggahan bisa diulang tanpa membuat kenangan baru.
- Penghapusan ditandai dulu di database, lalu file dihapus dari storage. Jika storage gagal, item tetap terlihat dan bisa dihapus ulang.
- Database dan storage bukan satu transaksi. Jika respons terputus setelah unggah, cek foto yang sudah tersimpan sebelum mengulang.

## Batasan

- Foto lama yang formatnya lain atau lebih dari 8 MB tidak bisa dibuka lewat aplikasi, tetapi file aslinya tidak dihapus.
- Timeline, tag anggota, dan “hari ini tahun lalu” belum tersedia.

## Kode terkait

`frontend/app/(dashboard)/memories/`, `backend/internal/services/memory_service.go`, serta migrasi `005` dan `015`.
