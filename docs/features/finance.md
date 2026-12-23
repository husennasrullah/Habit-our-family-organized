# Keuangan

Menu Keuangan hanya tersedia untuk admin dan member. Semua nominal dalam IDR.

## Tampilan

Ada tiga tab: **Bulan ini**, **Tabungan**, dan **Belanja**.

- **Bulan ini** menampilkan pemasukan, pengeluaran, dan batas belanja per kategori untuk bulan yang dipilih.
- **Tabungan** menampilkan target, saldo, dan riwayat setoran.
- **Belanja** menampilkan daftar belanja aktif.

## Aturan

### Pemasukan, pengeluaran, dan batas

- Nominal harus positif dan maksimal dua desimal. Mata uang selain IDR ditolak.
- Batas belanja berlaku per kategori per bulan dan bisa dibuat sebelum ada transaksi. Menyimpan kategori yang sama akan memperbarui batas yang ada.
- Pengeluaran pada kategori tanpa batas tetap dihitung dan ditandai.
- Sisa batas bukan saldo rekening.
- Pengeluaran dari pembayaran tagihan tidak bisa diubah atau dihapus di sini (API membalas 409). Batalkan pembayarannya di [Tagihan](bills.md).

### Belanja

**Selesaikan belanja** mengubah item tercentang menjadi satu pengeluaran dalam satu transaksi database. Jika satu item gagal, semuanya batal. Item yang sudah dicatat keluar dari daftar aktif dan tidak bisa dikirim ulang. Menghapus pengeluarannya tidak mengembalikan item ke daftar.

### Tabungan

- Setiap setoran dan koreksi tercatat bersama saldo setelahnya, waktu, dan pencatatnya.
- Mengubah judul atau target tidak mengubah saldo. Koreksi saldo harus dikirim secara eksplisit lewat `current_amount`.
- Status tercapai selalu dihitung dari saldo dan target.
- Setoran bersamaan aman karena memakai row lock.

## Kode terkait

`frontend/app/(dashboard)/budget/`, `backend/internal/services/`, migrasi `004`, `007`, `011`, dan `018`.
