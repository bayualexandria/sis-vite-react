import { useEffect, useState } from "react";
import axios from "axios";
import repo from "../../utils/repo";

/* =========================================================
   Konten website dinamis (Berita, Fasilitas, Prestasi)
   Endpoint publik: GET public/konten?tipe=berita|fasilitas|prestasi
   Bila API kosong atau gagal, halaman memakai data statis bawaan.
========================================================= */

export function useKonten(tipe) {
  const [data, setData] = useState([]);

  useEffect(() => {
    let batal = false;

    axios
      .get(`${repo}api/public/konten`, { params: { tipe } })
      .then((res) => {
        if (!batal) {
          setData(Array.isArray(res.data?.data) ? res.data.data : []);
        }
      })
      .catch(() => {});

    return () => {
      batal = true;
    };
  }, [tipe]);

  return data;
}

export const formatTanggalID = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export const parseTambahan = (teks) => {
  try {
    const obj = JSON.parse(teks);
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
};

export const mapBerita = (k) => ({
  id: `news-${k.id}`,
  title: k.judul,
  category: k.kategori || "berita",
  date: formatTanggalID(k.tanggal),
  author: k.penulis || "Humas Sekolah",
  featured: Boolean(k.unggulan),
  imageIcon: k.ikon || "📰",
  shortDesc: k.ringkasan,
  content: k.isi,
});

export const mapFasilitas = (k) => {
  const t = parseTambahan(k.data_tambahan);
  return {
    id: `fas-${k.id}`,
    title: k.judul,
    category: k.kategori || "umum",
    icon: k.ikon || "🏫",
    shortDesc: k.ringkasan,
    description: k.isi,
    kegiatan: Array.isArray(t.kegiatan) ? t.kegiatan : [],
    spesifikasi: t.spesifikasi || "",
  };
};

export const mapPrestasi = (k) => {
  const t = parseTambahan(k.data_tambahan);
  return {
    id: `pres-${k.id}`,
    title: k.judul,
    category: k.kategori || "akademik",
    year: t.year || (k.tanggal ? String(k.tanggal).slice(0, 4) : ""),
    level: t.level || "",
    icon: k.ikon || "🏆",
    shortDesc: k.ringkasan,
    description: k.isi,
    peraih: t.peraih || "",
    penyelenggara: t.penyelenggara || "",
  };
};
