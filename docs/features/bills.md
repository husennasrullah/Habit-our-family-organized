# Tagihan

Mencatat tagihan rutin seperti listrik, internet, dan sekolah. Hanya untuk admin dan member.

## Aturan

- Siklus yang tersedia adalah bulanan dan tahunan. Tanggal jatuh tempo asli disimpan di `due_day`, sehingga tagihan tanggal 31 tetap kembali ke tanggal 31 setelah melewati bulan yang lebih pendek.
- Pengingat bisa diatur 0–14 hari sebelum jatuh tempo, dengan nilai awal 3 hari.
- **Bayar** mencatat riwayat, membuat pengeluaran, dan memajukan jatuh tempo ke periode berikutnya dalam satu transaksi.
- Permintaan bayar wajib menyertakan `due_date` periode yang sedang ditagih. Jika periode itu sudah dibayar atau berubah, API membalas 409. Ini mencegah pembayaran ganda.
- Tanggal bayar tidak boleh di masa depan.
- **Batalkan pembayaran** hanya berlaku untuk pembayaran terakhir. Pengeluarannya ikut dihapus dan jatuh tempo kembali seperti semula.
- Tagihan yang dinonaktifkan tidak mengirim pengingat.

## Pengingat

Push notification dikirim ke admin dan member setiap hari pukul 07.00 WIB. Jadwalnya bisa diubah lewat `BILL_NOTIFICATION_TIME`.

## Kode terkait

`frontend/app/(dashboard)/bills/`, `backend/internal/services/bill_service.go`, `backend/internal/scheduler/bill_notifier.go`, dan migrasi `016`.
