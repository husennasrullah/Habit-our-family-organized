# Habit — Rencana Implementasi Penyimpanan Cloud Pribadi

**Status:** Usulan, memerlukan validasi teknis  
**Produk:** Habit — Our Family, Organized | Senalar  
**Target:** PWA dan backend Go yang sudah ada, dengan kompatibilitas Android/iOS di masa depan.

**Kondisi saat ini:** Next.js 14, Go/Fiber, PostgreSQL, dan object storage kompatibel S3 dengan enkripsi dokumen opsional di server. Lihat [Object storage](../technical/storage.md) dan [Arsitektur](../technical/architecture.md).

## 1. Tujuan dan ruang lingkup

Gunakan model Bring Your Own Storage (BYOS). Setelah transisi, Google Drive pribadi anggota menjadi satu-satunya penyimpanan cloud untuk file keluarga. Pengguna menyediakan akun dan kuota Drive sendiri. Object storage Habit hanya melayani file lama selama migrasi dan masa retensi yang disetujui. MVP dimulai dari Dokumen dan foto Kenangan. Audit modul lain yang masih menggunakan object storage, termasuk lampiran Liburan dan avatar, sebelum memensiunkannya.

Pertahankan kolaborasi keluarga dan fitur yang sudah berjalan. Isi file wajib dienkripsi di perangkat sebelum diunggah; administrator Habit tidak boleh memiliki kunci dekripsi plaintext. Ini adalah sasaran desain, bukan jaminan terhadap perangkat atau deployment frontend yang disusupi.

- Hubungkan akun Google tiap anggota secara terpisah dari autentikasi Habit.
- Buat atau pilih folder keluarga khusus di My Drive, bukan Google Workspace Shared Drive.
- Dukung upload, daftar file, preview, download dan penghapusan sesuai peran anggota.
- Dukung akses anggota, pemulihan kunci, reconnect, migrasi dan cache terenkripsi.
- Pertahankan PWA. Native rewrite, pembayaran, P2P dan backup galeri otomatis di luar MVP.

## 2. Arsitektur

```mermaid
flowchart TD
 A[Habit PWA] -->|Persetujuan OAuth| G[Google Identity Services]
 A -->|Upload dan download terenkripsi| D[Google Drive pribadi]
 A -->|Autentikasi Habit, metadata, wrapped keys| B[Go API yang sudah ada]
 B --> DB[(Database)]
 A --> C[(Cache terenkripsi IndexedDB / OPFS)]
```

Utamakan transfer langsung browser ke Drive menggunakan access token Google berumur pendek yang disimpan di memori. Backend menyimpan keanggotaan, referensi provider, metadata terenkripsi, wrapped keys dan status operasi. Jangan menyimpan file atau kunci plaintext. Pada desain awal, jangan menyimpan refresh token Google secara persisten. Wajib HTTPS; jangan menaruh API secret dalam bundle frontend.

### Model kepemilikan

- Satu anggota ditunjuk sebagai pemilik folder bersama. Setiap anggota mengunggah dengan otorisasi akun Google miliknya sendiri.
- Pemilik folder memberikan izin Drive ke akun Google anggota.
- Izin Drive, keanggotaan Habit dan akses kriptografis merupakan tiga lapisan yang berbeda.
- Untuk unggahan baru, akun Google yang mengunggah menjadi pemilik file dan memakai kuota akun itu. Contoh, jika Ibu mengunggah foto ke folder milik Ayah, foto tersebut memakai kuota Drive Ibu dan bisa dibuka anggota yang memiliki izin Drive dan kunci dekripsi.

## 3. Phase 0 — Audit repository dan proof of concept (wajib)

Periksa framework frontend, autentikasi, peran keluarga, model dokumen/foto, endpoint upload, provider storage, migrasi database, service worker dan deployment. Catat temuan dalam Architecture Decision Record (ADR). Gunakan konvensi yang sudah ada.

Gunakan dua akun Google konsumen yang berbeda dan file dummy. Siapkan Google Cloud project, Drive API, OAuth web client, authorized origins dan consent screen. Mulai dengan Google Identity Services dan scope `https://www.googleapis.com/auth/drive.file`. Uji Google Picker bila diperlukan.

