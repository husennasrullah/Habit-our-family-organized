"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";
const features: {
  id: string;
  label: string;
  icon: IconName;
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
  image: string;
  note: string;
}[] = [
  {
    id: "calendar",
    label: "Kalender",
    icon: "calendar",
    eyebrow: "JADWAL KELUARGA",
    title: "Semua tanggal penting di satu kalender.",
    description:
      "Agenda keluarga, tenggat tugas, jatuh tempo tagihan, menu makan, dan jadwal vaksin anak tampil sendiri di kalender. Pilih tanggal untuk melihat rinciannya, lalu buka catatan asal saat perlu mengubahnya.",
    points: [
      "Pilih tampilan bulan, minggu, atau hari",
      "Saring jenis catatan yang ingin ditampilkan",
      "Lihat juga rencana liburan dan target tabungan",
    ],
    note: "Jadwal dari menu lain masuk sendiri, tidak perlu dicatat dua kali.",
    image: "calendar",
  },
  {
    id: "tasks",
    label: "Tugas",
    icon: "task",
    eyebrow: "PEMBAGIAN TUGAS RUMAH",
    title: "Siapa menyiapkan bekal, siapa merapikan mainan?",
    description:
      "Buat tugas sekali jalan atau berulang, lalu bagikan ke anggota keluarga. Anak mencentang tugasnya sendiri, orang tua mengecek dan menyetujuinya sebelum poinnya dihitung.",
    points: [
      "Ulangi tugas tiap hari, hari tertentu, atau tiap bulan",
      "Persetujuan orang tua untuk tugas anak",
      "Poin dan apresiasi keluarga setiap pekan",
    ],
    note: "Tiap pagi pukul 06.30 WIB, anggota keluarga bisa menerima pengingat tugas hari itu.",
    image: "tasks",
  },
  {
    id: "ibadah",
    label: "Ibadah",
    icon: "moon",
    eyebrow: "IBADAH KELUARGA",
    title: "Waktu sholat dan catatan ibadah harian.",
    description:
      "Jadwal sholat dihitung untuk kotamu dengan metode Kemenag RI, lengkap dengan hitung mundur ke waktu berikutnya dan tanggal Hijriah. Setiap anggota mencentang sholat dan amalannya, lalu keluarga melihat rekap tujuh hari bersama.",
    points: [
      "Sholat lima waktu, dhuha, dzikir, puasa, dan tilawah",
      "Arah kiblat dengan kompas di HP",
      "Pengingat sholat, dzikir, dan puasa sunnah",
    ],
    note: "Anak mencatat ibadahnya sendiri, orang tua bisa membantu mengisi.",
    image: "ibadah",
  },
  {
    id: "budget",
    label: "Keuangan",
    icon: "wallet",
    eyebrow: "UANG MASUK DAN KELUAR",
    title: "Tahu sisa uang keluarga bulan ini.",
    description:
      "Catat pemasukan dan pengeluaran, lalu lihat sisa uang bulan ini. Atur batas belanja per kategori, ikuti setoran menuju target tabungan, dan catat daftar belanja sebagai pengeluaran setelah selesai belanja.",
    points: [
      "Pemasukan dan pengeluaran dalam satu daftar",
      "Batas belanja per kategori",
      "Target tabungan dengan riwayat setoran",
    ],
    note: "Keuangan dan tagihan hanya terlihat oleh admin dan anggota dewasa.",
    image: "budget",
  },
  {
    id: "bills",
    label: "Tagihan",
    icon: "receipt",
    eyebrow: "TAGIHAN RUTIN",
    title: "Listrik, SPP, internet: tidak ada yang terlewat.",
    description:
      "Simpan tagihan bulanan atau tahunan keluarga. Habit memisahkan mana yang perlu dibayar, mana yang sudah lunas. Tandai sudah dibayar, lalu pengeluarannya tercatat otomatis dan jatuh tempo maju ke periode berikutnya.",
    points: [
      "Yang terlambat dan segera jatuh tempo tampil paling atas",
      "Riwayat pembayaran, batalkan yang terakhir bila keliru",
      "Pengingat sebelum dan saat jatuh tempo",
    ],
    note: "Jatuh tempo tagihan juga tampil di kalender keluarga.",
    image: "bills",
  },
  {
    id: "kids",
    label: "Anak",
    icon: "baby",
    eyebrow: "TUMBUH KEMBANG ANAK",
    title: "Buka lagi catatan berat badan dan vaksinnya.",
    description:
      "Simpan hasil pengukuran setelah posyandu di profil anak. Catat rencana vaksin dan tanggal pemberiannya secara terpisah. Riwayat kesehatan serta pencapaian anak juga bisa ditambahkan.",
    points: [
      "Grafik pertumbuhan dengan acuan WHO",
      "Pisahkan jadwal vaksin dari pelaksanaannya",
      "Catat keluhan, obat, dan pencapaian anak",
    ],
    note: "Setiap anak punya profil dan riwayatnya sendiri.",
    image: "kids",
  },
  {
    id: "memories",
    label: "Kenangan",
    icon: "photo",
    eyebrow: "FOTO DAN CERITA KELUARGA",
    title: "Simpan ceritanya bersama foto keluarga.",
    description:
      "Unggah foto liburan atau tulis cerita saat anak mencoba sesuatu untuk pertama kali. Tambahkan tanggal, lalu cari kembali lewat judul, cerita, atau bulan kejadiannya.",
    points: [
      "Tambahkan beberapa foto dalam satu kenangan",
      "Tulis cerita, termasuk saat tidak ada foto",
      "Tandai favorit untuk dibuka kembali",
    ],
    note: "Tanggal kenangan juga bisa dilihat lewat filter catatan di kalender.",
    image: "memories",
  },
];
export function FeatureExplorer() {
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const feature = features[selected];
  const select = (index: number) => {
    setSelected(index);
    buttons.current[index]?.focus();
  };
  return (
    <div className="feature-explorer">
      <div
        className="feature-tabs"
        role="tablist"
        aria-label="Jelajahi fitur Habit"
      >
        {features.map((f, i) => (
          <button
            key={f.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            id={`tab-${f.id}`}
            type="button"
            role="tab"
            aria-selected={selected === i}
            aria-controls="feature-panel"
            tabIndex={selected === i ? 0 : -1}
            onClick={() => setSelected(i)}
            onKeyDown={(event) => {
              let next = i;
              if (event.key === "ArrowRight") next = (i + 1) % features.length;
              else if (event.key === "ArrowLeft")
                next = (i - 1 + features.length) % features.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = features.length - 1;
              else return;
              event.preventDefault();
              select(next);
            }}
          >
            <Icon name={f.icon} size={18} />
            {f.label}
          </button>
        ))}
      </div>
      <div
        className="feature-panel"
        id="feature-panel"
        role="tabpanel"
        aria-labelledby={`tab-${feature.id}`}
        tabIndex={0}
      >
        <div className="feature-copy">
          <span className="eyebrow">{feature.eyebrow}</span>
          <h3>{feature.title}</h3>
          <p>{feature.description}</p>
          <ul>
            {feature.points.map((point) => (
              <li key={point}>
                <span>
                  <Icon name="check" size={13} />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <span className="feature-note">
            <Icon name="spark" size={14} />
            {feature.note}
          </span>
        </div>
        <figure className="feature-screen">
          <div className="screen-toolbar">
            <span className="browser-dots">
              <i />
              <i />
              <i />
            </span>
            <span>{feature.label} di Habit</span>
          </div>
          <div className="feature-image">
            <Image
              key={feature.image}
              src={`/previews/${feature.image}.webp`}
              alt={`Contoh tampilan menu ${feature.label} pada aplikasi Habit dengan data ilustrasi`}
              width={1100}
              height={804}
              sizes="(max-width: 900px) 100vw, 60vw"
            />
          </div>
          <figcaption>
            Tampilan aplikasi Habit · menggunakan data contoh
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
