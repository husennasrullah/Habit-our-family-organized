# Konsep Freemium

Tanggal: 10 Desember 2026. Menggantikan status "ditunda" di [Ide monetisasi](monetization-ideas.md). Dokumen itu tetap berlaku sebagai latar belakang dan pembanding.

**Status: konsep, belum diimplementasikan.** Angka batas dan harga masih bisa diubah. Pengembangan dimulai setelah pengguna menyetujui dokumen ini, termasuk bagian "Keputusan yang masih terbuka".

## Keputusan pengguna

- **Tujuan: pemasukan.** Versi gratis tetap berguna untuk dipakai harian, tetapi dibuat cukup terbatas supaya keluarga yang aktif terdorong untuk upgrade.
- **Versi gratis: maksimal 3 anggota keluarga.**

## Paket

Ada dua paket. Langganan dihitung **per keluarga**: satu orang membayar, dan seluruh anggota keluarga ikut mendapat manfaatnya.

| | Gratis | Plus |
| --- | --- | --- |
| Harga | Rp0 | **Rp29.000/bulan** atau **Rp249.000/tahun** (sekitar 28% lebih hemat) |
| Anggota keluarga (akun login) | **3** | sampai 10 |

Nama "Plus" masih sementara. Nama ini ikut berubah kalau brand Habit diganti.

## Apa yang termasuk di tiap paket

Dua prinsip yang dipakai di tabel ini:

- **Ibadah tidak pernah dikunci.**
- **Akun anak tidak pernah melihat ajakan upgrade.**

| Modul | Gratis | Plus |
| --- | --- | --- |
| Kalender | Lengkap | Lengkap, ditambah langganan kalender eksternal (iCal) bila nanti dibuat |
| Tugas | Lengkap, maksimal 5 tugas berulang aktif | Tugas berulang tanpa batas, ditambah statistik dan reward lanjutan |
| Ibadah | **Lengkap** | Lengkap |
| Jadwal Makan | Pekan ini dan pekan depan | Riwayat dan template menu |
| Keuangan | Catat transaksi, 3 batas kategori, 1 target tabungan | Tanpa batas, laporan tahunan, ekspor Excel/PDF |
| Tagihan | 3 tagihan aktif | Tanpa batas, riwayat pembayaran lengkap |
| Anak | 1 profil anak, catatan dasar | Profil tanpa batas, grafik pertumbuhan, ekspor |
| Liburan | 1 rencana aktif | Tanpa batas |
| Kenangan | 50 foto | Tanpa batas, dalam batas penyimpanan |
| Dokumen | 100 MB | 10 GB total untuk Kenangan dan Dokumen |
| Notifikasi push | Ya | Ya |

Beberapa isi kolom Plus belum ada di aplikasi: laporan tahunan, ekspor, grafik pertumbuhan, template menu, statistik, iCal, dan riwayat pembayaran lengkap. Peluncuran awal Plus cukup berisi **pelepasan batas**. Fitur-fitur tadi ditambahkan bertahap.

## Siapa yang dihitung sebagai anggota

- **Dihitung:** semua akun login, yaitu admin, member, dan child.
- **Tidak dihitung:** profil di menu Anak (tanpa akun login). Profil ini punya batas sendiri, yaitu 1 profil di paket Gratis.
- **Contoh:** dua orang tua dan satu anak yang punya akun berarti 3 anggota, dan masih gratis. Kalau anak kedua ingin punya akun sendiri, keluarga itu perlu Plus. Inilah pemicu upgrade utama.

## Trial dan turun paket

- **Keluarga baru mendapat Plus gratis 14 hari**, tanpa perlu kartu atau pembayaran di depan.
- **Keluarga yang sudah ada saat fitur ini diluncurkan** mendapat Plus gratis 3 bulan.
- **Saat langganan berakhir, tidak ada data yang dihapus.** Data lama tetap bisa dibaca, diubah, dan dihapus. Yang diblokir hanya **penambahan data baru** di atas batas paket Gratis.
- **Anggota di atas batas 3 orang:** lihat keputusan terbuka nomor 1.
- **Ekspor dan unduh data sendiri tetap tersedia** di semua paket.

## Pembayaran

