# Logo

Identitas aktif bernama **Hadir Bersama** (v3): huruf H yang merangkul dengan titik amber.

- **Nama:** Habit
- **Tagline:** Kebiasaan kecil. Keluarga lebih dekat.
- **Warna:** emerald `#007F5B`, amber `#F5B942`, mint `#93E2BF` untuk tema gelap

Sumber SVG, alternatif, dan aturan pemakaian ada di [Panduan merek v3](../brand/habit-v3/README.md).

## Pemakaian di aplikasi

| Aset | Pemakaian |
| --- | --- |
| `HabitMark.tsx`, `HabitWordmark.tsx` | Sidebar dan halaman login |
| `frontend/public/icons/habit-v3-*.png` | Favicon, Apple touch icon, ikon PWA, dan notifikasi |
| `habit-v3-maskable-*.png` | Ikon Android; bentuk utama berada di area aman 80% |
| `habit-v3-badge-96.png` | Badge notifikasi, putih transparan |
| `habit-lockup-v3*.svg` | Halaman offline |

## Membuat ulang ikon

```bash
node frontend/scripts/generate-brand-icons.cjs
```

Script membaca SVG di `docs/brand/habit-v3/`. Jika bentuk ikon berubah, pakai nama file versi baru agar tidak tertahan cache. Ikon yang sudah terpasang di HP mengikuti jadwal pembaruan browser atau sistem operasinya.
