# Anak

Mencatat profil, pertumbuhan, vaksin, milestone, dan kesehatan anak. Hanya untuk admin dan member.

## Aturan

- **Profil:** nama, jenis kelamin, tanggal lahir, dan catatan. Tanggal lahir tidak bisa digeser melewati catatan yang sudah ada. Menghapus profil ikut menghapus catatannya (soft delete).
- **Pertumbuhan:** minimal satu ukuran diisi, positif, maksimal 999,99. Batas ini berasal dari kolom database, bukan penilaian kesehatan.
- **Vaksin:** tanggal jadwal adalah rencana dan boleh di masa depan. Tanggal diberikan boleh sebelum atau sesudah jadwal, tetapi tidak sebelum lahir atau setelah hari ini. Status terlambat dihitung saat dibaca.
- **Milestone:** kategori motorik, bahasa, sosial, atau kognitif. Pakai endpoint `achievement` untuk mengubah status; endpoint `toggle` hanya untuk kompatibilitas.
- **Kesehatan:** jenis sakit, kontrol, gigi, atau lainnya.

Jadwal vaksin dan milestone diisi manual. Aplikasi tidak memberi rekomendasi atau diagnosis medis.

## Grafik pertumbuhan

Grafik menampilkan satu ukuran dalam satu waktu. Tinggi dan berat dibandingkan dengan standar WHO untuk usia 0–60 bulan: −2 SD, median, dan +2 SD.

- Panjang badan (di bawah 24 bulan) dan tinggi badan (mulai 24 bulan) adalah seri terpisah.
- Referensi tidak ditampilkan jika jenis kelamin kosong atau usia di luar rentang.
- Lingkar kepala hanya menampilkan catatan pribadi.

Sumber: [berat menurut usia](https://www.who.int/tools/child-growth-standards/standards/weight-for-age) dan [panjang/tinggi menurut usia](https://www.who.int/tools/child-growth-standards/standards/length-height-for-age). URL dan checksum file aslinya ada di [`who-growth-sources.json`](../data/who-growth-sources.json). Untuk membuat ulang datanya:

```bash
python3 frontend/scripts/import-who-growth.py
```

## Kode terkait

`frontend/app/(dashboard)/kids/`, `frontend/lib/data/who-growth.json`, `backend/internal/services/kids_service.go`, dan migrasi `006`.