| Pengujian | Bukti yang diperlukan |
|---|---|
| Pemilik membuat/memilih folder | Folder ID dan akses API |
| Pemilik membagikan folder | Izin tepat, tanpa link publik |
| Anggota mengotorisasi aplikasi | Dapat memilih/mengakses folder |
| Pemilik mengunggah file dummy terenkripsi | Anggota dapat menemukan dan mengunduh |
| Anggota mengunggah file | Kedua akun dapat mengakses; catat pemilik dan kuota aktual |
| File baru setelah persetujuan awal | Periksa kebutuhan grant Picker tambahan |
| Anggota keluar | Periksa pencabutan izin dan akses file yang tersisa |
| OAuth dicabut dan dihubungkan kembali | Pemulihan dapat diprediksi |
| PWA Android/iOS/desktop | Consent, upload, download dan popup |
| Upload besar dan koneksi terputus | Resumable upload dan batas memori |

Jangan mengasumsikan `drive.file` memberi akses ke semua file dalam folder bersama. Jika gagal, uji grant Picker eksplisit atau alur consent lain yang mempertahankan unggahan dengan akun masing-masing. Scope lebih luas membutuhkan persetujuan founder, pemeriksaan kewajiban verifikasi/security assessment Google dan pembaruan kebijakan privasi. Jangan melewati consent. Periksa kebijakan API, kuota, batas mode testing dan kedaluwarsa token sebelum rilis.

**Syarat kelulusan:** Jangan menetapkan arsitektur produksi sebelum akses lintas akun, kepemilikan dan kuota terbukti.

## 4. Struktur Google Drive

```text
My Drive/
  Habit/
    <opaque-family-id>/
      documents/<opaque-file-id>.enc
      photos/<opaque-file-id>.enc
      backups/<opaque-backup-id>.enc
```

Gunakan nama acak/opaque. Jangan memasukkan judul asli, nama pribadi atau tag sensitif ke deskripsi maupun appProperties Drive. Struktur ini hanya contoh. Drive masih dapat mengetahui ukuran, waktu, identitas akun dan pola akses. File terenkripsi tidak memiliki preview Drive biasa. Hindari izin `anyone`.

## 5. Enkripsi dan pengelolaan kunci

### Model ancaman

Lindungi isi file dari kebocoran storage/database dan akses administrator server biasa. Enkripsi at rest Google bukan E2EE. Deployment PWA berbahaya, XSS, perangkat yang disusupi atau anggota berwenang dapat mengekspos plaintext. Lindungi kredensial deployment, tinjau dependency, gunakan CSP ketat, Trusted Types jika didukung dan minimalkan script pihak ketiga. Jangan menjanjikan perlindungan absolut.

### Hierarki kunci

- Family vault key acak 256-bit dibuat di client.
- Data encryption key (DEK) acak 256-bit terpisah untuk setiap file/versi.
- AES-256-GCM untuk isi dan metadata sensitif, dengan nonce unik per kunci; gunakan kunci terpisah atau domain separation untuk tujuan berbeda.
- Bungkus DEK dengan family vault key menggunakan authenticated encryption atau konstruksi key-wrap yang telah diaudit.
- Setiap perangkat/anggota memiliki pasangan kunci asimetris yang dibuat di client. Gunakan implementasi HPKE/key agreement yang telah ditinjau dan interoperabel untuk membungkus vault key bagi penerima terverifikasi. Jangan menciptakan protokol kriptografi sendiri.
- Verifikasi public key anggota secara eksplisit, misalnya QR/fingerprint, untuk mencegah substitusi diam-diam oleh server. Enrollment dan rotasi harus disahkan anggota tepercaya atau mekanisme recovery.
- Simpan Web Crypto key non-extractable di IndexedDB jika didukung. Ini bukan pengganti Android Keystore dan tidak mencegah script berbahaya menggunakan kunci. Jangan menyimpan raw key atau token di localStorage.

### Format file

Definisikan binary envelope berversi yang dapat digunakan client masa depan. Dokumentasikan algoritma, versi kunci, nonce, ciphertext/tag, authenticated header, ukuran/jumlah chunk dan byte order. Ikat family ID, file ID, versi dan indeks chunk melalui authenticated data. Untuk file besar gunakan format chunked AEAD yang telah ditinjau dengan manifest terautentikasi, nonce unik serta deteksi pemotongan/pengurutan ulang. Jangan memakai `arrayBuffer()` untuk seluruh file tanpa batas. Jangan menggunakan ulang nonce saat retry dengan plaintext berbeda. Siapkan test vector lintas platform.

### Recovery dan pencabutan akses