- Pembayaran memakai **QRIS dan e-wallet** lewat payment gateway lokal (Midtrans atau Xendit).
- Karena aplikasinya PWA di browser, tidak ada potongan 15–30% dari toko aplikasi.
- **Bulanan:** awalnya pembayaran manual tiap bulan, lewat tautan bayar dengan pengingat H-3. Auto-debit bisa ditambahkan belakangan.
- **Tahunan:** dibayar sekali di depan. Paket ini yang paling didorong.
- **Hanya admin keluarga** yang melihat halaman langganan dan ajakan upgrade.
- **Catatan TWA Android** ([rencana](android-twa.md)): kalau aplikasi kelak dipasang lewat Play Store, kebijakan billing Google perlu dicek ulang sebelum menjual langganan di versi Android.

## Ajakan upgrade (paywall)

Ajakan muncul **hanya saat pengguna mencoba melampaui batas**. Contohnya:

- menekan "Undang anggota" saat anggota sudah 3 orang;
- menambah tagihan keempat;
- penyimpanan sudah terpakai 80% atau lebih.

Bentuknya kartu yang jelas dengan tombol "Lihat Plus". Ketentuannya:

- **Tidak ada pop-up** yang muncul sendiri.
- **Tidak ada iklan.**
- Di Pengaturan ada bagian "Langganan" berisi paket aktif, pemakaian setiap batas, tanggal berakhir, dan riwayat pembayaran.

## Rancangan teknis

Aturan di `AGENTS.md` tetap berlaku:

- perubahan skema hanya lewat migrasi baru;
- `family_id` selalu diambil dari JWT;
- tidak menambah library atau SDK tanpa persetujuan pengguna.

**Database:**
- Tabel `family_subscriptions` dengan kolom `family_id`, `plan` (`free`/`plus`), `status` (`trialing`/`active`/`expired`), `period_end`, `provider`, dan `provider_ref`.
- Tabel `payments` untuk riwayat pembayaran dan idempotensi webhook.

**Konfigurasi batas:**
- Semua batas disimpan di satu tempat di backend, misalnya `internal/plans/limits.go`. Mengubah angka batas tidak perlu menyentuh logika.

**Pemeriksaan batas:**
- Dicek **di backend**, di service yang membuat data baru.
- Jika melampaui batas, backend mengembalikan `402` dengan kode yang jelas, misalnya `PLAN_LIMIT_MEMBERS`.
- Frontend hanya menampilkan kartu ajakan berdasarkan kode tersebut.

**Penyimpanan:**
- Ukuran file dijumlahkan per keluarga saat upload dan dicek sebelum file diterima.

**Endpoint:**
- `GET /subscription`: paket, pemakaian, dan batas.
- `POST /subscription/checkout`: membuat tautan bayar.
- `POST /webhooks/payment`: diverifikasi dengan signature dan bersifat idempoten.

**Status kedaluwarsa:**
- Dihitung dari `period_end` saat request masuk, sehingga tidak bergantung pada cron.
- Pengingat perpanjangan memakai scheduler yang sudah ada.

**Library:**
- SDK payment gateway butuh persetujuan.
- Alternatifnya, panggil REST API mereka langsung dengan `net/http` tanpa library baru.

## Urutan pengerjaan yang diusulkan

1. Pengguna menyetujui dokumen ini, termasuk angka batas dan keputusan terbuka.
2. Backend: migrasi, konfigurasi batas, pemeriksaan batas (dimulai dari anggota, lalu storage dan modul lain), endpoint langganan, dan tes.
3. Frontend: bagian Langganan di Pengaturan, kartu ajakan saat kena batas, dan label "Plus".
4. Pembayaran: integrasi gateway di mode sandbox, lalu webhook dan pengujian.
5. Landing: bagian Harga dan FAQ langganan.
6. Peluncuran: Plus gratis 3 bulan untuk keluarga lama, lalu pantau berapa yang upgrade.

## Keputusan yang masih terbuka

1. **Anggota di atas batas setelah trial atau langganan berakhir.**
   - Usulan: semua anggota tetap aktif selama 7 hari masa tenggang.
   - Setelah itu, admin memilih 3 akun yang tetap aktif. Akun lainnya menjadi **hanya-baca** sampai keluarga upgrade.
2. **Angka batas per modul** di tabel di atas: setuju, atau ada yang perlu dilonggarkan atau diperketat?
3. **Harga:** Rp29.000/Rp249.000 (sesuai catatan 16 November), atau lebih murah untuk awal, misalnya Rp19.000/Rp179.000?
4. **Payment gateway:** Midtrans atau Xendit.
