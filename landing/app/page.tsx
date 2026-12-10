import Image from "next/image";
import { Header } from "@/components/Header";
import { ProductPreview } from "@/components/ProductPreview";
import { FeatureExplorer } from "@/components/FeatureExplorer";
import { PwaShowcase } from "@/components/PwaShowcase";
import { Icon, type IconName } from "@/components/Icon";
import { APP_URL } from "@/lib/site";
const routines: {
  icon: IconName;
  time: string;
  title: string;
  body: string;
}[] = [
  {
    icon: "sun",
    time: "SETIAP PAGI",
    title: "Mulai dari Beranda.",
    body: "Agenda, tugas, dan menu makan hari ini ada di satu layar. Tiap anggota bisa menerima pengingat tugasnya setiap pagi.",
  },
  {
    icon: "users",
    time: "SAAT BERBAGI TUGAS RUMAH",
    title: "Tentukan siapa yang mengerjakan.",
    body: "Bekal setiap hari, siram tanaman tiap Senin dan Kamis. Anak mencentang tugasnya, orang tua mengecek lalu menyetujuinya.",
  },
  {
    icon: "moon",
    time: "SEBELUM TIDUR",
    title: "Tutup hari dengan catatan.",
    body: "Centang sholat dan amalan hari ini, catat pengeluaran lewat tombol Catat cepat, atau simpan cerita hari ini di Kenangan.",
  },
];
const faqs = [
  [
    "Siapa yang cocok memakai Habit?",
    "Habit bisa dipakai orang tua dan anak dalam satu keluarga. Anak bisa melihat tugasnya, menandainya selesai, dan mencatat ibadahnya. Orang tua mengelola keuangan, tagihan, serta catatan tumbuh kembang anak sesuai peran akunnya.",
  ],
  [
    "Bagaimana mengajak anggota keluarga, termasuk anak?",
    "Buat keluarga di Habit, lalu bagikan kode undangannya. Setiap anggota bergabung dengan akun masing-masing. Setelah anak bergabung, admin mengatur perannya menjadi Anak melalui Pengaturan.",
  ],
  [
    "Apakah perlu mengunduh dari Play Store atau App Store?",
    "Tidak perlu. Habit adalah aplikasi web progresif (PWA): buka habit.senlabs.web.id di browser HP atau laptop, lalu tambahkan ke layar utama. Setelah dipasang, Habit terbuka layar penuh seperti aplikasi lain.",
  ],
  [
    "Apakah Habit bisa mengirim pengingat?",
    "Bisa, setelah notifikasi diaktifkan di Pengaturan: tugas hari ini setiap pagi, tagihan yang mendekati jatuh tempo, serta waktu sholat dan puasa sunnah. Di iPhone, notifikasi hanya tersedia setelah Habit ditambahkan ke layar utama (iOS 16.4 atau lebih baru).",
  ],
  [
    "Apakah Habit bisa dipakai tanpa internet?",
    "Koneksi internet diperlukan untuk memuat dan menyimpan data keluarga. Habit menyediakan halaman offline saat halaman aplikasi tidak dapat dimuat; pencatatan data tetap membutuhkan koneksi.",
  ],
  [
    "Apakah semua anggota bisa melihat catatan anak?",
    "Akses mengikuti peran anggota dalam keluarga. Catatan anak, keuangan, dan tagihan tersedia untuk admin dan anggota dewasa. Akun anak melihat tugas, kalender, dan ibadahnya; akun hanya-lihat tidak bisa mengubah data.",
  ],
  [
    "Apakah jadwal vaksin dibuat otomatis?",
    "Jadwal vaksin diisi sendiri berdasarkan catatan keluarga atau arahan tenaga kesehatan. Habit memisahkan tanggal rencana dari tanggal vaksin benar-benar diberikan, lalu menampilkannya di kalender.",
  ],
];
function AppLink({
  children = "Buka Habit",
  className = "button button-primary",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <a href={APP_URL} className={className} data-app-link>
      {children}
      <Icon name="arrow-up" size={18} />
    </a>
  );
}
export default function Home() {
  return (
    <>
      <Header />
      <main id="konten">
        <section className="hero" id="beranda">
          <div className="shell hero-grid">
            <div className="hero-copy">
              <span className="pill">
                <span className="live-dot" />
                Untuk orang tua dan anak
              </span>
              <h1>
                Hal kecil teratur.
                <br />
                <span>
                  Keluarga
                  <br />
                  lebih dekat.
                </span>
              </h1>
              <p>
                Orang tua dan anak bisa berbagi tugas rumah, mencatat ibadah
                harian, dan melihat jadwal keluarga di Habit. Orang tua juga
                bisa mengatur keuangan dan tagihan, serta mencatat tumbuh
                kembang anak.
              </p>
              <div className="hero-actions">
                <AppLink />
                <a className="text-link" href="#fitur">
                  Lihat fitur Habit
                  <Icon name="arrow" size={17} />
                </a>
              </div>
              <div className="hero-footnote">
                <Icon name="heart" size={15} />
                <span>
                  Pasang di layar utama HP, tanpa toko aplikasi.
                </span>
              </div>
            </div>
            <ProductPreview />
          </div>
          <div className="shell hero-bottom">
            <span>
              Tenggat tugas, jatuh tempo tagihan, dan jadwal vaksin.
              <br />
              <strong>Semuanya masuk ke kalender keluarga.</strong>
            </span>
            <div>
              <span>
                <Icon name="calendar" size={17} />
                Jadwal keluarga
              </span>
              <span>
                <Icon name="users" size={17} />
                Pembagian tugas
              </span>
              <span>
                <Icon name="moon" size={17} />
                Ibadah harian
              </span>
              <span>
                <Icon name="receipt" size={17} />
                Tagihan rutin
              </span>
            </div>
          </div>
        </section>
        <section className="section routine-section">
          <div className="shell">
            <div className="section-heading split-heading">
              <div>
                <span className="eyebrow">HABIT DALAM KESEHARIANMU</span>
                <h2>
                  Ada tugas yang perlu dibagi.
                  <br />
                  Ada tagihan yang perlu diingat.
                </h2>
              </div>
              <p>
                Bekal perlu disiapkan, listrik perlu dibayar, sholat perlu
                dijaga. Habit membantu keluarga melihat semuanya dan
                mengerjakannya bersama.
              </p>
            </div>
            <div className="routine-grid">
              {routines.map((r, i) => (
                <article className="routine" key={r.time}>
                  <span className={`routine-icon routine-${i}`}>
                    <Icon name={r.icon} size={25} />
                  </span>
                  <span className="eyebrow">{r.time}</span>
                  <h3>{r.title}</h3>
                  <p>{r.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="section features-section" id="fitur">
          <div className="shell">
            <div className="section-heading centered">
              <span className="eyebrow">
                DARI URUSAN RUMAH SAMPAI IBADAH KELUARGA
              </span>
              <h2>
                Pilih yang ingin
                <br />
                kamu rapikan dulu.
              </h2>
              <p>
                Cek bagaimana Habit menghubungkan jadwal keluarga dengan tugas,
                ibadah, keuangan, tagihan, dan catatan anak. Semua tampilan di
                bawah memakai data contoh.
              </p>
            </div>
            <FeatureExplorer />
            <div className="more-features">
              <span>
                Untuk menu besok, rencana liburan, dan berkas keluarga.
              </span>
              <div>
                {(
                  [
                    {
                      icon: "meal",
                      title: "Rencana makan",
                      body: "Susun sarapan sampai makan malam.",
                    },
                    {
                      icon: "plane",
                      title: "Perjalanan",
                      body: "Atur kegiatan dan biaya liburan.",
                    },
                    {
                      icon: "folder",
                      title: "Dokumen",
                      body: "Cari berkas berdasarkan kategori.",
                    },
                  ] as { icon: IconName; title: string; body: string }[]
                ).map((f) => (
                  <div key={f.title}>
                    <Icon name={f.icon} size={21} />
                    <span>
                      <strong>{f.title}</strong>
                      <small>{f.body}</small>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section className="section pwa-section" id="pwa">
          <div className="shell">
            <div className="section-heading centered">
              <span className="eyebrow">PASANG DI HP, TANPA TOKO APLIKASI</span>
              <h2>
                Terasa seperti aplikasi.
                <br />
                Langsung dari browser.
              </h2>
              <p>
                Habit adalah aplikasi web progresif (PWA). Tambahkan ke layar
                utama, lalu Habit terbuka layar penuh dengan menu bawah dan
                tombol Catat cepat, seperti aplikasi yang diunduh.
              </p>
            </div>
            <PwaShowcase />
            <div className="pwa-benefits">
              {(
                [
                  {
                    icon: "phone",
                    title: "Ikon sendiri di layar utama",
                    body: "Terbuka layar penuh tanpa bilah alamat, siap dipakai seluruh keluarga.",
                  },
                  {
                    icon: "bell",
                    title: "Pengingat lewat notifikasi",
                    body: "Tugas hari ini setiap pagi, tagihan jatuh tempo, dan waktu sholat. Aktifkan di Pengaturan.",
                  },
                  {
                    icon: "refresh",
                    title: "Selalu versi terbaru",
                    body: "Tanpa update dari toko aplikasi. Perubahan dari anggota lain langsung muncul di HP-mu.",
                  },
                ] as { icon: IconName; title: string; body: string }[]
              ).map((b) => (
                <div key={b.title}>
                  <Icon name={b.icon} size={22} />
                  <h3>{b.title}</h3>
                  <p>{b.body}</p>
                </div>
              ))}
            </div>
            <div className="pwa-install">
              <h3>Cara memasang Habit</h3>
              <ol>
                <li>
                  <strong>
                    <Icon name="more" size={18} />
                    Android · Chrome
                  </strong>
                  <p>
                    Buka habit.senlabs.web.id, lalu ketuk <b>Pasang</b> saat
                    tawaran muncul. Bisa juga lewat menu ⋮ lalu{" "}
                    <b>Tambahkan ke layar utama</b>.
                  </p>
                </li>
                <li>
                  <strong>
                    <Icon name="share" size={18} />
                    iPhone · Safari
                  </strong>
                  <p>
                    Ketuk tombol <b>Bagikan</b>, pilih{" "}
                    <b>Tambahkan ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.
                  </p>
                </li>
                <li>
                  <strong>
                    <Icon name="monitor" size={18} />
                    Laptop · Chrome atau Edge
                  </strong>
                  <p>
                    Klik ikon pasang di ujung kanan bilah alamat, lalu pilih{" "}
                    <b>Instal</b>. Habit terbuka di jendela sendiri.
                  </p>
                </li>
              </ol>
              <p>
                <Icon name="bell" size={14} />
                Di iPhone dan iPad, notifikasi hanya tersedia setelah Habit
                dipasang ke layar utama (iOS 16.4 atau lebih baru). Data
                keluarga tetap butuh koneksi internet untuk dimuat dan
                disimpan.
              </p>
            </div>
          </div>
        </section>
        <section className="section steps-section" id="cara-kerja">
          <div className="shell steps-layout">
            <div>
              <span className="eyebrow">BUAT RUANG KELUARGAMU</span>
              <h2>
                Ajak anggota keluarga.
                <br />
                Tambahkan rencana pertama.
              </h2>
              <p>
                Bagikan kode undangan agar anggota keluarga bergabung dengan
                akun masing-masing. Setelah anak bergabung, admin dapat mengatur
                peran Anak melalui Pengaturan.
              </p>
              <AppLink />
            </div>
            <ol className="steps">
              {[
                {
                  title: "Buat akun Habit.",
                  body: "Daftar dengan email atau akun Google. Jika sudah punya akun, langsung masuk.",
                },
                {
                  title: "Buat atau gabung keluarga.",
                  body: "Buat keluarga baru, lalu bagikan kode undangannya. Gunakan kode yang kamu terima untuk bergabung.",
                },
                {
                  title: "Tambahkan tugas atau jadwal.",
                  body: "Pilih siapa yang mengerjakan dan kapan tenggatnya, lalu pasang Habit di layar utama HP agar mudah dibuka.",
                },
              ].map((s, i) => (
                <li key={s.title}>
                  <span className="step-number">0{i + 1}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="section together-section">
          <div className="shell together-grid">
            <div className="family-art">
              <span className="art-circle" />
              <Image
                src="/illustrations/family-planning.webp"
                alt="Ilustrasi keluarga merencanakan kegiatan bersama di rumah"
                width={840}
                height={560}
                sizes="(max-width: 900px) 90vw, 45vw"
              />
              <span className="art-note">
                <Icon name="heart" size={16} />
                Jadwal dan tugas dibagi bersama.
              </span>
            </div>
            <div className="together-copy">
              <span className="eyebrow">
                AKUN MASING-MASING, KELUARGA YANG SAMA
              </span>
              <h2>
                Orang tua dan anak
                <br />
                ikut berbagi tugas.
              </h2>
              <p>
                Orang tua mencatat belanja, anak mengecek tugas merapikan
                mainan lalu menandainya selesai, dan orang tua tinggal
                menyetujuinya. Setiap anggota memakai akun sendiri dengan akses
                sesuai perannya.
              </p>
              <div className="value-line">
                <Icon name="moon" size={21} />
                <div>
                  <h3>Anak punya ruangnya sendiri.</h3>
                  <p>
                    Akun anak melihat tugasnya dan mencatat ibadahnya sendiri.
                    Menu keuangan dan tagihan tetap khusus orang dewasa.
                  </p>
                </div>
              </div>
              <div className="value-line">
                <Icon name="users" size={21} />
                <div>
                  <h3>Atur peran anggota keluarga.</h3>
                  <p>
                    Admin dapat mengatur peran Anak melalui Pengaturan. Catatan
                    tumbuh kembang dan keuangan tersedia untuk admin serta
                    anggota dewasa.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="section faq-section" id="faq">
          <div className="shell faq-grid">
            <div>
              <span className="eyebrow">SEBELUM MULAI</span>
              <h2>
                Sebelum mengajak
                <br />
                keluargamu bergabung.
              </h2>
              <p>Tentang akun keluarga, akses, dan cara memakai Habit.</p>
              <span className="faq-flower">
                <Icon name="leaf" size={66} />
              </span>
            </div>
            <div className="faq-list">
              {faqs.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <span className="faq-plus" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className="final-section">
          <div className="shell">
            <div className="final-cta">
              <span className="final-decoration decoration-one" />
              <span className="final-decoration decoration-two" />
              <span className="eyebrow">HADIR BERSAMA, SETIAP HARI</span>
              <h2>
                Kebiasaan kecil.
                <br />
                Keluarga lebih dekat.
              </h2>
              <p>
                Buka Habit, pasang di layar utama, ajak anggota keluarga, lalu
                bagikan tugas rumah pertama untuk dikerjakan bersama.
              </p>
              <AppLink className="button button-light">Buka Habit</AppLink>
              <span className="final-note">
                Masuk atau buat akun di habit.senlabs.web.id
              </span>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="shell footer-top">
          <a href="#beranda" aria-label="Habit — kembali ke beranda">
            <Image
              src="/brand/habit-logo.svg"
              alt="Habit"
              width={150}
              height={50}
            />
          </a>
          <p>
            Atur tugas rumah, ibadah, dan keuangan keluarga.
            <br />
            Simpan catatan tumbuh kembang anak.
          </p>
          <nav aria-label="Navigasi footer">
            <a href="#fitur">Fitur</a>
            <a href="#pwa">Pasang di HP</a>
            <a href="#cara-kerja">Cara kerja</a>
            <a href="#faq">Tanya jawab</a>
            <a href={APP_URL} data-app-link>
              Buka aplikasi
              <Icon name="arrow-up" size={13} />
            </a>
          </nav>
        </div>
        <div className="shell footer-bottom">
          <span>© 2026 Habit · Senlabs</span>
          <span>
            Dibuat dengan perhatian untuk keluarga.
            <Icon name="heart" size={12} />
          </span>
        </div>
      </footer>
    </>
  );
}