Buat recovery secret berentropi tinggi di client untuk melindungi backup vault key terenkripsi. Jika mendukung passphrase, gunakan Argon2id yang diaudit dengan salt dan parameter terkalibrasi. Jangan kirim recovery secret ke backend. Verifikasi recovery sebelum upload sensitif. Kehilangan kunci tanpa backup berarti kehilangan data permanen. Reset password Habit tidak boleh membuka file. Cabut izin Drive dan key envelope anggota yang keluar; rotasi vault key untuk file berikutnya. Akses historis membutuhkan enkripsi ulang bila diperlukan, dan salinan yang sudah diperoleh tidak dapat ditarik kembali. Sediakan alur penghapusan perangkat dan perpindahan pemilik.

## 6. Model data (usulan)

| Entitas | Field |
|---|---|
| family_storage | id, family_id, provider, folder_owner_user_id, provider_folder_id, status, created_at, updated_at |
| storage_members | storage_id, user_id, provider_permission_id, status |
| family_key_versions | family_id, version, status, created_at |
| member_key_envelopes | family_id, key_version, recipient_device_id, wrapped_key, algorithm |
| files | id, family_id, storage_id, provider_file_id, uploader_id, encrypted_metadata, wrapped_dek, key_version, format_version, ciphertext_size, status, created_at, updated_at |
| file_operations | id, family_id, file_id, idempotency_key, operation, status, retry_count, expires_at |

Simpan judul, MIME asli, tag dan referensi thumbnail dalam metadata terenkripsi jika memungkinkan. Jangan mencatat metadata plaintext, token, recovery secret, raw key atau URL resumable upload dalam log. ID provider dan metadata operasional tetap membutuhkan kontrol akses. Tambahkan indeks dan unique constraint berdasarkan query aktual. Gunakan transaksi untuk perubahan metadata, bukan panggilan eksternal Drive.

## 7. Kontrak API backend (usulan)

| Method | Route | Fungsi |
|---|---|---|
| POST | /families/:id/storage | Registrasi konfigurasi storage terverifikasi |
| GET | /families/:id/storage | Status dan konfigurasi |
| POST | /families/:id/storage/members | Catat pengaturan akses anggota |
| POST | /families/:id/files/init | Reservasi ID file dan operasi idempoten |
| POST | /families/:id/files/:fileId/complete | Catat ID provider dan metadata terenkripsi |
| GET | /families/:id/files | Daftar metadata dengan cursor pagination |
| GET | /families/:id/files/:fileId | Metadata dan key envelope berizin |
| DELETE | /families/:id/files/:fileId | Mulai penghapusan terkoordinasi |
| POST | /families/:id/keys/envelopes | Enrollment/rotasi kunci berizin |

Sesuaikan dengan Go API yang sudah ada. Semua route wajib memeriksa autentikasi, keanggotaan, peran, lingkup keluarga dan kepemilikan resource. Cegah IDOR dan penggunaan ulang provider ID lintas keluarga. Laporan upload langsung merupakan klaim client jika tidak diverifikasi melalui akses provider yang sah; dokumentasikan batasan ini dan lakukan rekonsiliasi saat akses berikutnya. Gunakan idempotency key dan optimistic versioning. Jangan menjadi proxy plaintext.

## 8. Alur pengguna

### Hubungkan storage

Admin keluarga membuka Settings > Family Storage > Connect Google Drive. Jelaskan kuota per akun pengunggah, kepemilikan file, izin, enkripsi dan recovery. Minta consent, buat/pilih folder, validasi akses, inisialisasi vault dan konfirmasi backup recovery. Tampilkan akun Drive yang sedang dipakai, status dan kuota akun tersebut jika tersedia.

### Undang anggota

Undangan Habit tetap menjadi sumber keanggotaan. Anggota mengotorisasi akun Google, memperoleh izin folder, mendaftarkan public key perangkat terverifikasi, menerima wrapped vault key dari anggota tepercaya dan menguji file terenkripsi. Tampilkan status pending sampai akses Drive dan kunci siap.

### Upload

1. Validasi keanggotaan, status storage, ukuran dan jenis file.
2. Reservasi file ID dan operation ID di backend.
3. Enkripsi file, metadata dan thumbnail bila diperlukan di perangkat.
4. Upload ciphertext langsung melalui resumable upload Drive dengan token akun pengunggah. Tampilkan progres dan pembatalan. Jika Drive belum terhubung atau kuota penuh, tampilkan tindakan yang bisa diambil pengguna. Semua unggahan lewat fitur BYOS diarahkan ke Drive.
5. Catat provider file ID dan metadata terenkripsi; commit status ready secara idempoten.
6. Rekonsiliasi operasi terputus dan file orphan menggunakan akses client berizin. Jangan menghapus file Drive yang tidak dikenal.

### Buka/download

