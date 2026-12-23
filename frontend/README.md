# Habit Frontend

Aplikasi utama Habit: PWA dengan Next.js 14 App Router, TypeScript, Tailwind CSS, TanStack Query, dan Zustand.

## Menjalankan

Backend harus berjalan lebih dulu. Lihat [panduan lengkap](../docs/guides/running.md).

```bash
cp .env.example .env.local
npm ci
npm run dev
```

Buka <http://localhost:3000>.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server development, tanpa service worker |
| `npm run build` | Build production dan service worker |
| `npm start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Pemeriksaan tipe |
| `npm test` | Tes logika |

`public/sw.js` dan `public/workbox-*.js` dibuat saat build, jadi tidak di-commit.

## Dokumentasi

- [Arsitektur](../docs/technical/architecture.md)
- [Environment variable](../docs/guides/environment.md)
- [Design system](../docs/design/design-system.md)
- [Pengujian dan QA browser](../docs/technical/testing.md)
