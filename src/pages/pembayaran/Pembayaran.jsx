import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

import Main from "../../components/Main/Main";
import ExcelExport from "../../components/laporan/excel/ExcelExport";
import api from "../../utils/repositories";
import repoimages from "../../utils/repoimages";
import { Pager, SearchInput, useTableSearchPagination } from "../../components/table/TableControls";

/* =========================================================
   Pembayaran siswa (admin)
   Tagihan -> pembayaran (bisa dicicil) -> kuitansi
   GET/POST/PUT/DELETE jenis-pembayaran/
   GET/POST/PUT/DELETE pembayaran/ , POST pembayaran/kelas
   POST pembayaran/:id/bayar , GET pembayaran/:id/cicilan
   DELETE pembayaran/cicilan/:id , GET pembayaran/cicilan/:id/kuitansi
   Daftar siswa per kelas memakai raport/kelas (khusus admin)
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";
const btnPrimary =
  "rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

const STATUS = {
  lunas: ["Lunas", "bg-emerald-100 text-emerald-700"],
  cicil: ["Cicil", "bg-amber-100 text-amber-700"],
  belum_lunas: ["Belum lunas", "bg-rose-100 text-rose-700"],
};

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;

const hariIni = () => {
  const d = new Date();
  const dua = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
};

const formatTanggal = (nilai) => {
  const [y, m, d] = String(nilai ?? "").slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "-";
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// Angka ke terbilang (rupiah), untuk baris "Terbilang" pada kuitansi.
const SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"];
function terbilang(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return "nol";
  if (n < 10) return SATUAN[n];
  if (n < 20) return (n === 10 ? "sepuluh" : n === 11 ? "sebelas" : `${SATUAN[n - 10]} belas`);
  if (n < 100) return `${SATUAN[Math.floor(n / 10)]} puluh${n % 10 ? ` ${terbilang(n % 10)}` : ""}`;
  if (n < 200) return `seratus${n % 100 ? ` ${terbilang(n % 100)}` : ""}`;
  if (n < 1000) return `${SATUAN[Math.floor(n / 100)]} ratus${n % 100 ? ` ${terbilang(n % 100)}` : ""}`;
  if (n < 2000) return `seribu${n % 1000 ? ` ${terbilang(n % 1000)}` : ""}`;
  if (n < 1000000) return `${terbilang(Math.floor(n / 1000))} ribu${n % 1000 ? ` ${terbilang(n % 1000)}` : ""}`;
  if (n < 1000000000) return `${terbilang(Math.floor(n / 1000000))} juta${n % 1000000 ? ` ${terbilang(n % 1000000)}` : ""}`;
  return `${terbilang(Math.floor(n / 1000000000))} miliar${n % 1000000000 ? ` ${terbilang(n % 1000000000)}` : ""}`;
}
const rupiahTerbilang = (n) => {
  const t = terbilang(n);
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} rupiah`;
};

// Hindari HTML dari data pengguna ikut dieksekusi di jendela cetak
const esc = (nilai) =>
  String(nilai ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);

const toast = (icon, title) =>
  Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
  });

function Modal({ judul, onClose, children, lebar = "max-w-lg" }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className={`w-full ${lebar} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-800 dark:text-white">{judul}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg px-2 py-1 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            ✕
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   Cetak kuitansi: jendela dibuka dulu (sinkron) agar tidak
   diblokir browser, lalu diisi setelah data diterima.
--------------------------------------------------------- */
async function cetakKuitansi(cicilanId) {
  const jendela = window.open("", "_blank");
  if (!jendela) {
    toast("warning", "Izinkan pop-up untuk mencetak kuitansi");
    return;
  }
  jendela.document.write("<p style='font-family:sans-serif'>Memuat kuitansi...</p>");

  try {
    const res = await api.get(`pembayaran/cicilan/${cicilanId}/kuitansi`);
    const k = res.data?.data;
    const [statusLabel, statusWarna] = STATUS[k.status] ?? [k.status, "#64748b"];
    const logo = k.logo_sekolah ? `${repoimages}${k.logo_sekolah}` : "";
    const lunas = k.status === "lunas";

    jendela.document.open();
    jendela.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<title>Kuitansi ${esc(k.nomor_kuitansi)}</title>
<style>
  :root{ --aksen:#0284c7; --teks:#0f172a; --redup:#64748b; --garis:#e2e8f0; }
  *{ box-sizing:border-box; }
  body{
    font-family: Arial, Helvetica, sans-serif; color:var(--teks); margin:0;
    background:#eef2f7; padding:28px 14px;
  }
  .lembar{
    max-width:760px; margin:0 auto; background:#fff; border-radius:16px;
    box-shadow:0 10px 30px rgba(15,23,42,.08); overflow:hidden; position:relative;
  }
  .pita{ height:8px; background:linear-gradient(90deg,var(--aksen),#7c3aed); }
  .kop{
    display:flex; align-items:center; justify-content:space-between; gap:16px;
    padding:26px 32px 18px; border-bottom:1px solid var(--garis);
  }
  .kop .sekolah{ display:flex; align-items:center; gap:14px; min-width:0; }
  .kop img{ width:52px; height:52px; object-fit:contain; border-radius:10px; background:#f1f5f9; }
  .kop h1{ margin:0; font-size:17px; letter-spacing:.2px; }
  .kop p{ margin:3px 0 0; font-size:11.5px; color:var(--redup); line-height:1.5; }
  .kop .judul{ text-align:right; }
  .kop .judul .label{
    font-size:11px; letter-spacing:2.5px; color:var(--redup); text-transform:uppercase;
  }
  .kop .judul h2{ margin:2px 0 0; font-size:22px; color:var(--aksen); }
  .kop .judul .nomor{ margin-top:4px; font-size:12px; color:var(--redup); font-family:monospace; }
  .status{
    display:inline-block; margin:18px 32px 0; padding:4px 14px; border-radius:999px;
    font-size:11.5px; font-weight:bold; color:#fff; background:${statusWarna};
  }
  .isi{ padding:10px 32px 28px; }
  .baris{
    display:flex; gap:24px; padding:13px 0; border-bottom:1px dashed var(--garis);
  }
  .baris .kol{ flex:1; min-width:0; }
  .baris .l{ font-size:10.5px; letter-spacing:.5px; text-transform:uppercase; color:var(--redup); margin-bottom:3px; }
  .baris .v{ font-size:13.5px; font-weight:600; word-break:break-word; }
  .jumlah{
    margin:22px 0 6px; padding:18px 22px; border-radius:12px;
    background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff;
  }
  .jumlah .l{ font-size:11px; letter-spacing:1px; opacity:.85; text-transform:uppercase; }
  .jumlah .v{ font-size:26px; font-weight:800; margin-top:4px; }
  .terbilang{ font-size:12px; color:var(--redup); font-style:italic; margin:8px 2px 0; }
  .ringkas{
    margin-top:20px; display:grid; grid-template-columns:repeat(3,1fr); gap:12px;
  }
  .ringkas .kotak{ background:#f8fafc; border:1px solid var(--garis); border-radius:10px; padding:12px 14px; }
  .ringkas .kotak .l{ font-size:10.5px; color:var(--redup); text-transform:uppercase; letter-spacing:.5px; }
  .ringkas .kotak .v{ font-size:14px; font-weight:700; margin-top:3px; }
  .footer{
    display:flex; justify-content:space-between; align-items:flex-end;
    margin-top:34px; padding-top:14px; border-top:1px solid var(--garis);
  }
  .footer .catatan{ font-size:11px; color:var(--redup); max-width:380px; line-height:1.6; }
  .footer .ttd{ text-align:center; width:200px; font-size:12px; }
  .footer .ttd .garis{ margin-top:56px; border-top:1px solid #111; padding-top:4px; }
  .cap{
    position:absolute; right:40px; top:150px; width:108px; height:108px; opacity:.1;
    border:4px solid var(--aksen); border-radius:50%; transform:rotate(-18deg);
    display:flex; align-items:center; justify-content:center; text-align:center;
    font-size:11px; font-weight:bold; color:var(--aksen); line-height:1.3; letter-spacing:1px;
  }
  @media print{
    body{ background:#fff; padding:0; } .lembar{ box-shadow:none; border-radius:0; max-width:100%; }
  }
</style></head><body>
<div class="lembar">
  <div class="pita"></div>
  ${lunas ? '<div class="cap">LUNAS<br/>DIBAYAR</div>' : ""}
  <div class="kop">
    <div class="sekolah">
      ${logo ? `<img src="${esc(logo)}" alt="" />` : ""}
      <div>
        <h1>${esc(k.nama_sekolah || "Sekolah")}</h1>
        <p>${[k.alamat_sekolah, k.telp_sekolah, k.email_sekolah].filter(Boolean).map(esc).join(" &nbsp;·&nbsp; ")}</p>
      </div>
    </div>
    <div class="judul">
      <div class="label">Kuitansi</div>
      <h2>Pembayaran</h2>
      <div class="nomor">No. ${esc(k.nomor_kuitansi)}</div>
    </div>
  </div>

  <span class="status">${esc(statusLabel.toUpperCase())}</span>

  <div class="isi">
    <div class="baris">
      <div class="kol"><div class="l">Telah diterima dari</div><div class="v">${esc(k.nama_siswa)}</div></div>
      <div class="kol"><div class="l">NIS</div><div class="v">${esc(k.nis)}</div></div>
      <div class="kol"><div class="l">Kelas</div><div class="v">${esc(k.nama_kelas || "-")}</div></div>
    </div>
    <div class="baris">
      <div class="kol"><div class="l">Untuk pembayaran</div><div class="v">${esc(k.nama_jenis)}</div></div>
      <div class="kol"><div class="l">Tahun ajaran</div><div class="v">${esc(k.nama_tahun)}</div></div>
      <div class="kol"><div class="l">Tanggal bayar</div><div class="v">${esc(formatTanggal(k.tanggal_bayar))}</div></div>
    </div>
    <div class="baris" style="border-bottom:none">
      <div class="kol"><div class="l">Metode pembayaran</div><div class="v">${esc(k.metode)}</div></div>
      <div class="kol" style="flex:2"><div class="l">Keterangan</div><div class="v">${esc(k.keterangan || "-")}</div></div>
    </div>

    <div class="jumlah">
      <div class="l">Jumlah dibayar</div>
      <div class="v">${esc(rupiah(k.jumlah))}</div>
    </div>
    <div class="terbilang">${esc(rupiahTerbilang(k.jumlah))}</div>

    <div class="ringkas">
      <div class="kotak"><div class="l">Total tagihan</div><div class="v">${esc(rupiah(k.total_tagihan))}</div></div>
      <div class="kotak"><div class="l">Terbayar</div><div class="v">${esc(rupiah(k.terbayar))}</div></div>
      <div class="kotak"><div class="l">Sisa tagihan</div><div class="v">${esc(rupiah(k.sisa))}</div></div>
    </div>

    <div class="footer">
      <div class="catatan">
        Kuitansi ini dibuat otomatis oleh sistem dan sah tanpa tanda tangan basah.
        Simpan sebagai bukti pembayaran yang sah.
      </div>
      <div class="ttd">
        Petugas
        <div class="garis">${esc(k.petugas || "-")}</div>
      </div>
    </div>
  </div>
</div>
<script>window.onload=function(){window.print();}</script>
</body></html>`);
    jendela.document.close();
  } catch (err) {
    jendela.close();
    toast("error", pesanError(err, "Gagal memuat kuitansi"));
  }
}

function Pembayaran() {
  const [tab, setTab] = useState("tagihan");

  const [jenisList, setJenisList] = useState([]);
  const [kelasList, setKelasList] = useState([]);
  const [semesterList, setSemesterList] = useState([]);
  const [siswaList, setSiswaList] = useState([]);

  const [kelasId, setKelasId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Modal: { jenis: "tagihan" | "bayar" | "riwayat" | "ubah", item? }
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formTagihan, setFormTagihan] = useState({
    mode: "kelas",
    siswa_id: "",
    jenis_pembayaran_id: "",
    nominal: "",
    keterangan: "",
  });
  const [formBayar, setFormBayar] = useState({
    jumlah: "",
    tanggal: hariIni(),
    metode: "tunai",
    keterangan: "",
  });
  const [formUbah, setFormUbah] = useState({ nominal: "", keterangan: "" });
  const [riwayat, setRiwayat] = useState({ data: [], ringkas: null, loading: false });

  const [jenisForm, setJenisForm] = useState({ id: null, nama: "", nominal: "", keterangan: "" });

  const muatJenis = useCallback(async () => {
    try {
      const res = await api.get("jenis-pembayaran/");
      setJenisList(res.data?.data ?? []);
    } catch (err) {
      setError(pesanError(err, "Gagal memuat jenis pembayaran."));
    }
  }, []);

  useEffect(() => {
    let batal = false;
    const muat = async () => {
      try {
        const [kelasRes, semesterRes] = await Promise.all([
          api.get("ruang-kelas/").then((r) => r.data),
          api.get("semester/").then((r) => r.data),
        ]);
        if (batal) return;

        const unik = new Map();
        (kelasRes?.data ?? []).forEach((k) => {
          if (!unik.has(k.kelas_id)) {
            unik.set(k.kelas_id, { id: k.kelas_id, label: `${k.nama_kelas} - ${k.jurusan}` });
          }
        });
        const kelas = [...unik.values()];
        setKelasList(kelas);
        if (kelas.length) setKelasId(String(kelas[0].id));

        setSemesterList(Array.isArray(semesterRes?.data) ? semesterRes.data : []);
      } catch (err) {
        if (!batal) setError(pesanError(err, "Gagal memuat data awal."));
      }
    };
    muat();
    muatJenis();
    return () => {
      batal = true;
    };
  }, [muatJenis]);

  // Siswa pada kelas terpilih (untuk tagihan satu siswa)
  useEffect(() => {
    if (!kelasId) return;
    let batal = false;
    api
      .get("raport/kelas", { params: { kelas_id: kelasId } })
      .then((res) => {
        if (!batal) setSiswaList(res.data?.data ?? []);
      })
      .catch(() => {
        if (!batal) setSiswaList([]);
      });
    return () => {
      batal = true;
    };
  }, [kelasId]);

  const muatTagihan = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (kelasId) params.kelas_id = kelasId;
      if (semesterId) params.semester_id = semesterId;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get("pembayaran/", { params });
      setItems(res.data?.data ?? []);
    } catch (err) {
      setItems([]);
      setError(pesanError(err, "Gagal mengambil data pembayaran."));
    } finally {
      setLoading(false);
    }
  }, [kelasId, semesterId, statusFilter]);

  useEffect(() => {
    muatTagihan();
  }, [muatTagihan]);

  const ringkasan = useMemo(
    () =>
      items.reduce(
        (acc, i) => ({
          tagihan: acc.tagihan + i.nominal,
          dibayar: acc.dibayar + i.dibayar,
          sisa: acc.sisa + i.sisa,
        }),
        { tagihan: 0, dibayar: 0, sisa: 0 },
      ),
    [items],
  );

  const carianTagihan = useTableSearchPagination(
    items,
    (i, kata) =>
      String(i.nis).toLowerCase().includes(kata) ||
      i.nama_siswa.toLowerCase().includes(kata) ||
      i.nama_jenis.toLowerCase().includes(kata),
    10,
  );

  const dataExcel = useMemo(
    () =>
      items.map((i, n) => ({
        No: n + 1,
        NIS: i.nis,
        Nama: i.nama_siswa,
        Jenis: i.nama_jenis,
        "Tahun Ajaran": i.nama_tahun,
        Tagihan: i.nominal,
        Dibayar: i.dibayar,
        Sisa: i.sisa,
        Status: (STATUS[i.status] ?? [i.status])[0],
      })),
    [items],
  );

  // ---------------------------------------------------------
  // Aksi tagihan
  // ---------------------------------------------------------
  const bukaTagihan = () => {
    setFormTagihan({
      mode: "kelas",
      siswa_id: siswaList[0] ? String(siswaList[0].siswa_id) : "",
      jenis_pembayaran_id: jenisList[0] ? String(jenisList[0].id) : "",
      nominal: "",
      keterangan: "",
    });
    setModal({ jenis: "tagihan" });
  };

  const simpanTagihan = async (e) => {
    e.preventDefault();
    if (!formTagihan.jenis_pembayaran_id) {
      toast("warning", "Pilih jenis pembayaran");
      return;
    }
    const nominal = formTagihan.nominal === "" ? 0 : Number(formTagihan.nominal);
    setSaving(true);
    try {
      if (formTagihan.mode === "kelas") {
        const res = await api.post("pembayaran/kelas", {
          kelas_id: Number(kelasId),
          jenis_pembayaran_id: Number(formTagihan.jenis_pembayaran_id),
          semester_id: semesterId ? Number(semesterId) : 0,
          nominal,
          keterangan: formTagihan.keterangan,
        });
        toast("success", res.data?.message ?? "Tagihan kelas dibuat");
      } else {
        if (!formTagihan.siswa_id) {
          toast("warning", "Pilih siswa");
          setSaving(false);
          return;
        }
        await api.post("pembayaran/", {
          siswa_id: Number(formTagihan.siswa_id),
          jenis_pembayaran_id: Number(formTagihan.jenis_pembayaran_id),
          semester_id: semesterId ? Number(semesterId) : 0,
          nominal,
          keterangan: formTagihan.keterangan,
        });
        toast("success", "Tagihan dibuat");
      }
      setModal(null);
      await muatTagihan();
    } catch (err) {
      toast("error", pesanError(err, "Gagal membuat tagihan"));
    } finally {
      setSaving(false);
    }
  };

  const bukaBayar = (item) => {
    setFormBayar({ jumlah: String(item.sisa), tanggal: hariIni(), metode: "tunai", keterangan: "" });
    setModal({ jenis: "bayar", item });
  };

  const simpanBayar = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post(`pembayaran/${modal.item.id}/bayar`, {
        jumlah: Number(formBayar.jumlah),
        tanggal: formBayar.tanggal,
        metode: formBayar.metode,
        keterangan: formBayar.keterangan,
      });
      const cicilanId = res.data?.data?.id;
      setModal(null);
      await muatTagihan();

      const jawab = await Swal.fire({
        icon: "success",
        title: "Pembayaran dicatat",
        text: res.data?.message,
        showCancelButton: true,
        confirmButtonText: "Cetak kuitansi",
        cancelButtonText: "Tutup",
      });
      if (jawab.isConfirmed && cicilanId) cetakKuitansi(cicilanId);
    } catch (err) {
      toast("error", pesanError(err, "Gagal mencatat pembayaran"));
    } finally {
      setSaving(false);
    }
  };

  const muatRiwayat = useCallback(async (id) => {
    setRiwayat((r) => ({ ...r, loading: true }));
    try {
      const res = await api.get(`pembayaran/${id}/cicilan`);
      setRiwayat({ data: res.data?.data ?? [], ringkas: res.data?.ringkas ?? null, loading: false });
    } catch (err) {
      setRiwayat({ data: [], ringkas: null, loading: false });
      toast("error", pesanError(err, "Gagal memuat riwayat"));
    }
  }, []);

  const bukaRiwayat = (item) => {
    setModal({ jenis: "riwayat", item });
    muatRiwayat(item.id);
  };

  const batalkanBayar = async (cicilan) => {
    const jawab = await Swal.fire({
      icon: "warning",
      title: "Batalkan pembayaran?",
      text: `${cicilan.nomor_kuitansi} sebesar ${rupiah(cicilan.jumlah)} akan dibatalkan.`,
      showCancelButton: true,
      confirmButtonText: "Ya, batalkan",
      cancelButtonText: "Tidak",
    });
    if (!jawab.isConfirmed) return;
    try {
      await api.delete(`pembayaran/cicilan/${cicilan.id}`);
      toast("success", "Pembayaran dibatalkan");
      await muatRiwayat(modal.item.id);
      await muatTagihan();
    } catch (err) {
      toast("error", pesanError(err, "Gagal membatalkan pembayaran"));
    }
  };

  const bukaUbah = (item) => {
    setFormUbah({ nominal: String(item.nominal), keterangan: item.keterangan ?? "" });
    setModal({ jenis: "ubah", item });
  };

  const simpanUbah = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`pembayaran/${modal.item.id}`, {
        nominal: Number(formUbah.nominal),
        keterangan: formUbah.keterangan,
      });
      toast("success", "Tagihan diperbarui");
      setModal(null);
      await muatTagihan();
    } catch (err) {
      toast("error", pesanError(err, "Gagal memperbarui tagihan"));
    } finally {
      setSaving(false);
    }
  };

  const hapusTagihan = async (item) => {
    const jawab = await Swal.fire({
      icon: "warning",
      title: "Hapus tagihan?",
      text: `${item.nama_jenis} - ${item.nama_siswa}`,
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
    });
    if (!jawab.isConfirmed) return;
    try {
      await api.delete(`pembayaran/${item.id}`);
      toast("success", "Tagihan dihapus");
      await muatTagihan();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menghapus tagihan"));
    }
  };

  // ---------------------------------------------------------
  // Jenis pembayaran
  // ---------------------------------------------------------
  const simpanJenis = async (e) => {
    e.preventDefault();
    const body = {
      nama: jenisForm.nama.trim(),
      nominal: Number(jenisForm.nominal),
      keterangan: jenisForm.keterangan,
    };
    if (!body.nama || !(body.nominal > 0)) {
      toast("warning", "Nama dan nominal (lebih dari 0) wajib diisi");
      return;
    }
    setSaving(true);
    try {
      if (jenisForm.id) await api.put(`jenis-pembayaran/${jenisForm.id}`, body);
      else await api.post("jenis-pembayaran/", body);
      toast("success", "Jenis pembayaran disimpan");
      setJenisForm({ id: null, nama: "", nominal: "", keterangan: "" });
      await muatJenis();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menyimpan jenis pembayaran"));
    } finally {
      setSaving(false);
    }
  };

  const hapusJenis = async (j) => {
    const jawab = await Swal.fire({
      icon: "warning",
      title: "Hapus jenis pembayaran?",
      text: j.nama,
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
    });
    if (!jawab.isConfirmed) return;
    try {
      await api.delete(`jenis-pembayaran/${j.id}`);
      toast("success", "Jenis pembayaran dihapus");
      await muatJenis();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menghapus jenis pembayaran"));
    }
  };

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
              <Link to="/home" className="transition hover:text-sky-500">Dashboard</Link>
              <span>/</span>
              <span className="font-medium text-slate-600 dark:text-slate-300">Pembayaran</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Pembayaran</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Buat tagihan per siswa atau per kelas, catat pembayaran (boleh dicicil), dan cetak kuitansi.
            </p>
          </div>

          <div className="mb-4 flex gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 sm:w-fit">
            {[
              ["tagihan", "Tagihan"],
              ["jenis", "Jenis pembayaran"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  tab === id
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
          )}

          {/* ===================== TAGIHAN ===================== */}
          {tab === "tagihan" && (
            <div className="space-y-4">
              <div className={cardClass}>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelClass} htmlFor="pb-kelas">Kelas</label>
                    <select id="pb-kelas" className={inputClass} value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
                      {kelasList.map((k) => (
                        <option key={k.id} value={k.id}>{k.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="pb-semester">Semester / tahun ajaran</label>
                    <select id="pb-semester" className={inputClass} value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
                      <option value="">Semester aktif</option>
                      {semesterList.map((s) => (
                        <option key={s.id} value={s.id}>{s.nama_semester ?? s.nama} {s.nama_tahun ? `(${s.nama_tahun})` : ""}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="pb-status">Status</label>
                    <select id="pb-status" className={inputClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                      <option value="">Semua</option>
                      {Object.entries(STATUS).map(([v, [l]]) => (
                        <option key={v} value={v}>{l}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  ["Total tagihan", ringkasan.tagihan, "text-slate-800 dark:text-white"],
                  ["Sudah dibayar", ringkasan.dibayar, "text-emerald-600"],
                  ["Sisa (tunggakan)", ringkasan.sisa, "text-rose-600"],
                ].map(([label, nilai, warna]) => (
                  <div key={label} className={cardClass}>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                    <p className={`mt-1 text-2xl font-bold ${warna}`}>{rupiah(nilai)}</p>
                  </div>
                ))}
              </div>

              <div className={cardClass}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={bukaTagihan} disabled={jenisList.length === 0} className={btnPrimary}>
                    Buat tagihan
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <SearchInput
                      value={carianTagihan.search}
                      onChange={carianTagihan.setSearch}
                      placeholder="Cari NIS, nama, atau jenis..."
                    />
                    <ExcelExport data={dataExcel} fileName="Data Pembayaran Siswa" />
                  </div>
                </div>
                {jenisList.length === 0 && (
                  <p className="mb-3 text-sm text-amber-600">
                    Tambahkan jenis pembayaran dulu di tab &quot;Jenis pembayaran&quot;.
                  </p>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[960px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="px-3 py-2 font-medium">Siswa</th>
                        <th className="px-3 py-2 font-medium">Jenis</th>
                        <th className="px-3 py-2 font-medium">Tahun</th>
                        <th className="px-3 py-2 text-right font-medium">Tagihan</th>
                        <th className="px-3 py-2 text-right font-medium">Dibayar</th>
                        <th className="px-3 py-2 text-right font-medium">Sisa</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && (
                        <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Memuat...</td></tr>
                      )}
                      {!loading && items.length === 0 && (
                        <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Belum ada tagihan.</td></tr>
                      )}
                      {!loading && items.length > 0 && carianTagihan.items.length === 0 && (
                        <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Tidak ada tagihan yang cocok dengan pencarian.</td></tr>
                      )}
                      {!loading &&
                        carianTagihan.items.map((i) => {
                          const [label, warna] = STATUS[i.status] ?? [i.status, "bg-slate-100 text-slate-600"];
                          return (
                            <tr key={i.id} className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                              <td className="px-3 py-2">
                                <p className="font-medium">{i.nama_siswa}</p>
                                <p className="text-xs text-slate-400">NIS {i.nis}</p>
                              </td>
                              <td className="px-3 py-2">{i.nama_jenis}</td>
                              <td className="px-3 py-2">{i.nama_tahun}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{rupiah(i.nominal)}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{rupiah(i.dibayar)}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{rupiah(i.sisa)}</td>
                              <td className="px-3 py-2">
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${warna}`}>{label}</span>
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {i.sisa > 0 && (
                                    <button type="button" onClick={() => bukaBayar(i)} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-700">Bayar</button>
                                  )}
                                  <button type="button" onClick={() => bukaRiwayat(i)} className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Riwayat</button>
                                  <button type="button" onClick={() => bukaUbah(i)} className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Ubah</button>
                                  {i.dibayar <= 0 && (
                                    <button type="button" onClick={() => hapusTagihan(i)} className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40">Hapus</button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                  <Pager
                    page={carianTagihan.page}
                    totalPages={carianTagihan.totalPages}
                    total={carianTagihan.total}
                    perPage={carianTagihan.perPage}
                    onChange={carianTagihan.setPage}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ===================== JENIS PEMBAYARAN ===================== */}
          {tab === "jenis" && (
            <div className="grid gap-4 lg:grid-cols-3">
              <form onSubmit={simpanJenis} className={`${cardClass} space-y-3 lg:col-span-1`}>
                <h2 className="text-base font-semibold text-slate-800 dark:text-white">
                  {jenisForm.id ? "Ubah jenis pembayaran" : "Tambah jenis pembayaran"}
                </h2>
                <div>
                  <label className={labelClass} htmlFor="jn-nama">Nama</label>
                  <input id="jn-nama" className={inputClass} value={jenisForm.nama} onChange={(e) => setJenisForm((f) => ({ ...f, nama: e.target.value }))} placeholder="Contoh: SPP Januari" />
                </div>
                <div>
                  <label className={labelClass} htmlFor="jn-nominal">Nominal standar</label>
                  <input id="jn-nominal" type="number" min="1" className={inputClass} value={jenisForm.nominal} onChange={(e) => setJenisForm((f) => ({ ...f, nominal: e.target.value }))} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="jn-ket">Keterangan</label>
                  <textarea id="jn-ket" rows={2} className={inputClass} value={jenisForm.keterangan} onChange={(e) => setJenisForm((f) => ({ ...f, keterangan: e.target.value }))} />
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Menyimpan..." : "Simpan"}</button>
                  {jenisForm.id && (
                    <button type="button" onClick={() => setJenisForm({ id: null, nama: "", nominal: "", keterangan: "" })} className={btnGhost}>Batal</button>
                  )}
                </div>
              </form>

              <div className={`${cardClass} overflow-x-auto lg:col-span-2`}>
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="px-3 py-2 font-medium">Nama</th>
                      <th className="px-3 py-2 text-right font-medium">Nominal</th>
                      <th className="px-3 py-2 font-medium">Keterangan</th>
                      <th className="px-3 py-2 font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jenisList.length === 0 && (
                      <tr><td colSpan={4} className="px-3 py-8 text-center text-slate-400">Belum ada jenis pembayaran.</td></tr>
                    )}
                    {jenisList.map((j) => (
                      <tr key={j.id} className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                        <td className="px-3 py-2 font-medium">{j.nama}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{rupiah(j.nominal)}</td>
                        <td className="px-3 py-2">{j.keterangan || "-"}</td>
                        <td className="px-3 py-2">
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => setJenisForm({ id: j.id, nama: j.nama, nominal: String(j.nominal), keterangan: j.keterangan ?? "" })} className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Ubah</button>
                            <button type="button" onClick={() => hapusJenis(j)} className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40">Hapus</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===================== MODAL: BUAT TAGIHAN ===================== */}
      {modal?.jenis === "tagihan" && (
        <Modal judul="Buat tagihan" onClose={() => setModal(null)}>
          <form onSubmit={simpanTagihan} className="space-y-3">
            <div className="flex gap-1 rounded-lg border border-slate-200 p-1 dark:border-slate-700">
              {[
                ["kelas", "Seluruh kelas"],
                ["siswa", "Satu siswa"],
              ].map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setFormTagihan((f) => ({ ...f, mode: v }))}
                  className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    formTagihan.mode === v ? "bg-sky-600 text-white" : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400">
              Kelas: <strong>{kelasList.find((k) => String(k.id) === kelasId)?.label ?? "-"}</strong>
              {formTagihan.mode === "kelas" && " — siswa yang sudah punya tagihan jenis ini dilewati."}
            </p>

            {formTagihan.mode === "siswa" && (
              <div>
                <label className={labelClass} htmlFor="tg-siswa">Siswa</label>
                <select id="tg-siswa" className={inputClass} value={formTagihan.siswa_id} onChange={(e) => setFormTagihan((f) => ({ ...f, siswa_id: e.target.value }))}>
                  {siswaList.map((s) => (
                    <option key={s.siswa_id} value={s.siswa_id}>{s.nama} ({s.nis})</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className={labelClass} htmlFor="tg-jenis">Jenis pembayaran</label>
              <select id="tg-jenis" className={inputClass} value={formTagihan.jenis_pembayaran_id} onChange={(e) => setFormTagihan((f) => ({ ...f, jenis_pembayaran_id: e.target.value }))}>
                {jenisList.map((j) => (
                  <option key={j.id} value={j.id}>{j.nama} ({rupiah(j.nominal)})</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="tg-nominal">Nominal (kosongkan untuk nominal standar)</label>
              <input id="tg-nominal" type="number" min="0" className={inputClass} value={formTagihan.nominal} onChange={(e) => setFormTagihan((f) => ({ ...f, nominal: e.target.value }))} />
            </div>
            <div>
              <label className={labelClass} htmlFor="tg-ket">Keterangan</label>
              <input id="tg-ket" className={inputClass} value={formTagihan.keterangan} onChange={(e) => setFormTagihan((f) => ({ ...f, keterangan: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className={btnGhost}>Batal</button>
              <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Menyimpan..." : "Buat tagihan"}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ===================== MODAL: BAYAR ===================== */}
      {modal?.jenis === "bayar" && (
        <Modal judul="Catat pembayaran" onClose={() => setModal(null)}>
          <form onSubmit={simpanBayar} className="space-y-3">
            <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
              <p className="font-medium text-slate-800 dark:text-white">{modal.item.nama_siswa} — {modal.item.nama_jenis}</p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                Tagihan {rupiah(modal.item.nominal)} • Dibayar {rupiah(modal.item.dibayar)} • <strong>Sisa {rupiah(modal.item.sisa)}</strong>
              </p>
            </div>
            <div>
              <label className={labelClass} htmlFor="by-jumlah">Jumlah dibayar</label>
              <div className="flex gap-2">
                <input id="by-jumlah" type="number" min="1" max={modal.item.sisa} required className={inputClass} value={formBayar.jumlah} onChange={(e) => setFormBayar((f) => ({ ...f, jumlah: e.target.value }))} />
                <button type="button" onClick={() => setFormBayar((f) => ({ ...f, jumlah: String(modal.item.sisa) }))} className={`${btnGhost} whitespace-nowrap`}>Lunasi</button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="by-tanggal">Tanggal bayar</label>
                <input id="by-tanggal" type="date" max={hariIni()} required className={inputClass} value={formBayar.tanggal} onChange={(e) => setFormBayar((f) => ({ ...f, tanggal: e.target.value }))} />
              </div>
              <div>
                <label className={labelClass} htmlFor="by-metode">Metode</label>
                <select id="by-metode" className={inputClass} value={formBayar.metode} onChange={(e) => setFormBayar((f) => ({ ...f, metode: e.target.value }))}>
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="by-ket">Keterangan</label>
              <input id="by-ket" className={inputClass} value={formBayar.keterangan} onChange={(e) => setFormBayar((f) => ({ ...f, keterangan: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className={btnGhost}>Batal</button>
              <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Menyimpan..." : "Simpan pembayaran"}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ===================== MODAL: RIWAYAT ===================== */}
      {modal?.jenis === "riwayat" && (
        <Modal judul={`Riwayat pembayaran — ${modal.item.nama_siswa}`} onClose={() => setModal(null)} lebar="max-w-2xl">
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{modal.item.nama_jenis} ({modal.item.nama_tahun})</p>
          {riwayat.ringkas && (
            <div className="mb-4 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-xs text-slate-400">Tagihan</p><p className="font-semibold">{rupiah(riwayat.ringkas.nominal)}</p></div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-xs text-slate-400">Dibayar</p><p className="font-semibold text-emerald-600">{rupiah(riwayat.ringkas.dibayar)}</p></div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-xs text-slate-400">Sisa</p><p className="font-semibold text-rose-600">{rupiah(riwayat.ringkas.sisa)}</p></div>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-2 py-2 font-medium">Kuitansi</th>
                  <th className="px-2 py-2 font-medium">Tanggal</th>
                  <th className="px-2 py-2 text-right font-medium">Jumlah</th>
                  <th className="px-2 py-2 font-medium">Metode</th>
                  <th className="px-2 py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {riwayat.loading && (
                  <tr><td colSpan={5} className="px-2 py-6 text-center text-slate-400">Memuat...</td></tr>
                )}
                {!riwayat.loading && riwayat.data.length === 0 && (
                  <tr><td colSpan={5} className="px-2 py-6 text-center text-slate-400">Belum ada pembayaran.</td></tr>
                )}
                {riwayat.data.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                    <td className="px-2 py-2 font-medium">{c.nomor_kuitansi}</td>
                    <td className="whitespace-nowrap px-2 py-2">{formatTanggal(c.tanggal_bayar)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{rupiah(c.jumlah)}</td>
                    <td className="px-2 py-2 capitalize">{c.metode}</td>
                    <td className="px-2 py-2">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => cetakKuitansi(c.id)} className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Cetak</button>
                        <button type="button" onClick={() => batalkanBayar(c)} className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40">Batalkan</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: UBAH TAGIHAN ===================== */}
      {modal?.jenis === "ubah" && (
        <Modal judul="Ubah tagihan" onClose={() => setModal(null)}>
          <form onSubmit={simpanUbah} className="space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {modal.item.nama_siswa} — {modal.item.nama_jenis}. Nominal tidak boleh lebih kecil dari yang sudah dibayar ({rupiah(modal.item.dibayar)}).
            </p>
            <div>
              <label className={labelClass} htmlFor="ub-nominal">Nominal tagihan</label>
              <input id="ub-nominal" type="number" min="1" required className={inputClass} value={formUbah.nominal} onChange={(e) => setFormUbah((f) => ({ ...f, nominal: e.target.value }))} />
            </div>
            <div>
              <label className={labelClass} htmlFor="ub-ket">Keterangan</label>
              <input id="ub-ket" className={inputClass} value={formUbah.keterangan} onChange={(e) => setFormUbah((f) => ({ ...f, keterangan: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className={btnGhost}>Batal</button>
              <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </form>
        </Modal>
      )}
    </Main>
  );
}

export default Pembayaran;