Ambil metadata dan wrapped DEK yang diizinkan; peroleh token Drive berumur pendek; unduh ciphertext dan verifikasi tag autentikasi serta manifest sebelum render/export. Dekripsi lokal. Gunakan preview PDF/gambar yang aman; jangan mengeksekusi HTML/SVG/script unggahan. Cabut object URL sementara. Jangan menyimpan plaintext di service worker atau storage persisten. Beri peringatan bahwa ekspor plaintext keluar dari perlindungan Habit.

### Hapus/putuskan koneksi

Tandai pending deletion, lakukan trash/delete sesuai kepemilikan dan consent, lalu finalisasi metadata. Retry secara aman dan tampilkan kegagalan. Disconnect mencabut otorisasi yang relevan tanpa diam-diam menghapus file. Jelaskan dampak terhadap akses keluarga. Sediakan ekspor dan migrasi terlebih dahulu.

## 9. UX dan keandalan PWA

- Pengaturan: akun terhubung, pemilik folder, akses anggota, recovery, reconnect, migrasi dan disconnect.
- Pertahankan UX dokumen/foto; tambahkan progres, retry, status pending/failed/missing dan penjelasan privasi.
- Cache ciphertext di IndexedDB/OPFS dengan opsi pin offline dan batas kapasitas. Deteksi dukungan OPFS dan sediakan fallback.
- Drive adalah satu-satunya penyimpanan cloud setelah transisi. Cache browser dapat terhapus. Minta persistent storage jika didukung tanpa mengasumsikan berhasil.
- Transfer background bersifat best-effort. Jangan menjanjikan upload selesai setelah aplikasi ditutup. Lanjutkan saat dibuka jika sesi dan file sumber masih tersedia; jika tidak, minta pemilihan ulang.
- Bedakan error token kedaluwarsa, consent dicabut, kuota penuh, rate limit, jaringan putus, file hilang, ciphertext rusak, izin ditolak dan kunci hilang.
- Gunakan exponential backoff dengan jitter untuk error sementara; hormati Retry-After. Jangan retry error otorisasi permanen tanpa batas.
- Tentukan batas ukuran dan concurrency setelah benchmark. Usulan awal pengujian: 25 MB/file dan dua upload paralel, bukan batas produk final.

## 10. Migrasi file lama

Audit provider lama dan status enkripsi file historis. Pertahankan akses provider lama selama transisi. Tambahkan abstraksi provider dan identifier provider per file. Migrasikan hanya setelah consent pengguna dan setup Drive berhasil. Unduh file melalui alur berizin, enkripsi lokal jika diperlukan, upload ke Drive, verifikasi dekripsi dan checksum/manifest, lalu ubah metadata secara atomik. Pertahankan salinan lama sampai verifikasi dan masa retensi yang disetujui berakhir. Jangan mengklaim paparan plaintext historis dapat dihapus secara retroaktif. Jangan melakukan migrasi massal destruktif tanpa persetujuan. Dukung rollback dan migrasi terputus.

Sebelum migrasi, tampilkan akun Drive tujuan yang akan memiliki file dan menanggung kuotanya. Akhiri penggunaan object storage Habit setelah seluruh modul terkait beralih, akses file lama sudah diverifikasi di Drive, dan masa retensi serta rollback berakhir.

## 11. Roadmap implementasi

| Phase | Hasil | Syarat kelulusan |
|---|---|---|
| 0 | Audit, POC OAuth/Drive, ADR | Akses lintas akun dan kepemilikan terbukti |
| 1 | Abstraksi provider, pengaturan, upload/download dummy | Reconnect dan retry andal |
| 2 | Enkripsi berversi, hierarki kunci, recovery | Test vector, penolakan manipulasi, recovery berhasil |
| 3 | Sharing keluarga, enrollment perangkat, revocation | Alur terenkripsi dua akun berhasil |
| 4 | UI dokumen/foto, cache terenkripsi, migrasi | Uji regresi dan gangguan berhasil |
| 5 | Security review, verifikasi OAuth produksi, beta terbatas | Checklist rilis disetujui |
| Berikutnya | Native Android/iOS | Format file dan protokol kunci yang sama |

Jangan mengizinkan upload dokumen sensitif nyata sebelum Phase 2–3 dan pemeriksaan keamanan lulus. Gunakan feature flag; jangan mengganti storage seluruh pengguna sekaligus.

### Perkiraan waktu

Perkiraan awal per 22 Desember 2026 untuk satu developer full-time, di luar waktu tunggu verifikasi Google:

