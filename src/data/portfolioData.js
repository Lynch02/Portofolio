import iotMonitoringImg from "../assets/images/project/Project1.jpeg";
import campinxImg from "../assets/images/project/Project2.jpeg";
import yomartExpiredImg from "../assets/images/project/Project3.jpeg";
import portalWargaImg from "../assets/images/project/Project4.jpeg";
import toeflCertImg from "../assets/images/certifikat/toefl-satukelas.jpg";
import lspCertImg from "../assets/images/certifikat/lsp-teknik-instalasi-tenaga-listrik.jpg";
import ldkmCertImg from "../assets/images/certifikat/ldkm-politeknik-pajajaran.jpg";
import tableMannerCertImg from "../assets/images/certifikat/table-manner-grand-tjokro.jpg";

/* ====== EDIT KONTEN PORTOFOLIO DI SINI ====== */
export const PORTFOLIO_DATA = {
  name: "R. Ginar Gumilar",
  bio: "Lulusan Teknologi Komputer yang aktif sebagai pengembang perangkat lunak dan web.",
  edu: [
    ["Politeknik Pajajaran", "2023 – 2026", "D3 - Teknologi Komputer", "Keterangan"],
    ["SMKN 1 MAJALAYA", "2019 – 2022", "Teknik Instalasi Tenaga Listrik", "Keterangan"]
  ],
  exp: [
    ["NUSA 2 ROLEPLAY", "2026", "Developer SAMP", "Kontrak"],
    ["YOMART", "2026", "Service Crew", "Magang"],
    ["DISNAKER JABAR", "2025", "IT Suppport", "Praktek Kerja Lapangan"]
  ],
  projects: [
    [
      "IoT Monitoring Air & Suhu",
      "Dashboard monitoring ketinggian air, suhu, dan kelembapan secara real-time beserta grafik historis.",
      iotMonitoringImg
    ],
    [
      "Yomart Product & Expired Checker",
      "Aplikasi pengecekan detail produk, aturan retur, dan kedaluwarsa via barcode scanner atau SKU.",
      campinxImg
    ],
    [
      "CampinX",
      "Platform katalog dan penyewaan perlengkapan camping dengan tampilan responsif.",
      portalWargaImg
    ],
    [
      "Portal Warga RW 07",
      "Portal informasi kegiatan, berita, fasilitas, dan layanan pengaduan warga RW 07 Kampung Parigi.",
      yomartExpiredImg
    ]
  ],
  certs: [
    [
      "TOEFL ITP Prediction Test (Skor 527)",
      "Satukelas • Januari 2025",
      toeflCertImg
    ],
    [
      "Sertifikat Kompetensi BNSP (PLC)",
      "LSP P1 SMKN 1 Majalaya • Maret 2022",
      lspCertImg
    ],
    [
      "Latihan Dasar Kepemimpinan Mahasiswa",
      "Politeknik Pajajaran ICB • Juni 2023",
      ldkmCertImg
    ],
    [
      "Certificate Table Manner",
      "Grand Tjokro Premiere Bandung • Mei 2023",
      tableMannerCertImg
    ]
  ],
  links: [
    ["LinkedIn", "https://www.linkedin.com/in/raden-ginar-gumilar-8a39a9272/"],
    ["Instagram", "https://www.instagram.com/_goomeell/"],
    ["GitHub", "https://github.com/lynch02"],
    ["TikTok", "https://www.tiktok.com/@rdnxg"]
  ]
};
