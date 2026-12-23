# Tugas

Membagi tugas rumah, memberi poin, dan mengecek tugas yang dikerjakan anak.

## Hak akses

| Tindakan | Admin | Member | Anak | Hanya lihat |
| --- | :---: | :---: | :---: | :---: |
| Melihat tugas dan papan poin | ✓ | ✓ | ✓ | ✓ |
| Menyelesaikan dan membuka kembali | ✓ | ✓ | ✓¹ | – |
| Membuat, mengubah, menghapus, menyetujui | ✓ | ✓ | – | – |
| Mengatur persetujuan | ✓ | – | – | – |

¹ Anak hanya bisa menandai tugas miliknya atau tugas yang belum dibagikan.

## Aturan

- Tugas bisa sekali atau berulang: setiap hari (`daily`), hari tertentu (`weekly:1,3,5`, 1 = Senin), atau tanggal tertentu (`monthly:15`).
- Tugas berulang berikutnya dibuat saat tugas sekarang diselesaikan.
- Jika persetujuan aktif (nilai awalnya aktif), tugas yang diselesaikan anak menunggu dicek. Poin baru dihitung setelah disetujui.
- Poin per tugas antara 0 dan 1000.
- Papan poin dihitung per minggu, mulai Senin pukul 00.00 WIB.
- Tugas yang selesai lebih dari 30 hari lalu tidak ditampilkan.

## Pengingat

Setiap hari pukul 06.30 WIB, tiap anggota menerima daftar tugasnya hari itu dan yang terlambat. Orang tua juga menerima tugas yang belum dibagikan dan tugas anak yang menunggu dicek.

## Kode terkait

`frontend/app/(dashboard)/tasks/`, `backend/internal/services/task_service.go`, `task_recurrence.go`, `backend/internal/scheduler/task_notifier.go`, serta migrasi `003`, `012`, dan `019`.
