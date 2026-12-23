# Ilustrasi

File yang dipakai aplikasi ada di `frontend/public/illustrations/` dalam format WebP. PNG sumbernya disimpan di [`references/`](references/) agar tidak ikut dikirim ke pengguna.

| Aset | Pemakaian | Sumber |
| --- | --- | --- |
| `family-planning.webp` | Landing page (`landing/public/illustrations/`) | `family-planning.png` |
| `family-banner-v3.webp` | Halaman login dan banner Beranda | `family-banner-source.png` |
| `calendar.webp`, `album.webp`, `documents.webp`, `travel.webp` | Keadaan kosong | `empty-state-sheet.png` |
| `calendar-empty-v3.webp`, `task-empty-v3.webp` | Keadaan kosong di Beranda | `calendar-empty-source.png`, `task-empty-source.png` |

Semua ilustrasi bersifat dekoratif, jadi memakai `alt` kosong. Teks dan tombol tetap dibuat dengan HTML.

## Prompt acuan

Ilustrasi dibuat dengan generator gambar. Pakai prompt ini sebagai dasar supaya gaya aset baru tetap sama.

**Keluarga**

> Use case: illustration-story. Asset type: small decorative illustration for HABIT family dashboard. Two parents and a child sitting together planning their day around a small table with an open blank planner. Warm inclusive Indonesian family. Editorial hand-drawn 2D pencil and ink lines, organic dark green outlines, subtle pencil texture, simple expressive faces, flat muted sage #426653, peach #F4D9C9, lavender #E6E0F1 and warm white. Compact balanced landscape composition, isolated on transparent background. No text, letters, logos, watermark, UI or detailed scenery. Quiet, minimal and charming, not 3D. Save a project usable PNG.

**Keadaan kosong**

> A square 2x2 asset sheet on transparent background, four separate small hand drawn pencil and ink 2D vignettes with ample space between: top left blank desk calendar with leaf; top right open photo album with heart; bottom left document folder and papers; bottom right travel suitcase and hat. No letters or numbers. Muted sage green, peach and lavender, dark green organic fine outlines, subtle pencil grain. Minimal editorial illustration, each vignette centered in its quadrant with generous transparent margins, no background scene.
