# Liburan

Menyusun perjalanan keluarga: peserta, itinerary, barang bawaan, biaya, dan dokumen. Semua peran yang sudah login bisa memakai menu ini.

## Aturan

- Status perjalanan: `planning`, `ongoing`, `completed`, atau `cancelled`.
- Perjalanan tampil di Kalender dan hanya bisa diubah dari menu Liburan. Perjalanan yang dibatalkan tidak tampil sebagai agenda.
- Kegiatan yang jamnya bertabrakan diberi peringatan, tetapi tetap bisa disimpan.
- Setiap kegiatan bisa punya beberapa rincian perkiraan biaya.
- Tanggal pengeluaran boleh sebelum atau sesudah perjalanan, misalnya untuk tiket yang dibeli lebih awal.

## Patungan

- Pembagian biaya bisa `none`, `all` (rata ke semua peserta), atau `custom`. Sisa pembulatan dibagi dengan urutan tetap sehingga totalnya selalu sama.
- Mengubah nominal atau pembagian menghitung ulang status lunas. Mengubah judul atau catatan tidak mengubah status lunas.
- Bagian milik pembayar tidak perlu dilunasi.

## Dokumen

Tiket, hotel, asuransi, visa, dan dokumen lain, maksimal 10 MB per file. File dibuka lewat API privat dan membutuhkan [object storage](../technical/storage.md).

## Kode terkait

`frontend/app/(dashboard)/trips/`, `backend/internal/services/trip_service.go`, serta migrasi `008`, `009`, dan `010`.
