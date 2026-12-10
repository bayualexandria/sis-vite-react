import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

import Main from "../../components/Main/Main";
import ExcelExport from "../../components/laporan/excel/ExcelExport";
import api from "../../utils/repositories";

/* =========================================================
   Penilaian dan Nilai Siswa
   GET    ruang-kelas/ | semester/ | jenis-penilaian
   GET    penilaian/mapel-saya   (mapel guru yang login, dari Guru Mapel)
   GET    penilaian/?kelas_id&mata_pelajaran_id&semester_id
   POST   penilaian/
   GET    penilaian/:id/nilai
   PUT    penilaian/:id/nilai
   DELETE penilaian/:id
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900";

const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";

const hariIni = () => new Date().toISOString().slice(0, 10);

// Sama dengan aturan di backend (predikatNilai)
const predikat = (nilai) => {
  if (nilai === "" || nilai === null || Number.isNaN(Number(nilai))) return "";
  const n = Number(nilai);
  if (n >= 90) return "A";
  if (n >= 80) return "B";
  if (n >= 70) return "C";
  if (n >= 60) return "D";
  return "E";
};

const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;

function Penilaian() {
  const [kelasList, setKelasList] = useState([]);
  const [mapelList, setMapelList] = useState([]);
  const [semesterList, setSemesterList] = useState([]);
  const [jenisList, setJenisList] = useState([]);

  const [kelasId, setKelasId] = useState("");
  const [mapelId, setMapelId] = useState("");
  const [semesterId, setSemesterId] = useState("");

  const [penilaianList, setPenilaianList] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [rows, setRows] = useState([]);

  const [form, setForm] = useState({
    nama_penilaian: "",
    jenis_penilaian_id: "",
    tanggal: hariIni(),
  });

  const [loadingList, setLoadingList] = useState(false);
  const [loadingNilai, setLoadingNilai] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toast = useCallback(
    (icon, title) =>
      Swal.fire({
        toast: true,
        position: "top-end",
        icon,
        title,
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true,
      }),
    [],
  );

  // ---------------------------------------------------------
  // Data awal
  // ---------------------------------------------------------
  useEffect(() => {
    let batal = false;

    const muat = async () => {
      try {
        const [kelasRes, semesterRes, jenisRes] = await Promise.all([
          api.get("ruang-kelas/").then((r) => r.data),
          api.get("semester/").then((r) => r.data),
          api.get("jenis-penilaian").then((r) => r.data),
        ]);
        if (batal) return;

        const unik = new Map();
        (kelasRes?.data ?? []).forEach((k) => {
          if (!unik.has(k.kelas_id)) {
            unik.set(k.kelas_id, {
              id: k.kelas_id,
              label: `${k.nama_kelas} - ${k.jurusan}`,
            });
          }
        });
        const kelas = [...unik.values()];
        setKelasList(kelas);
        if (kelas.length) setKelasId(String(kelas[0].id));

        const semester = Array.isArray(semesterRes?.data)
          ? semesterRes.data
          : [];
        setSemesterList(semester);
        const aktif = semester.find((s) => s.is_active);
        if (aktif) setSemesterId(String(aktif.id));

        const jenis = Array.isArray(jenisRes?.data) ? jenisRes.data : [];
        setJenisList(jenis);
        if (jenis.length) {
          setForm((f) => ({ ...f, jenis_penilaian_id: String(jenis[0].id) }));
        }
      } catch (err) {
        if (!batal) setError(pesanError(err, "Gagal memuat data awal."));
      }
    };

    muat();
    return () => {
      batal = true;
    };
  }, []);

  // ---------------------------------------------------------
  // Daftar penilaian sesuai filter
  // ---------------------------------------------------------
  // Mapel otomatis dari data Guru Mapel milik guru yang login (bukan dipilih manual)
  useEffect(() => {
    let batal = false;
    const params = {};
    if (semesterId) params.semester_id = semesterId;

    api
      .get("penilaian/mapel-saya", { params })
      .then((res) => {
        if (batal) return;
        const data = res.data?.data ?? [];
        setMapelList(data);
        setMapelId(data[0] ? String(data[0].id) : "");
      })
      .catch((err) => {
        if (batal) return;
        setMapelList([]);
        setMapelId("");
        setError(pesanError(err, "Gagal memuat mata pelajaran Anda."));
      });

    return () => {
      batal = true;
    };
  }, [semesterId]);

  const muatPenilaian = useCallback(async () => {
    if (!kelasId) return;

    setLoadingList(true);
    setError("");
    try {
      const params = { kelas_id: kelasId };
      if (semesterId) params.semester_id = semesterId;
      const res = await api.get("penilaian/", { params });
      setPenilaianList(res.data?.data ?? []);
    } catch (err) {
      setPenilaianList([]);
      setError(pesanError(err, "Gagal mengambil daftar penilaian."));
    } finally {
      setLoadingList(false);
    }
  }, [kelasId, semesterId]);

  useEffect(() => {
    setSelectedId(null);
    setRows([]);
    muatPenilaian();
  }, [muatPenilaian]);

  // ---------------------------------------------------------
  // Nilai siswa untuk penilaian terpilih
  // ---------------------------------------------------------
  const muatNilai = useCallback(async (id) => {
    setSelectedId(id);
    setLoadingNilai(true);
    setError("");
    try {
      const res = await api.get(`penilaian/${id}/nilai`);
      setRows(
        (res.data?.data ?? []).map((r) => ({
          siswa_id: r.siswa_id,
          nis: r.nis,
          nama: r.nama,
          nilai:
            r.nilai === null || r.nilai === undefined ? "" : String(r.nilai),
          catatan: r.catatan ?? "",
        })),
      );
    } catch (err) {
      setRows([]);
      setError(pesanError(err, "Gagal mengambil nilai siswa."));
    } finally {
      setLoadingNilai(false);
    }
  }, []);

  const ubahBaris = (siswaId, field, value) =>
    setRows((prev) =>
      prev.map((r) => (r.siswa_id === siswaId ? { ...r, [field]: value } : r)),
    );

  // ---------------------------------------------------------
  // Aksi
  // ---------------------------------------------------------
  const tambahPenilaian = async (e) => {
    e.preventDefault();
    if (!form.nama_penilaian.trim()) {
      toast("warning", "Nama penilaian wajib diisi");
      return;
    }

    try {
      const res = await api.post("penilaian/", {
        kelas_id: Number(kelasId),
        mata_pelajaran_id: Number(mapelId),
        semester_id: semesterId ? Number(semesterId) : 0,
        jenis_penilaian_id: Number(form.jenis_penilaian_id),
        nama_penilaian: form.nama_penilaian.trim(),
        tanggal: form.tanggal,
      });
      toast("success", res.data?.message ?? "Penilaian dibuat");
      setForm((f) => ({ ...f, nama_penilaian: "" }));
      await muatPenilaian();
      if (res.data?.data?.id) muatNilai(res.data.data.id);
    } catch (err) {
      toast("error", pesanError(err, "Gagal membuat penilaian"));
    }
  };

  const simpanNilai = async () => {
    for (const r of rows) {
      if (r.nilai !== "" && (Number(r.nilai) < 0 || Number(r.nilai) > 100)) {
        toast("warning", `Nilai ${r.nama} harus antara 0 dan 100`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await api.put(`penilaian/${selectedId}/nilai`, {
        nilai: rows.map((r) => ({
          siswa_id: r.siswa_id,
          nilai: r.nilai === "" ? null : Number(r.nilai),
          catatan: r.catatan,
        })),
      });
      toast("success", res.data?.message ?? "Nilai disimpan");
      muatPenilaian();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menyimpan nilai"));
    } finally {
      setSaving(false);
    }
  };

  const hapusPenilaian = async (item) => {
    const konfirmasi = await Swal.fire({
      icon: "warning",
      title: "Hapus penilaian?",
      text: `"${item.nama_penilaian}" beserta semua nilainya akan dihapus.`,
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#e11d48",
    });
    if (!konfirmasi.isConfirmed) return;

    try {
      await api.delete(`penilaian/${item.id}`);
      toast("success", "Penilaian dihapus");
      if (selectedId === item.id) {
        setSelectedId(null);
        setRows([]);
      }
      muatPenilaian();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menghapus penilaian"));
    }
  };

  // ---------------------------------------------------------
  // Turunan
  // ---------------------------------------------------------
  const terpilih = penilaianList.find((p) => p.id === selectedId);

  const statistik = useMemo(() => {
    const terisi = rows
      .filter((r) => r.nilai !== "")
      .map((r) => Number(r.nilai));
    if (terisi.length === 0) {
      return { terisi: 0, rata: "-", maks: "-", min: "-" };
    }
    const total = terisi.reduce((a, b) => a + b, 0);
    return {
      terisi: terisi.length,
      rata: (Math.round((total / terisi.length) * 100) / 100).toString(),
      maks: Math.max(...terisi).toString(),
      min: Math.min(...terisi).toString(),
    };
  }, [rows]);

  const dataExcel = useMemo(
    () =>
      rows.map((r, i) => ({
        No: i + 1,
        NIS: r.nis,
        Nama: r.nama,
        Nilai: r.nilai === "" ? "" : Number(r.nilai),
        Predikat: predikat(r.nilai),
        Catatan: r.catatan,
      })),
    [rows],
  );

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Header */}
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
              <Link to="/home" className="transition hover:text-sky-500">
                Dashboard
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Penilaian
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Penilaian dan Nilai Siswa
            </h1>
          </div>

          {/* Filter */}
          <div
            className={`${cardClass} mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2`}
          >
            <label>
              <span className={labelClass}>Kelas</span>
              <select
                className={inputClass}
                value={kelasId}
                onChange={(e) => setKelasId(e.target.value)}
              >
                {kelasList.length === 0 && (
                  <option value="">Belum ada kelas</option>
                )}
                {kelasList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className={labelClass}>Semester</span>
              <select
                className={inputClass}
                value={semesterId}
                onChange={(e) => setSemesterId(e.target.value)}
              >
                <option value="">Semester aktif</option>
                {semesterList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama_tahun} - {s.nama_semester}
                    {s.is_active ? " (aktif)" : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <p className="mb-6 rounded-lg bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-950 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Kolom kiri: daftar dan tambah penilaian */}
            <div className="space-y-6 xl:col-span-1">
              <form
                onSubmit={tambahPenilaian}
                className={`${cardClass} space-y-3`}
              >
                <h2 className="font-semibold text-slate-800 dark:text-white">
                  Tambah Penilaian
                </h2>

                <label className="block">
                  <span className={labelClass}>Nama penilaian</span>
                  <input
                    className={inputClass}
                    placeholder="Contoh: Ulangan Harian 1"
                    value={form.nama_penilaian}
                    onChange={(e) =>
                      setForm({ ...form, nama_penilaian: e.target.value })
                    }
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className={labelClass}>Jenis</span>
                    <select
                      className={inputClass}
                      value={form.jenis_penilaian_id}
                      onChange={(e) =>
                        setForm({ ...form, jenis_penilaian_id: e.target.value })
                      }
                    >
                      {jenisList.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.kode} - {j.nama}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className={labelClass}>Tanggal</span>
                    <input
                      type="date"
                      className={inputClass}
                      value={form.tanggal}
                      onChange={(e) =>
                        setForm({ ...form, tanggal: e.target.value })
                      }
                    />
                  </label>
                </div>

                {mapelList.length > 1 ? (
                  <label className="block">
                    <span className={labelClass}>Mata pelajaran</span>
                    <select
                      className={inputClass}
                      value={mapelId}
                      onChange={(e) => setMapelId(e.target.value)}
                    >
                      {mapelList.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nama}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : mapelList.length === 1 ? (
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Mata pelajaran:{" "}
                    <span className="font-semibold">{mapelList[0].nama}</span>
                  </p>
                ) : (
                  <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                    Anda belum terdaftar sebagai pengampu mata pelajaran pada
                    tahun ajaran ini. Hubungi admin untuk mengatur Guru Mapel.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!kelasId || !mapelId}
                  className="w-full rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Buat Penilaian
                </button>
              </form>

              <div className={cardClass}>
                <h2 className="mb-3 font-semibold text-slate-800 dark:text-white">
                  Daftar Penilaian
                </h2>

                {loadingList && (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Memuat...
                  </p>
                )}

                {!loadingList && penilaianList.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Belum ada penilaian untuk pilihan ini.
                  </p>
                )}

                <ul className="space-y-2">
                  {penilaianList.map((p) => (
                    <li
                      key={p.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-sm transition ${
                        p.id === selectedId
                          ? "border-sky-400 bg-sky-50 dark:bg-slate-800"
                          : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => muatNilai(p.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                          {p.nama_penilaian}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {p.kode_jenis_penilaian} -{" "}
                          {String(p.tanggal).slice(0, 10)} - {p.jumlah_nilai}{" "}
                          nilai terisi
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => hapusPenilaian(p)}
                        className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950"
                      >
                        Hapus
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Kolom kanan: input nilai */}
            <div className="xl:col-span-2">
              <div className={cardClass}>
                {!terpilih ? (
                  <p className="py-16 text-center text-sm text-slate-400">
                    Pilih penilaian di sebelah kiri untuk mengisi nilai.
                  </p>
                ) : (
                  <>
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
                          {terpilih.nama_penilaian}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {terpilih.nama_mapel} - {terpilih.nama_kelas}{" "}
                          {terpilih.jurusan} - {terpilih.nama_guru}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <ExcelExport
                          data={dataExcel}
                          fileName={`Nilai ${terpilih.nama_mapel} - ${terpilih.nama_penilaian}`}
                        />
                        <button
                          type="button"
                          onClick={simpanNilai}
                          disabled={saving || loadingNilai || rows.length === 0}
                          className="rounded-lg bg-sky-500 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {saving ? "Menyimpan..." : "Simpan Nilai"}
                        </button>
                      </div>
                    </div>

                    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        ["Terisi", `${statistik.terisi}/${rows.length}`],
                        ["Rata-rata", statistik.rata],
                        ["Tertinggi", statistik.maks],
                        ["Terendah", statistik.min],
                      ].map(([label, nilai]) => (
                        <div
                          key={label}
                          className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"
                        >
                          <p className="text-xs uppercase tracking-wide text-slate-400">
                            {label}
                          </p>
                          <p className="text-lg font-bold text-slate-800 dark:text-white">
                            {nilai}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-sky-500 text-white">
                          <tr>
                            <th className="px-3 py-2">No</th>
                            <th className="px-3 py-2">NIS</th>
                            <th className="px-3 py-2">Nama</th>
                            <th className="w-28 px-3 py-2">Nilai</th>
                            <th className="px-3 py-2 text-center">Predikat</th>
                            <th className="px-3 py-2">Catatan</th>
                          </tr>
                        </thead>
                        <tbody className="text-slate-700 dark:text-slate-200">
                          {loadingNilai && (
                            <tr>
                              <td
                                colSpan={6}
                                className="px-3 py-10 text-center text-slate-400"
                              >
                                Memuat data...
                              </td>
                            </tr>
                          )}

                          {!loadingNilai && rows.length === 0 && (
                            <tr>
                              <td
                                colSpan={6}
                                className="px-3 py-10 text-center text-slate-400"
                              >
                                Belum ada siswa aktif di kelas ini.
                              </td>
                            </tr>
                          )}

                          {!loadingNilai &&
                            rows.map((r, i) => (
                              <tr
                                key={r.siswa_id}
                                className="border-b border-slate-100 dark:border-slate-800"
                              >
                                <td className="px-3 py-2">{i + 1}</td>
                                <td className="px-3 py-2">{r.nis}</td>
                                <td className="px-3 py-2 font-medium">
                                  {r.nama}
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    className={inputClass}
                                    value={r.nilai}
                                    onChange={(e) =>
                                      ubahBaris(
                                        r.siswa_id,
                                        "nilai",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </td>
                                <td className="px-3 py-2 text-center font-semibold">
                                  {predikat(r.nilai)}
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="text"
                                    className={inputClass}
                                    value={r.catatan}
                                    onChange={(e) =>
                                      ubahBaris(
                                        r.siswa_id,
                                        "catatan",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Main>
  );
}

export default Penilaian;
