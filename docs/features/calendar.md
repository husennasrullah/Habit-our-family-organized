# Kalender

Menampilkan acara manual sekaligus tanggal penting dari menu lain.

## Sumber data

| Menu | Yang ditampilkan | Tampilan awal |
| --- | --- | --- |
| Kalender | Acara manual | Agenda |
| Tugas | Tenggat dan statusnya | Agenda |
| Jadwal Makan | Masakan per waktu makan | Agenda |
| Liburan | Rentang perjalanan dan itinerary | Agenda |
| Tagihan | Jatuh tempo | Agenda |
| Anak | Ulang tahun dan vaksin | Agenda |
| Tabungan | Tenggat target | Agenda |
| Anggota keluarga | Ulang tahun | Agenda |
| Keuangan | Pengeluaran dan batas bulanan | Catatan opsional |
| Biaya liburan | Tanggal transaksi | Catatan opsional |
| Kenangan | Tanggal momen | Catatan opsional |
| Anak | Pertumbuhan, kesehatan, dan milestone tercapai | Catatan opsional |

Dokumen dan pemasukan tidak tampil di Kalender. Data keuangan (termasuk biaya liburan dan target tabungan), tagihan, dan anak hanya dikirim ke admin dan member.

## Cara kerja

- `GET /events?include_sources=true` menggabungkan data saat dibaca, dengan rentang maksimal 366 hari. Tidak ada salinan acara yang disimpan.
- Entri dari menu lain bersifat read-only dan punya tautan ke menu asalnya.
- Data diperbarui lewat WebSocket, dan setiap 60 detik saat kalender terbuka.

## Tanggal dan waktu

- Kalender selalu mengikuti WIB, apa pun zona waktu perangkatnya.
- Waktu acara disimpan sebagai UTC. Acara sepanjang hari berlangsung dari 00.00 sampai 23.59 WIB.
- Ulang tahun 29 Februari hanya tampil di tahun kabisat.

## Batasan

Field pengulangan dan pengingat acara manual sudah ada di database, tetapi belum dijalankan.

## Kode terkait

`frontend/app/(dashboard)/calendar/`, `frontend/lib/calendarSources.ts`, dan `backend/internal/services/calendar_feed.go`.
