import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Main from "../../components/Main/Main";
import api from "../../utils/repositories";

/* =========================================================
   Audit login (khusus admin)
   GET audit-login?page=&limit=&tipe=&status=&q=&dari=&sampai=
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";

const LIMIT = 20;

const TIPE_LABEL = { admin: "Guru / Admin", siswa: "Siswa", ppdb: "Calon siswa (PPDB)" };

const formatWaktu = (nilai) => {
  if (!nilai) return "-";
  const d = new Date(nilai);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "medium" });
};

const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;

function AuditLogin() {
  const [filter, setFilter] = useState({ q: "", tipe: "", status: "", dari: "", sampai: "" });
  const [terapkan, setTerapkan] = useState(filter);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [gagal24Jam, setGagal24Jam] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: LIMIT };
      Object.entries(terapkan).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await api.get("audit-login", { params });
      setItems(res.data?.data ?? []);
      setTotal(res.data?.total ?? 0);
      setGagal24Jam(res.data?.gagal_24_jam ?? 0);
    } catch (err) {
      setItems([]);
      setTotal(0);
      setError(pesanError(err, "Gagal memuat audit login."));
    } finally {
      setLoading(false);
    }
  }, [page, terapkan]);

  useEffect(() => {
    muat();
  }, [muat]);

  const cari = (e) => {
    e.preventDefault();
    setPage(1);
    setTerapkan(filter);
  };

  const reset = () => {
    const kosong = { q: "", tipe: "", status: "", dari: "", sampai: "" };
    setFilter(kosong);
    setTerapkan(kosong);
    setPage(1);
  };

  const totalHalaman = Math.max(1, Math.ceil(total / LIMIT));
  const ubah = (kunci) => (e) => setFilter((f) => ({ ...f, [kunci]: e.target.value }));

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
              <Link to="/home" className="transition hover:text-sky-500">
                Dashboard
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600 dark:text-slate-300">Audit Login</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Audit Login</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Riwayat percobaan login guru, siswa, dan calon siswa. Password tidak pernah dicatat.
            </p>
          </div>

          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <div className={cardClass}>
              <p className="text-sm text-slate-500 dark:text-slate-400">Total catatan (sesuai filter)</p>
              <p className="mt-1 text-2xl font-bold text-slate-800 dark:text-white">{total}</p>
            </div>
            <div className={cardClass}>
              <p className="text-sm text-slate-500 dark:text-slate-400">Login gagal 24 jam terakhir</p>
              <p
                className={`mt-1 text-2xl font-bold ${
                  gagal24Jam > 0 ? "text-rose-600" : "text-slate-800 dark:text-white"
                }`}
              >
                {gagal24Jam}
              </p>
            </div>
          </div>

          <form onSubmit={cari} className={`${cardClass} mb-4`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className={labelClass} htmlFor="audit-q">Username</label>
                <input
                  id="audit-q"
                  className={inputClass}
                  value={filter.q}
                  onChange={ubah("q")}
                  placeholder="Cari username"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="audit-tipe">Jenis akun</label>
                <select id="audit-tipe" className={inputClass} value={filter.tipe} onChange={ubah("tipe")}>
                  <option value="">Semua</option>
                  {Object.entries(TIPE_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="audit-status">Hasil</label>
                <select id="audit-status" className={inputClass} value={filter.status} onChange={ubah("status")}>
                  <option value="">Semua</option>
                  <option value="berhasil">Berhasil</option>
                  <option value="gagal">Gagal</option>
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="audit-dari">Dari tanggal</label>
                <input id="audit-dari" type="date" className={inputClass} value={filter.dari} onChange={ubah("dari")} />
              </div>
              <div>
                <label className={labelClass} htmlFor="audit-sampai">Sampai tanggal</label>
                <input id="audit-sampai" type="date" className={inputClass} value={filter.sampai} onChange={ubah("sampai")} />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700"
              >
                Terapkan
              </button>
              <button
                type="button"
                onClick={reset}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Reset
              </button>
            </div>
          </form>

          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className={`${cardClass} overflow-x-auto`}>
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-3 py-2 font-medium">Waktu</th>
                  <th className="px-3 py-2 font-medium">Username</th>
                  <th className="px-3 py-2 font-medium">Jenis akun</th>
                  <th className="px-3 py-2 font-medium">Hasil</th>
                  <th className="px-3 py-2 font-medium">Keterangan</th>
                  <th className="px-3 py-2 font-medium">IP</th>
                  <th className="px-3 py-2 font-medium">Perangkat</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-slate-400">Memuat...</td>
                  </tr>
                )}
                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                      Belum ada catatan login.
                    </td>
                  </tr>
                )}
                {!loading &&
                  items.map((i) => (
                    <tr key={i.id} className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                      <td className="whitespace-nowrap px-3 py-2">{formatWaktu(i.created_at)}</td>
                      <td className="px-3 py-2 font-medium">{i.username || "-"}</td>
                      <td className="px-3 py-2">{TIPE_LABEL[i.tipe] ?? i.tipe}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            i.status === "berhasil"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {i.status === "berhasil" ? "Berhasil" : "Gagal"}
                        </span>
                      </td>
                      <td className="px-3 py-2">{i.keterangan || "-"}</td>
                      <td className="whitespace-nowrap px-3 py-2">{i.ip_address || "-"}</td>
                      <td className="max-w-[260px] truncate px-3 py-2" title={i.user_agent}>
                        {i.user_agent || "-"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
            <span>
              Halaman {page} dari {totalHalaman}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 px-3 py-1.5 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={page >= totalHalaman || loading}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </div>
      </div>
    </Main>
  );
}

export default AuditLogin;