| Hasil | Total waktu |
|---|---|
| Phase 0 (POC dua akun, belum dijalankan) | 2–4 hari kerja |
| Demo internal | 1–2 minggu |
| Beta terbatas Dokumen dan Kenangan | 6–10 minggu |
| Migrasi luas dan penghentian object storage | Tambahan 2–4 minggu atau lebih |

## 12. Kriteria penerimaan dan pengujian

- Dua akun keluarga berbeda dapat upload dan membuka file terenkripsi berizin tanpa berbagi password.
- Unggahan tiap akun tercatat sebagai milik akun tersebut dan memakai kuotanya. Kegagalan koneksi atau kuota penuh menghentikan unggahan tanpa menulis file ke object storage Habit.
- Pengguna di luar keluarga tidak dapat mengakses metadata, key envelope atau file Drive melalui Habit.
- Pemeriksaan backend/database/Drive, log dan analytics tidak menemukan isi plaintext atau raw decryption key.
- Kunci salah, ciphertext dimodifikasi, metadata ditukar, chunk dipotong atau diurutkan ulang harus ditolak secara aman.
- Recovery pada perangkat baru berhasil; dampak kehilangan recovery dijelaskan akurat.
- Pencabutan izin dan rotasi kunci mencegah akses mendatang, dengan batasan salinan historis terdokumentasi.
- Request duplikat, upload terputus, token kedaluwarsa, file hilang, kuota penuh dan delete/update bersamaan ditangani aman.
- Uji Android Chrome PWA terinstal, iOS Safari/home-screen app dan browser desktop; catat matriks dukungan aktual.
- Fitur Habit lama tidak berubah; migrasi dan rollback diuji.
- Tinjau kebijakan privasi, consent, penghapusan/ekspor akun dan kebijakan data pengguna Google API sebelum rilis.

## 13. Instruksi kerja AI agent

1. Baca dokumen ini dan instruksi repository. Audit kode aktual sebelum mengusulkan perubahan.
2. Mulai hanya dari Phase 0. Buat ringkasan kondisi saat ini, checklist POC, ADR, risiko dan usulan perubahan modul/file. Minta persetujuan sebelum implementasi di luar POC.
3. Anggap schema, route dan batas dalam dokumen sebagai usulan. Ikuti arsitektur, penamaan, linting, pengujian dan konvensi migrasi yang sudah ada.
4. Jangan rewrite Habit, memperkenalkan native Android, memperluas OAuth scope, menyimpan refresh token di server atau menambah storage berbayar tanpa persetujuan eksplisit.
5. Gunakan library kriptografi yang ditinjau dan API terdokumentasi. Jangan menciptakan protokol sendiri atau mengklaim E2EE sebelum model ancaman dan alur kunci ditinjau.
6. Jangan commit secret, menggunakan dokumen keluarga asli untuk tes, mencatat data sensitif atau melakukan migrasi destruktif tanpa persetujuan.
7. Setiap phase wajib memiliki ringkasan implementasi, hasil tes, kekurangan, catatan migrasi/rollback dan langkah berikutnya. Bedakan fakta teruji dari asumsi.
8. Perbarui plan/ADR jika keputusan berubah. Jangan menandai phase selesai hanya karena kode sudah dibuat.

## 14. Keputusan yang masih terbuka

- Apakah `drive.file` mendukung UX lintas akun tanpa grant manual yang berlebihan.
- Urutan migrasi modul lain yang masih memakai object storage dan penetapan akun Drive tujuan untuk file lama.
- Matriks peran, UX verifikasi kunci anggota dan strategi perpindahan pemilik.
- Metode recovery, library kriptografi dan format envelope berversi.
- Batas file, kebijakan cache offline, retensi dan jadwal migrasi.
- Kewajiban verifikasi OAuth dan kuota produksi aktual.

## 15. Referensi resmi untuk verifikasi implementasi

- Google Drive API: https://developers.google.com/workspace/drive/api/guides/about-sdk
- OAuth scopes: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Sharing: https://developers.google.com/workspace/drive/api/guides/manage-sharing
- Upload: https://developers.google.com/workspace/drive/api/guides/manage-uploads
- Google Identity Services: https://developers.google.com/identity/oauth2/web/guides/overview
- Kebijakan data pengguna Google API: https://developers.google.com/terms/api-services-user-data-policy
- Web Crypto: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API
- OPFS: https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system

Referensi merupakan titik awal. Dokumentasi terkini dan perilaku repository wajib diverifikasi pada Phase 0. Dokumen ini bukan hasil audit keamanan atau implementasi yang telah diuji.
