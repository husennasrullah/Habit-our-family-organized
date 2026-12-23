# Design System

Sumber nilai yang berlaku adalah `frontend/app/globals.css` dan `frontend/tailwind.config.ts`. Dokumen ini merangkum cara memakainya.

## Karakter

Hangat, tenang, dan ringkas. Latar krem, kartu putih, emerald untuk tindakan utama, dan ilustrasi 2D bergaya pensil. Hindari menumpuk kartu dan hiasan yang tidak membantu isi.

![Acuan visual Beranda](references/dashboard-nov13.png)

Gambar di atas adalah acuan awal; tampilan aplikasi sekarang bisa berbeda.

## Warna

| Token | Terang | Pemakaian |
| --- | --- | --- |
| `primary` | `#007F5B` | Tombol utama, menu aktif, dan fokus |
| `background` | `#FAF8F2` | Latar halaman |
| `card` | `#FFFFFF` | Kartu dan dialog |
| `foreground` | Tinta gelap | Teks utama |
| `muted-foreground` | Abu kebiruan | Teks pendukung |
| `accent` | Amber | Penekanan kecil |
| `destructive` | Merah | Hapus dan error |

Pakai token seperti `bg-card` dan `text-muted-foreground`, bukan warna tetap, supaya tema gelap ikut menyesuaikan. Jangan menyampaikan status lewat warna saja; sertakan teks atau ikon.

## Tipografi

Font aplikasi adalah **Plus Jakarta Sans**, disimpan lokal.

| Elemen | Ukuran |
| --- | --- |
| Judul halaman | 22 px di HP, 26 px mulai 640 px |
| Isi, label, dan tombol | 13 px |
| Keterangan | 11 px |
| Input di layar sentuh | 16 px, agar iOS tidak melakukan zoom otomatis |

## Layout

- Sidebar desktop 208 px, atau 80 px saat diciutkan.
- Navigasi bawah di HP: **Beranda · Ibadah · [+] · Tugas · Keuangan**. Tombol **+** membuka Catat cepat.
- Kelompok menu: **Harian**, **Keuangan**, **Keluarga**, dan **Akun**. Urutannya diatur di `frontend/lib/navigation.ts`.
- Radius dasar 12 px.
- Dialog form maksimal 360 px. Panel riwayat dan cerita boleh lebih lebar.
- Setiap halaman harus nyaman mulai lebar 375 px, tanpa scroll horizontal.

## Komponen bersama

| Komponen | Pemakaian |
| --- | --- |
| `PageHeader` | Judul, deskripsi singkat, dan aksi halaman |
| `ModalFrame` | Dialog dengan focus trap dan tombol Escape |
| `ConfirmDialog` | Konfirmasi sebelum menghapus. Jangan memakai `window.confirm` |
| `ActionMenu` | Menu aksi pada kartu atau baris |
| `ContentState`, `QueryError` | Loading, kosong, dan gagal |
| `EmptyIllustration` | Ilustrasi untuk keadaan kosong |

Komponen dasar ada di `frontend/components/ui/`.

## Aksesibilitas

- Fokus keyboard selalu terlihat, dan dialog mengembalikan fokus saat ditutup.
- Area sentuh sekitar 44 px, walaupun ikonnya lebih kecil.
- Tombol ikon punya nama yang jelas, misalnya “Hapus tugas Cuci piring”.
- Ilustrasi dekoratif memakai `alt` kosong.
- Animasi menghormati `prefers-reduced-motion`.

## Bahasa

- Pakai bahasa Indonesia sehari-hari dan sebutkan tindakan pada tombol: **Simpan**, **Catat pengeluaran**, **Bayar tagihan**.
- Pesan error menjelaskan masalah dan cara memperbaikinya.
- Pakai istilah **Batas** untuk batas belanja dan **Target** untuk tabungan.

Lihat juga [Logo](logo.md) dan [Ilustrasi](illustrations.md).
