import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Main from "../../components/Main/Main";
import api from "../../utils/repositories";
import { Pager, SearchInput, useTableSearchPagination } from "../../components/table/TableControls";

/* =========================================================
   Pengaturan absensi (khusus admin): jam masuk sekolah dan hari libur
   Hari Minggu dan tanggal di sini tidak ada absensi
   (tidak ada HADIR maupun ALPA).
   GET hari-libur?tahun=, POST hari-libur, DELETE hari-libur/:id
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";

const JENIS_LABEL = {
  nasional: "Libur nasional",
  cuti_bersama: "Cuti bersama",
  libur_sekolah: "Libur sekolah",
};

const potongTanggal = (nilai) => String(nilai ?? "").slice(0, 10);

const formatTanggal = (nilai) => {
  const [y, m, d] = potongTanggal(nilai).split("-").map(Number);
  if (!y || !m || !d) return "-";
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;

function HariLibur() {
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState(null); // { jenis: "ok" | "error", teks }

  const [form, setForm] = useState({
    tanggal: "",
    keterangan: "",
    jenis: "libur_sekolah",
  });
  const [saving, setSaving] = useState(false);

  // Jam masuk sekolah: absen masuk setelah jam ini berstatus Terlambat
  const [jamMasuk, setJamMasuk] = useState("");
  const [savingJam, setSavingJam] = useState(false);

  useEffect(() => {
    api
      .get("absensi/pengaturan")
      .then((res) => setJamMasuk(res.data?.data?.jam_masuk ?? ""))
      .catch(() => {});
  }, []);

  const simpanJam = async (e) => {
    e.preventDefault();
    setSavingJam(true);
    setPesan(null);
    try {
      const res = await api.put("absensi/pengaturan", { jam_masuk: jamMasuk });
      setPesan({ jenis: "ok", teks: res.data?.message ?? "Jam masuk disimpan." });
    } catch (err) {
      setPesan({ jenis: "error", teks: pesanError(err, "Gagal menyimpan jam masuk.") });
    } finally {
      setSavingJam(false);
    }
  };

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("hari-libur", { params: { tahun } });
      setItems(res.data?.data ?? []);
    } catch (err) {
      setItems([]);
      setPesan({
        jenis: "error",
        teks: pesanError(err, "Gagal memuat hari libur."),
      });
    } finally {
      setLoading(false);
    }
  }, [tahun]);

  useEffect(() => {
    muat();
  }, [muat]);

  const tambah = async (e) => {
    e.preventDefault();
    setSaving(true);
    setPesan(null);
    try {
      const res = await api.post("hari-libur", form);
      setPesan({ jenis: "ok", teks: res.data?.message ?? "Hari libur ditambahkan." });
      setForm((f) => ({ ...f, tanggal: "", keterangan: "" }));
      // Pindah ke tahun tanggal yang baru ditambahkan agar langsung terlihat.
      const tahunBaru = Number(potongTanggal(form.tanggal).slice(0, 4));
      if (tahunBaru && tahunBaru !== tahun) {
        setTahun(tahunBaru);
      } else {
        await muat();
      }
    } catch (err) {
      setPesan({ jenis: "error", teks: pesanError(err, "Gagal menambah hari libur.") });
    } finally {
      setSaving(false);
    }
  };

  const carian = useTableSearchPagination(
    items,
    (item, kata) => item.keterangan.toLowerCase().includes(kata),
    10,
  );

  const hapus = async (item) => {
    if (!window.confirm(`Hapus hari libur "${item.keterangan}"?`)) return;
    setPesan(null);
    try {
      const res = await api.delete(`hari-libur/${item.id}`);
      setPesan({ jenis: "ok", teks: res.data?.message ?? "Hari libur dihapus." });
      await muat();
    } catch (err) {
      setPesan({ jenis: "error", teks: pesanError(err, "Gagal menghapus hari libur.") });
    }
  };

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
              <Link to="/home" className="transition hover:text-sky-500">
                Dashboard
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Pengaturan Absensi
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Pengaturan Absensi
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pada hari Minggu dan tanggal di bawah ini tidak ada absensi:
              pemindaian ditolak, ALPA tidak dibuat, dan rekap tidak
              menghitungnya. Libur nasional 2026 dan 2027 sudah terisi; tambahkan
              cuti bersama atau libur sekolah sesuai kalender sekolah.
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

          <form onSubmit={simpanJam} className={`${cardClass} mb-4`}>
            <h2 className="mb-1 text-base font-semibold text-slate-800 dark:text-white">
              Jam masuk sekolah
            </h2>
            <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
              Siswa yang absen masuk setelah jam ini berstatus Terlambat.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className={labelClass} htmlFor="jam-masuk">
                  Jam masuk
                </label>
                <input
                  id="jam-masuk"
                  type="time"
                  required
                  className={inputClass}
                  value={jamMasuk}
                  onChange={(e) => setJamMasuk(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={savingJam}
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingJam ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>

          <form onSubmit={tambah} className={`${cardClass} mb-4`}>
            <h2 className="mb-4 text-base font-semibold text-slate-800 dark:text-white">
              Tambah hari libur
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="hl-tanggal">
                  Tanggal
                </label>
                <input
                  id="hl-tanggal"
                  type="date"
                  required
                  className={inputClass}
                  value={form.tanggal}
                  onChange={(e) => setForm((f) => ({ ...f, tanggal: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="hl-jenis">
                  Jenis
                </label>
                <select
                  id="hl-jenis"
                  className={inputClass}
                  value={form.jenis}
                  onChange={(e) => setForm((f) => ({ ...f, jenis: e.target.value }))}
                >
                  {Object.entries(JENIS_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="hl-ket">
                  Keterangan
                </label>
                <input
                  id="hl-ket"
                  required
                  maxLength={150}
                  className={inputClass}
                  value={form.keterangan}
                  onChange={(e) => setForm((f) => ({ ...f, keterangan: e.target.value }))}
                  placeholder="Contoh: Libur semester"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="mt-4 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Tambah"}
            </button>
          </form>

          <div className={cardClass}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-800 dark:text-white">
                Daftar hari libur {tahun}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                  value={carian.search}
                  onChange={carian.setSearch}
                  placeholder="Cari keterangan..."
                />
                <button
                  type="button"
                  onClick={() => setTahun((t) => t - 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  &lt;
                </button>
                <span className="w-12 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {tahun}
                </span>
                <button
                  type="button"
                  onClick={() => setTahun((t) => t + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  &gt;
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-3 py-2 font-medium">Tanggal</th>
                    <th className="px-3 py-2 font-medium">Keterangan</th>
                    <th className="px-3 py-2 font-medium">Jenis</th>
                    <th className="px-3 py-2 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-slate-400">
                        Memuat...
                      </td>
                    </tr>
                  )}
                  {!loading && items.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-slate-400">
                        Belum ada hari libur pada tahun {tahun}.
                      </td>
                    </tr>
                  )}
                  {!loading && items.length > 0 && carian.items.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-slate-400">
                        Tidak ada hari libur yang cocok dengan pencarian.
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    carian.items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200"
                      >
                        <td className="whitespace-nowrap px-3 py-2">
                          {formatTanggal(item.tanggal)}
                        </td>
                        <td className="px-3 py-2">{item.keterangan}</td>
                        <td className="px-3 py-2">
                          {JENIS_LABEL[item.jenis] ?? item.jenis}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => hapus(item)}
                            className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              <Pager
                page={carian.page}
                totalPages={carian.totalPages}
                total={carian.total}
                perPage={carian.perPage}
                onChange={carian.setPage}
              />
            </div>
          </div>
        </div>
      </div>
    </Main>
  );
}

export default HariLibur;
