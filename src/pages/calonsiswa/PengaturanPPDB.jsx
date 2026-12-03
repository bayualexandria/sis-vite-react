import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Main from "../../components/Main/Main";
import api from "../../utils/repositories";

/* =========================================================
   Pengaturan jadwal PPDB (khusus admin)
   GET ppdb/pengaturan, PUT siswa-ppdb/pengaturan
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";
const hintClass = "mt-1 text-xs text-slate-400 dark:text-slate-500";

const KOSONG = {
  tahun_ajaran: "",
  pendaftaran_mulai: "",
  pendaftaran_selesai: "",
  tanggal_tes: "",
  jam_tes: "",
  lokasi_tes: "",
  tanggal_pengumuman: "",
  batas_lapor_diri: "",
};

function PengaturanPPDB() {
  const [form, setForm] = useState(KOSONG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pesan, setPesan] = useState(null); // { jenis: "ok" | "error", teks }

  useEffect(() => {
    let batal = false;
    api
      .get("ppdb/pengaturan")
      .then((res) => {
        if (!batal) setForm({ ...KOSONG, ...(res.data?.data ?? {}) });
      })
      .catch(() => {
        if (!batal) {
          setPesan({ jenis: "error", teks: "Gagal memuat pengaturan PPDB." });
        }
      })
      .finally(() => {
        if (!batal) setLoading(false);
      });
    return () => {
      batal = true;
    };
  }, []);

  const ubah = (kunci) => (e) =>
    setForm((f) => ({ ...f, [kunci]: e.target.value }));

  const simpan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setPesan(null);
    try {
      const res = await api.put("siswa-ppdb/pengaturan", {
        tahun_ajaran: form.tahun_ajaran,
        pendaftaran_mulai: form.pendaftaran_mulai,
        pendaftaran_selesai: form.pendaftaran_selesai,
        tanggal_tes: form.tanggal_tes,
        jam_tes: form.jam_tes,
        lokasi_tes: form.lokasi_tes,
        tanggal_pengumuman: form.tanggal_pengumuman,
        batas_lapor_diri: form.batas_lapor_diri,
      });
      setPesan({
        jenis: "ok",
        teks: res.data?.message ?? "Pengaturan PPDB berhasil disimpan",
      });
    } catch (err) {
      setPesan({
        jenis: "error",
        teks: err?.response?.data?.message ?? "Gagal menyimpan pengaturan PPDB.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
              <Link to="/home" className="transition hover:text-sky-500">
                Dashboard
              </Link>
              <span>/</span>
              <Link to="/siswa-ppdb" className="transition hover:text-sky-500">
                Siswa PPDB
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Jadwal PPDB
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Jadwal PPDB
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Tanggal di sini tampil di website PPDB, dashboard, dan kartu
              peserta. Kosongkan tanggal yang belum ditentukan.
            </p>
          </div>

          {pesan && (
            <div
              className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
                pesan.jenis === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {pesan.teks}
            </div>
          )}

          <form onSubmit={simpan} className="space-y-4">
            <div className={cardClass}>
              <h2 className="mb-4 text-base font-semibold text-slate-800 dark:text-white">
                Pendaftaran
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="tahun_ajaran">
                    Tahun ajaran
                  </label>
                  <input
                    id="tahun_ajaran"
                    className={inputClass}
                    value={form.tahun_ajaran}
                    onChange={ubah("tahun_ajaran")}
                    placeholder="2026/2027"
                    maxLength={20}
                    required
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="pendaftaran_mulai">
                    Pendaftaran dibuka
                  </label>
                  <input
                    id="pendaftaran_mulai"
                    type="date"
                    className={inputClass}
                    value={form.pendaftaran_mulai}
                    onChange={ubah("pendaftaran_mulai")}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="pendaftaran_selesai">
                    Pendaftaran ditutup
                  </label>
                  <input
                    id="pendaftaran_selesai"
                    type="date"
                    className={inputClass}
                    value={form.pendaftaran_selesai}
                    onChange={ubah("pendaftaran_selesai")}
                    disabled={loading}
                  />
                </div>
              </div>
              <p className={hintClass}>
                Di luar rentang ini, pembuatan akun dan pengisian formulir
                ditolak. Jika dikosongkan, pendaftaran tidak dibatasi.
              </p>
            </div>

            <div className={cardClass}>
              <h2 className="mb-4 text-base font-semibold text-slate-800 dark:text-white">
                Tes dan pengumuman
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="tanggal_tes">
                    Tanggal tes
                  </label>
                  <input
                    id="tanggal_tes"
                    type="date"
                    className={inputClass}
                    value={form.tanggal_tes}
                    onChange={ubah("tanggal_tes")}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="jam_tes">
                    Jam tes
                  </label>
                  <input
                    id="jam_tes"
                    type="time"
                    className={inputClass}
                    value={form.jam_tes}
                    onChange={ubah("jam_tes")}
                    disabled={loading}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="lokasi_tes">
                    Lokasi atau ruang tes
                  </label>
                  <input
                    id="lokasi_tes"
                    className={inputClass}
                    value={form.lokasi_tes}
                    onChange={ubah("lokasi_tes")}
                    placeholder="Contoh: Ruang Lab Komputer 1"
                    maxLength={255}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="tanggal_pengumuman">
                    Tanggal pengumuman
                  </label>
                  <input
                    id="tanggal_pengumuman"
                    type="date"
                    className={inputClass}
                    value={form.tanggal_pengumuman}
                    onChange={ubah("tanggal_pengumuman")}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="batas_lapor_diri">
                    Batas lapor diri
                  </label>
                  <input
                    id="batas_lapor_diri"
                    type="date"
                    className={inputClass}
                    value={form.batas_lapor_diri}
                    onChange={ubah("batas_lapor_diri")}
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving || loading}
                className="rounded-lg bg-sky-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan jadwal"}
              </button>
              <Link
                to="/siswa-ppdb"
                className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Kembali
              </Link>
            </div>
          </form>
        </div>
      </div>
    </Main>
  );
}

export default PengaturanPPDB;
