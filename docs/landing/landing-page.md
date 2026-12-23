# Landing Page

Situs statis untuk memperkenalkan Habit. Source, dependency, dan build-nya terpisah dari aplikasi. Cara menjalankannya ada di [`landing/README.md`](../../landing/README.md).

## Isi halaman

1. Hero dan ringkasan manfaat
2. Tab fitur: Kalender, Tugas, Ibadah, Keuangan, Tagihan, Anak, dan Kenangan
3. Bagian PWA: enam layar HP yang bisa digeser, manfaat, dan cara memasang
4. Rutinitas keluarga, cara mulai, dan FAQ
5. Ajakan membuka <https://habit.senlabs.web.id>

Liburan hanya disebut di ringkasan karena pengguna membatalkan tab khusus untuk fitur ini.

## Screenshot

`landing/public/previews/` berisi screenshot aplikasi dengan data contoh, bukan data keluarga asli.

| Folder | Ukuran |
| --- | --- |
| `previews/*.webp` | 1100×804, area konten desktop |
| `previews/mobile/*.webp` | 585×1266, layar HP |

README utama repo juga memakai gambar ini. Setelah tampilan aplikasi berubah, perbarui keduanya bersamaan.

## Aturan konten

- Pertahankan tagline dan judul hero.
- Klaim hanya fitur yang sudah tersedia. Jangan membuat testimoni, statistik pengguna, atau harga.
- Sebutkan batasan: notifikasi iPhone membutuhkan iOS 16.4 dan PWA yang sudah terpasang, serta data tidak bisa dicatat offline.

Brief dan dasar klaim ada di [Copywriting](copywriting.md).

## Hosting

- Versi pratinjau privat pernah diterbitkan lewat plugin Sites. Identitasnya ada di `landing/.openai/hosting.json` dan tidak berisi kredensial.
- `landing.yml` memeriksa dan membangun halaman, tetapi belum men-deploy.
- Domain publik belum dipilih. Setelah ada domain, tambahkan DNS, HTTPS, canonical, sitemap, dan Open Graph.
