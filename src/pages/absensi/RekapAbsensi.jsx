import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Main from "../../components/Main/Main";
import ExcelExport from "../../components/laporan/excel/ExcelExport";
import api from "../../utils/repositories";

/* =========================================================
   Rekap Absensi
   Endpoint: GET absensi/rekap?kelas_id=&semester_id=&mulai=&selesai=
   Data kelas   : GET ruang-kelas/
   Data semester: GET semester/
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";

const persen = (hadir, total) =>
  total > 0 ? Math.round((hadir / total) * 1000) / 10 : 0;

function RekapAbsensi() {
  const [kelasList, setKelasList] = useState([]);
  const [semesterList, setSemesterList] = useState([]);

  const [kelasId, setKelasId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [mulai, setMulai] = useState("");
  const [selesai, setSelesai] = useState("");
  const [search, setSearch] = useState("");

  const [rekap, setRekap] = useState([]);
  const [namaSemester, setNamaSemester] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ---------------------------------------------------------
  // Data awal: daftar kelas dan semester
  // ---------------------------------------------------------
  useEffect(() => {
    let batal = false;

    const muatAwal = async () => {
      try {
        const [kelasRes, semesterRes] = await Promise.all([
          api.get("ruang-kelas/").then((res) => res.data),
          api.get("semester/").then((res) => res.data),
        ]);
        if (batal) return;

        // Satu kelas bisa muncul lebih dari sekali (beda tahun ajaran), jadi digabung
        const unik = new Map();
        (kelasRes?.data ?? []).forEach((item) => {
          if (!unik.has(item.kelas_id)) {
            unik.set(item.kelas_id, {
              id: item.kelas_id,
              label: `${item.nama_kelas} - ${item.jurusan}`,
            });
          }
        });
        const daftarKelas = [...unik.values()];
        setKelasList(daftarKelas);
        if (daftarKelas.length > 0) setKelasId(String(daftarKelas[0].id));

        const daftarSemester = Array.isArray(semesterRes?.data)
          ? semesterRes.data
          : [];
        setSemesterList(daftarSemester);
        const aktif = daftarSemester.find((s) => s.is_active);
        if (aktif) setSemesterId(String(aktif.id));
      } catch {
        if (!batal) setError("Gagal memuat daftar kelas dan semester.");
      }
    };

    muatAwal();
    return () => {
      batal = true;
    };
  }, []);

  // ---------------------------------------------------------
  // Ambil rekap setiap filter berubah
  // ---------------------------------------------------------
  const muatRekap = useCallback(async () => {
    if (!kelasId) return;

    setLoading(true);
    setError("");
    try {
      const params = { kelas_id: kelasId };
      if (semesterId) params.semester_id = semesterId;
      if (mulai) params.mulai = mulai;
      if (selesai) params.selesai = selesai;

      const res = await api.get("absensi/rekap", { params });
      setRekap(res.data?.data ?? []);
      setNamaSemester(res.data?.nama_semester ?? "");
    } catch (err) {
      setRekap([]);
      setError(
        err?.response?.data?.message ?? "Gagal mengambil rekap absensi.",
      );
    } finally {
      setLoading(false);
    }
  }, [kelasId, semesterId, mulai, selesai]);

  useEffect(() => {
    muatRekap();
  }, [muatRekap]);

  // ---------------------------------------------------------
  // Turunan data
  // ---------------------------------------------------------
  const tampil = useMemo(() => {
    const kata = search.trim().toLowerCase();
    if (!kata) return rekap;
    return rekap.filter(
      (r) =>
        String(r.nama).toLowerCase().includes(kata) ||
        String(r.nis).includes(kata),
    );
  }, [rekap, search]);

  const ringkasan = useMemo(() => {
    const total = rekap.reduce(
      (acc, r) => ({
        hadir: acc.hadir + r.hadir,
        terlambat: acc.terlambat + (r.terlambat ?? 0),
        sakit: acc.sakit + r.sakit,
        izin: acc.izin + r.izin,
        alpa: acc.alpa + r.alpa,
        total: acc.total + r.total,
      }),
      { hadir: 0, terlambat: 0, sakit: 0, izin: 0, alpa: 0, total: 0 },
    );
    return { ...total, siswa: rekap.length };
  }, [rekap]);

  const dataExcel = useMemo(
    () =>
      tampil.map((r, i) => ({
        No: i + 1,
        NIS: r.nis,
        Nama: r.nama,
        Hadir: r.hadir,
        Terlambat: r.terlambat ?? 0,
        Sakit: r.sakit,
        Izin: r.izin,
        Alpa: r.alpa,
        "Total Hari": r.total,
        "Kehadiran (%)": persen(r.hadir, r.total),
      })),
    [tampil],
  );

  const namaKelas =
    kelasList.find((k) => String(k.id) === kelasId)?.label ?? "Kelas";

  const kartu = [
    { label: "Siswa", nilai: ringkasan.siswa, warna: "text-slate-700 dark:text-slate-200" },
    { label: "Hadir", nilai: ringkasan.hadir, warna: "text-emerald-600" },
    { label: "Terlambat", nilai: ringkasan.terlambat, warna: "text-orange-600" },
    { label: "Sakit", nilai: ringkasan.sakit, warna: "text-amber-600" },
    { label: "Izin", nilai: ringkasan.izin, warna: "text-sky-600" },
    { label: "Alpa", nilai: ringkasan.alpa, warna: "text-rose-600" },
  ];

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
              <Link to="/absensi" className="transition hover:text-sky-500">
                Absensi
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Rekap
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Rekap Absensi Siswa
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {namaKelas}
              {namaSemester ? ` - ${namaSemester}` : ""}
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Hari Minggu dan hari libur tidak dihitung. Hadir sudah termasuk yang terlambat.
            </p>
          </div>

          {/* Filter */}
          <div className="mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">
                Kelas
              </span>
              <select
                className={inputClass}
                value={kelasId}
                onChange={(e) => setKelasId(e.target.value)}
              >
                {kelasList.length === 0 && <option value="">Belum ada kelas</option>}
                {kelasList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">
                Semester
              </span>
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

            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">
                Dari tanggal
              </span>
              <input
                type="date"
                className={inputClass}
                value={mulai}
                max={selesai || undefined}
                onChange={(e) => setMulai(e.target.value)}
              />
            </label>

            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">
                Sampai tanggal
              </span>
              <input
                type="date"
                className={inputClass}
                value={selesai}
                min={mulai || undefined}
                onChange={(e) => setSelesai(e.target.value)}
              />
            </label>
          </div>

          {/* Ringkasan */}
          <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {kartu.map((k) => (
              <div
                key={k.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {k.label}
                </p>
                <p className={`mt-1 text-2xl font-bold ${k.warna}`}>{k.nilai}</p>
              </div>
            ))}
          </div>

          {/* Tabel */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                placeholder="Cari nama atau NIS..."
                className={`${inputClass} sm:max-w-xs`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <ExcelExport data={dataExcel} fileName={`Rekap Absensi ${namaKelas}`} />
            </div>

            {error && (
              <p className="m-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-950 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-sky-500 text-white">
                  <tr>
                    <th className="px-4 py-3">No</th>
                    <th className="px-4 py-3">NIS</th>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3 text-center">Hadir</th>
                    <th className="px-4 py-3 text-center">Terlambat</th>
                    <th className="px-4 py-3 text-center">Sakit</th>
                    <th className="px-4 py-3 text-center">Izin</th>
                    <th className="px-4 py-3 text-center">Alpa</th>
                    <th className="px-4 py-3 text-center">Total</th>
                    <th className="px-4 py-3 text-center">Kehadiran</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700 dark:text-slate-200">
                  {loading && (
                    <tr>
                      <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                        Memuat data...
                      </td>
                    </tr>
                  )}

                  {!loading && tampil.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                        Tidak ada data absensi.
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    tampil.map((r, i) => {
                      const p = persen(r.hadir, r.total);
                      return (
                        <tr
                          key={r.nis}
                          className="border-b border-slate-100 hover:bg-sky-50 dark:border-slate-800 dark:hover:bg-slate-800"
                        >
                          <td className="px-4 py-3">{i + 1}</td>
                          <td className="px-4 py-3">{r.nis}</td>
                          <td className="px-4 py-3 font-medium">{r.nama}</td>
                          <td className="px-4 py-3 text-center text-emerald-600">{r.hadir}</td>
                          <td className="px-4 py-3 text-center text-orange-600">{r.terlambat ?? 0}</td>
                          <td className="px-4 py-3 text-center text-amber-600">{r.sakit}</td>
                          <td className="px-4 py-3 text-center text-sky-600">{r.izin}</td>
                          <td className="px-4 py-3 text-center text-rose-600">{r.alpa}</td>
                          <td className="px-4 py-3 text-center">{r.total}</td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                p >= 90
                                  ? "bg-emerald-100 text-emerald-700"
                                  : p >= 75
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {p}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Main>
  );
}

export default RekapAbsensi;
