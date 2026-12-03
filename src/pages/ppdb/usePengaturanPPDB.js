import { useEffect, useState } from "react";
import axios from "axios";
import repo from "../../utils/repo";

/* =========================================================
   Jadwal PPDB yang diatur admin
   Endpoint publik: GET ppdb/pengaturan
   Tanggal berformat YYYY-MM-DD; kosong berarti belum diatur.
========================================================= */

const tahun = new Date().getFullYear();

const PENGATURAN_AWAL = {
  tahun_ajaran: `${tahun}/${tahun + 1}`,
  pendaftaran_mulai: "",
  pendaftaran_selesai: "",
  tanggal_tes: "",
  jam_tes: "",
  lokasi_tes: "",
  tanggal_pengumuman: "",
  batas_lapor_diri: "",
};

export function formatTanggal(iso, opsi) {
  if (!iso) return "";
  const [y, m, d] = String(iso).split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Date(y, m - 1, d).toLocaleDateString(
    "id-ID",
    opsi ?? { day: "numeric", month: "long", year: "numeric" },
  );
}

export function formatRentang(mulai, selesai) {
  if (mulai && selesai) {
    return `${formatTanggal(mulai, { day: "numeric", month: "long" })} - ${formatTanggal(selesai)}`;
  }
  if (mulai) return `Mulai ${formatTanggal(mulai)}`;
  if (selesai) return `Sampai ${formatTanggal(selesai)}`;
  return "";
}

export function usePengaturanPPDB() {
  const [state, setState] = useState({
    pengaturan: PENGATURAN_AWAL,
    dibuka: true,
    pesan: "",
    loading: true,
  });

  useEffect(() => {
    let batal = false;

    axios
      .get(`${repo}api/ppdb/pengaturan`)
      .then((res) => {
        if (batal) return;
        setState({
          pengaturan: { ...PENGATURAN_AWAL, ...(res.data?.data ?? {}) },
          dibuka: res.data?.pendaftaran_dibuka !== false,
          pesan: res.data?.pesan_pendaftaran ?? "",
          loading: false,
        });
      })
      .catch(() => {
        if (!batal) setState((s) => ({ ...s, loading: false }));
      });

    return () => {
      batal = true;
    };
  }, []);

  return state;
}
