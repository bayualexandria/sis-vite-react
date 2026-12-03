import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";

import Main from "../../components/Main/Main";
import ExcelExport from "../../components/laporan/excel/ExcelExport";
import api from "../../utils/repositories";
import repo from "../../utils/repo";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-500/20";
const cardClass =
  "rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

const hariIni = () => new Date().toISOString().slice(0, 10);
const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;

const bacaLocal = (key) => {
  const raw = localStorage.getItem(key) ?? "";
  try {
    return String(JSON.parse(raw));
  } catch {
    return raw;
  }
};

const predikatBadgeClass = (predikat) => {
  switch (String(predikat || "").toUpperCase()) {
    case "A":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-950/70 dark:text-emerald-300";
    case "B":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20 dark:bg-sky-950/70 dark:text-sky-300";
    case "C":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-950/70 dark:text-amber-300";
    case "D":
    case "E":
      return "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20 dark:bg-rose-950/70 dark:text-rose-300";
    default:
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-300/60 dark:bg-slate-800 dark:text-slate-300";
  }
};

const resolveUrlMedia = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const base = String(repo || "").replace(/\/+$/, "");
  const cleanPath = String(path).replace(/^\/+/, "");
  return `${base}/${cleanPath}`;
};

const ambilNamaGuru = (item) => {
  if (!item) return "";
  if (typeof item === "string") return item.trim();
  return String(
    item.nama ??
      item.nama_guru ??
      item.nama_lengkap ??
      item.full_name ??
      item.guru?.nama ??
      item.guru?.nama_guru ??
      "",
  ).trim();
};

const ambilNipGuru = (item) => {
  if (!item || typeof item !== "object") return "";
  return String(
    item.nip ??
      item.nip_guru ??
      item.nip_kepala_sekolah ??
      item.no_nip ??
      item.guru?.nip ??
      item.guru?.nip_guru ??
      "",
  ).trim();
};

const kumpulkanTeksJabatan = (g) => {
  if (!g || typeof g !== "object") return "";
  const kandidat = [
    g.jabatan,
    g.nama_jabatan,
    g.posisi,
    g.role,
    g.status,
    g.status_guru,
    g.status_guru?.nama,
    g.status_guru?.status,
    g.status_guru?.nama_status,
    g.keterangan,
    g.nip_keterangan,
  ];
  return kandidat
    .filter((v) => v !== null && v !== undefined && typeof v !== "object")
    .concat(
      typeof g.status_guru === "object" && g.status_guru
        ? Object.values(g.status_guru)
        : [],
    )
    .filter((v) => typeof v === "string" || typeof v === "number")
    .join(" ")
    .toLowerCase();
};

function Raport() {
  const role = Number(bacaLocal("id_user"));

  const [profilSekolah, setProfilSekolah] = useState(null);
  const [guruList, setGuruList] = useState([]);
  const [ruangKelasRaw, setRuangKelasRaw] = useState([]);
  const [kelasList, setKelasList] = useState([]);
  const [semesterList, setSemesterList] = useState([]);
  const [kelasId, setKelasId] = useState("");
  const [semesterId, setSemesterId] = useState("");

  const [ringkasan, setRingkasan] = useState([]);
  const [namaSemester, setNamaSemester] = useState("");
  const [detail, setDetail] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState("");

  const [catatanForm, setCatatanForm] = useState({
    tanggal: hariIni(),
    kategori: "",
    catatan: "",
  });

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

  useEffect(() => {
    let batal = false;

    const muat = async () => {
      try {
        const urlKelas =
          role === 2
            ? `ruang-kelas/guru/${encodeURIComponent(bacaLocal("username"))}`
            : "ruang-kelas/";

        const [profilRes, guruRes, kelasRes, semesterRes] = await Promise.all([
          axios
            .get(`${repo}api/profile-sekolah`)
            .then((r) => r.data)
            .catch(() => null),
          api
            .get("guru/")
            .then((r) => r.data)
            .catch(() => ({ data: [] })),
          api.get(urlKelas).then((r) => r.data),
          api.get("semester/").then((r) => r.data),
        ]);
        if (batal) return;

        if (profilRes) {
          const dataProfil = Array.isArray(profilRes?.data)
            ? profilRes.data[0]
            : (profilRes?.data ?? profilRes);
          setProfilSekolah(dataProfil ?? null);
        }

        const daftarGuru = Array.isArray(guruRes?.data)
          ? guruRes.data
          : Array.isArray(guruRes?.guru)
            ? guruRes.guru
            : Array.isArray(guruRes)
              ? guruRes
              : [];
        setGuruList(daftarGuru);

        const rawKelas = Array.isArray(kelasRes?.data)
          ? kelasRes.data
          : Array.isArray(kelasRes)
            ? kelasRes
            : [];
        setRuangKelasRaw(rawKelas);

        const unik = new Map();
        rawKelas.forEach((k) => {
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
      } catch (err) {
        if (!batal) setError(pesanError(err, "Gagal memuat data awal."));
      }
    };

    muat();
    return () => {
      batal = true;
    };
  }, [role]);

  const paramsKelas = useCallback(() => {
    const p = { kelas_id: kelasId };
    if (semesterId) p.semester_id = semesterId;
    return p;
  }, [kelasId, semesterId]);

  const muatRingkasan = useCallback(async () => {
    if (!kelasId) return;
    setLoading(true);
    setError("");
    setDetail(null);
    try {
      const res = await api.get("raport/kelas", { params: paramsKelas() });
      setRingkasan(res.data?.data ?? []);
      setNamaSemester(res.data?.nama_semester ?? "");
    } catch (err) {
      setRingkasan([]);
      setError(pesanError(err, "Gagal mengambil raport kelas."));
    } finally {
      setLoading(false);
    }
  }, [kelasId, paramsKelas]);

  useEffect(() => {
    muatRingkasan();
  }, [muatRingkasan]);

  const muatDetail = useCallback(
    async (siswaId) => {
      setLoadingDetail(true);
      setError("");
      try {
        const res = await api.get(`raport/siswa/${siswaId}`, {
          params: paramsKelas(),
        });
        setDetail(res.data?.data ?? null);
      } catch (err) {
        setDetail(null);
        setError(pesanError(err, "Gagal mengambil raport siswa."));
      } finally {
        setLoadingDetail(false);
      }
    },
    [paramsKelas],
  );

  const tambahCatatan = async (e) => {
    e.preventDefault();
    if (!catatanForm.catatan.trim()) {
      toast("warning", "Isi catatan wajib diisi");
      return;
    }
    try {
      await api.post("catatan", {
        siswa_id: detail.siswa_id,
        semester_id: detail.semester_id,
        tanggal: catatanForm.tanggal,
        kategori: catatanForm.kategori.trim(),
        catatan: catatanForm.catatan.trim(),
      });
      toast("success", "Catatan ditambahkan");
      setCatatanForm({ tanggal: hariIni(), kategori: "", catatan: "" });
      muatDetail(detail.siswa_id);
    } catch (err) {
      toast("error", pesanError(err, "Gagal menambah catatan"));
    }
  };

  const hapusCatatan = async (id) => {
    const konfirmasi = await Swal.fire({
      icon: "warning",
      title: "Hapus catatan?",
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#e11d48",
    });
    if (!konfirmasi.isConfirmed) return;

    try {
      await api.delete(`catatan/${id}`);
      toast("success", "Catatan dihapus");
      muatDetail(detail.siswa_id);
    } catch (err) {
      toast("error", pesanError(err, "Gagal menghapus catatan"));
    }
  };

  const namaSekolah =
    profilSekolah?.nama_sekolah ||
    profilSekolah?.nama ||
    "LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPORT)";

  const alamatSekolah =
    profilSekolah?.alamat || profilSekolah?.alamat_sekolah || "";

  const logoSekolah = resolveUrlMedia(
    profilSekolah?.logo || profilSekolah?.logo_sekolah || "",
  );

  const infoKepalaSekolah = useMemo(() => {
    const dariServer = detail?.penandatangan?.kepala_sekolah;
    if (dariServer?.nama) {
      return { nama: dariServer.nama, nip: dariServer.nip ?? "" };
    }
    const dariProfil =
      profilSekolah?.kepala_sekolah ||
      profilSekolah?.nama_kepala_sekolah ||
      profilSekolah?.kepsek;
    const nipProfil = String(
      profilSekolah?.nip_kepala_sekolah ?? profilSekolah?.nip_kepsek ?? "",
    ).trim();

    const kepsek = guruList.find((g) => {
      const info = kumpulkanTeksJabatan(g);
      return (
        info.includes("kepala sekolah") ||
        info.includes("kepsek") ||
        info.includes("headmaster")
      );
    });

    const nama =
      ambilNamaGuru(dariProfil) || (kepsek ? ambilNamaGuru(kepsek) : "");
    const nip = nipProfil || (kepsek ? ambilNipGuru(kepsek) : "");
    return { nama, nip };
  }, [detail, profilSekolah, guruList]);

  const infoWaliKelas = useMemo(() => {
    const waliServer = detail?.penandatangan?.wali_kelas;
    if (waliServer?.nama) {
      return { nama: waliServer.nama, nip: waliServer.nip ?? "" };
    }

    const targetKelasId = detail?.kelas_id ?? kelasId;

    const dariDetail =
      detail?.wali_kelas || detail?.nama_wali_kelas || detail?.waliKelas;
    const nipDetail = String(
      detail?.nip_wali_kelas ?? detail?.wali_kelas?.nip ?? "",
    ).trim();

    if (dariDetail) {
      const nama = ambilNamaGuru(dariDetail);
      if (nama) {
        const cocokGuru = guruList.find(
          (g) => ambilNamaGuru(g).toLowerCase() === nama.toLowerCase(),
        );
        return {
          nama,
          nip: nipDetail || (cocokGuru ? ambilNipGuru(cocokGuru) : ""),
        };
      }
    }

    const cocokKelas = ruangKelasRaw.find(
      (rk) => String(rk.kelas_id ?? rk.id) === String(targetKelasId),
    );
    if (cocokKelas) {
      const langsung =
        cocokKelas.nama_wali_kelas ||
        cocokKelas.wali_kelas_nama ||
        cocokKelas.wali_kelas ||
        cocokKelas.waliKelas ||
        cocokKelas.guru;
      const nipKelas = String(
        cocokKelas.nip_wali_kelas ??
          cocokKelas.wali_kelas?.nip ??
          cocokKelas.guru?.nip ??
          "",
      ).trim();

      if (langsung) {
        const namaLangsung = ambilNamaGuru(langsung);
        if (namaLangsung) {
          const cocokGuru = guruList.find(
            (g) =>
              ambilNamaGuru(g).toLowerCase() === namaLangsung.toLowerCase(),
          );
          return {
            nama: namaLangsung,
            nip: nipKelas || (cocokGuru ? ambilNipGuru(cocokGuru) : ""),
          };
        }
      }

      const waliId =
        cocokKelas.wali_kelas_id ??
        cocokKelas.waliKelasId ??
        cocokKelas.guru_id ??
        cocokKelas.id_guru ??
        cocokKelas.guru?.id;
      if (waliId != null) {
        const guruWali = guruList.find(
          (g) => String(g.id ?? g.guru_id ?? g.id_guru) === String(waliId),
        );
        if (guruWali) {
          const namaGuruWali = ambilNamaGuru(guruWali);
          if (namaGuruWali) {
            return {
              nama: namaGuruWali,
              nip: nipKelas || ambilNipGuru(guruWali),
            };
          }
        }
      }

      if (cocokKelas.nama_guru) {
        const namaGuruKelas = String(cocokKelas.nama_guru).trim();
        const cocokGuru = guruList.find(
          (g) => ambilNamaGuru(g).toLowerCase() === namaGuruKelas.toLowerCase(),
        );
        return {
          nama: namaGuruKelas,
          nip: nipKelas || (cocokGuru ? ambilNipGuru(cocokGuru) : ""),
        };
      }
    }

    const catatanPertama = detail?.catatan?.[0];
    if (catatanPertama?.nama_guru) {
      const namaCatatan = String(catatanPertama.nama_guru).trim();
      const cocokGuru = guruList.find(
        (g) => ambilNamaGuru(g).toLowerCase() === namaCatatan.toLowerCase(),
      );
      return {
        nama: namaCatatan,
        nip: cocokGuru ? ambilNipGuru(cocokGuru) : "",
      };
    }

    return { nama: "", nip: "" };
  }, [detail, ruangKelasRaw, kelasId, guruList]);

  const namaKelas =
    kelasList.find((k) => String(k.id) === kelasId)?.label ?? "Kelas";

  const kodeJenis = useMemo(() => {
    const set = new Set();
    (detail?.mapel ?? []).forEach((m) =>
      Object.keys(m.per_jenis ?? {}).forEach((k) => set.add(k)),
    );
    return [...set].sort();
  }, [detail]);

  const dataExcel = useMemo(
    () =>
      ringkasan.map((r) => ({
        Peringkat: r.peringkat,
        NIS: r.nis,
        Nama: r.nama,
        "Jumlah Mapel": r.jumlah_mapel,
        "Rata-rata": r.rata_rata,
        Predikat: r.predikat,
      })),
    [ringkasan],
  );

  const kehadiranTotal = detail
    ? detail.kehadiran.hadir +
      detail.kehadiran.sakit +
      detail.kehadiran.izin +
      detail.kehadiran.alpa
    : 0;

  const persentaseHadir =
    detail && kehadiranTotal > 0
      ? ((detail.kehadiran.hadir / kehadiranTotal) * 100).toFixed(1)
      : null;

  return (
    <Main>
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 15mm;
          }
          html, body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          header, nav, footer, aside {
            display: none !important;
          }
        }
      `}</style>

      <div className="min-h-screen bg-slate-100/90 pt-[76px] dark:bg-slate-950 lg:ml-64 print:m-0 print:min-h-0 print:bg-white print:p-0">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:max-w-none print:p-0">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between print:hidden">
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400 dark:text-slate-500">
                <Link to="/home" className="transition hover:text-sky-600">
                  Dashboard
                </Link>
                <span>/</span>
                <span className="text-slate-600 dark:text-slate-300">
                  Raport
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Raport &amp; Capaian Akademik
              </h1>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {profilSekolah?.nama_sekolah
                  ? `${profilSekolah.nama_sekolah} • `
                  : ""}
                {namaKelas}
                {namaSemester ? ` • ${namaSemester}` : ""}
              </p>
            </div>
          </div>

          <div
            className={`${cardClass} mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 print:hidden`}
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
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300 print:hidden">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 print:block">
            <div className={`${cardClass} xl:col-span-4 print:hidden`}>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Peringkat Kelas
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Klik siswa untuk membuka lembar raport
                  </p>
                </div>
                <ExcelExport
                  data={dataExcel}
                  fileName={`Raport ${namaKelas}`}
                />
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full min-w-[360px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 text-center">#</th>
                      <th className="px-3 py-2.5">Siswa</th>
                      <th className="px-3 py-2.5 text-center">Rata-rata</th>
                      <th className="px-3 py-2.5 text-center">Predikat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800 dark:text-slate-200">
                    {loading && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-12 text-center text-slate-400"
                        >
                          Memuat data peringkat...
                        </td>
                      </tr>
                    )}
                    {!loading && ringkasan.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-12 text-center text-slate-400"
                        >
                          Belum ada siswa atau nilai.
                        </td>
                      </tr>
                    )}
                    {!loading &&
                      ringkasan.map((r) => {
                        const aktif = detail?.siswa_id === r.siswa_id;
                        return (
                          <tr
                            key={r.siswa_id}
                            onClick={() => muatDetail(r.siswa_id)}
                            className={`cursor-pointer transition ${
                              aktif
                                ? "bg-sky-50/90 dark:bg-sky-950/40"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            }`}
                          >
                            <td className="px-3 py-2.5 text-center font-semibold tabular-nums">
                              <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                                  r.peringkat <= 3
                                    ? "bg-sky-600 text-white"
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                              >
                                {r.peringkat}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {r.nama}
                              </div>
                              <div className="text-xs tabular-nums text-slate-400">
                                NIS {r.nis}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-center font-semibold tabular-nums">
                              {r.jumlah_mapel > 0 ? r.rata_rata : "-"}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              {r.predikat ? (
                                <span
                                  className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${predikatBadgeClass(r.predikat)}`}
                                >
                                  {r.predikat}
                                </span>
                              ) : (
                                "-"
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="xl:col-span-8 print:w-full">
              <div
                className={`${cardClass} print:rounded-none print:border-0 print:p-0 print:shadow-none`}
              >
                {loadingDetail && (
                  <p className="py-20 text-center text-sm text-slate-400">
                    Memuat detail raport...
                  </p>
                )}

                {!loadingDetail && !detail && (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      Pilih salah satu siswa pada tabel peringkat untuk melihat
                      dan mencetak raport.
                    </p>
                  </div>
                )}

                {!loadingDetail && detail && (
                  <article className="space-y-6 print:space-y-4">
                    <div className="border-b-2 border-slate-900 pb-3 dark:border-slate-700">
                      <div className="flex items-center justify-center gap-3 text-center">
                        {logoSekolah && (
                          <img
                            src={logoSekolah}
                            alt={namaSekolah}
                            className="h-12 w-12 object-contain"
                          />
                        )}
                        <div>
                          <h2 className="text-lg font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                            {namaSekolah}
                          </h2>
                          {alamatSekolah && (
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {alamatSekolah}
                            </p>
                          )}
                          <p className="mt-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPORT) • Tahun
                            Pelajaran / Semester:{" "}
                            {detail.nama_semester || namaSemester || "-"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between print:border-slate-300 print:pb-3">
                      <div>
                        <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-950/70 dark:text-sky-300 print:hidden">
                          Lembar Raport Siswa
                        </span>
                        <h3 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white print:mt-0 print:text-lg">
                          {detail.nama}
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 print:text-slate-700">
                          <span>
                            <strong className="font-semibold text-slate-700 dark:text-slate-200 print:text-slate-900">
                              NIS:
                            </strong>{" "}
                            <span className="tabular-nums">{detail.nis}</span>
                          </span>
                          <span>
                            <strong className="font-semibold text-slate-700 dark:text-slate-200 print:text-slate-900">
                              Kelas:
                            </strong>{" "}
                            {namaKelas}
                          </span>
                          <span>
                            <strong className="font-semibold text-slate-700 dark:text-slate-200 print:text-slate-900">
                              Semester:
                            </strong>{" "}
                            {detail.nama_semester}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-600 dark:bg-sky-600 dark:hover:bg-sky-500 print:hidden"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6v-8z"
                          />
                        </svg>
                        Cetak Raport
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 print:grid-cols-4 print:gap-2">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-600">
                          Rata-rata Nilai
                        </p>
                        <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white print:text-base">
                          {detail.mapel.length ? detail.rata_rata : "-"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-600">
                          Predikat Umum
                        </p>
                        <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white print:text-base">
                          {detail.predikat || "-"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-600">
                          Peringkat Kelas
                        </p>
                        <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white print:text-base">
                          {detail.peringkat}
                          <span className="text-sm font-medium text-slate-400">
                            /{detail.jumlah_siswa}
                          </span>
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-600">
                          Jumlah Mapel
                        </p>
                        <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white print:text-base">
                          {detail.mapel.length}
                        </p>
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2.5 text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 print:text-xs print:text-slate-900">
                        A. Nilai Mata Pelajaran
                      </h3>
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 print:overflow-visible print:rounded-none print:border-slate-800">
                        <table className="w-full min-w-[500px] border-collapse text-left text-sm print:min-w-0 print:text-xs">
                          <thead>
                            <tr className="bg-slate-900 text-white dark:bg-slate-800 print:bg-slate-100 print:text-slate-900">
                              <th className="w-10 border-b border-r border-slate-700/50 px-3 py-2.5 text-center font-semibold print:border print:border-slate-800 print:py-1.5">
                                No
                              </th>
                              <th className="border-b border-r border-slate-700/50 px-3.5 py-2.5 font-semibold print:border print:border-slate-800 print:py-1.5">
                                Mata Pelajaran
                              </th>
                              {kodeJenis.map((k) => (
                                <th
                                  key={k}
                                  className="border-b border-r border-slate-700/50 px-3 py-2.5 text-center font-semibold print:border print:border-slate-800 print:px-2 print:py-1.5"
                                >
                                  {k}
                                </th>
                              ))}
                              <th className="border-b border-r border-slate-700/50 px-3 py-2.5 text-center font-semibold print:border print:border-slate-800 print:py-1.5">
                                Nilai Akhir
                              </th>
                              <th className="border-b border-slate-700/50 px-3 py-2.5 text-center font-semibold print:border print:border-slate-800 print:py-1.5">
                                Predikat
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/80 text-slate-700 dark:divide-slate-800 dark:text-slate-200">
                            {detail.mapel.length === 0 && (
                              <tr>
                                <td
                                  colSpan={kodeJenis.length + 4}
                                  className="px-4 py-8 text-center text-slate-400"
                                >
                                  Belum ada nilai pada semester ini.
                                </td>
                              </tr>
                            )}
                            {detail.mapel.map((m, idx) => (
                              <tr
                                key={m.mata_pelajaran_id}
                                className="odd:bg-white even:bg-slate-50/40 dark:odd:bg-slate-900 dark:even:bg-slate-800/30 print:bg-white"
                              >
                                <td className="border-r border-slate-200/70 px-3 py-2.5 text-center tabular-nums text-slate-500 dark:border-slate-800 print:border print:border-slate-800 print:py-1.5 print:text-slate-900">
                                  {idx + 1}
                                </td>
                                <td className="border-r border-slate-200/70 px-3.5 py-2.5 font-medium text-slate-900 dark:border-slate-800 dark:text-white print:border print:border-slate-800 print:py-1.5 print:text-slate-900">
                                  {m.nama_mapel}
                                </td>
                                {kodeJenis.map((k) => (
                                  <td
                                    key={k}
                                    className="border-r border-slate-200/70 px-3 py-2.5 text-center tabular-nums dark:border-slate-800 print:border print:border-slate-800 print:px-2 print:py-1.5"
                                  >
                                    {m.per_jenis?.[k] ?? "-"}
                                  </td>
                                ))}
                                <td className="border-r border-slate-200/70 px-3 py-2.5 text-center font-bold tabular-nums text-slate-900 dark:border-slate-800 dark:text-white print:border print:border-slate-800 print:py-1.5">
                                  {m.nilai_akhir}
                                </td>
                                <td className="px-3 py-2.5 text-center print:border print:border-slate-800 print:py-1.5">
                                  <span
                                    className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${predikatBadgeClass(m.predikat)} print:bg-transparent print:p-0 print:text-slate-900 print:ring-0`}
                                  >
                                    {m.predikat}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div>
                      <div className="mb-2.5 flex items-center justify-between">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 print:text-xs print:text-slate-900">
                          B. Rekapitulasi Kehadiran
                        </h3>
                        {persentaseHadir !== null && (
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 print:text-slate-800">
                            Kehadiran: {persentaseHadir}%
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 print:grid-cols-5 print:gap-2">
                        {[
                          ["Hadir", detail.kehadiran.hadir],
                          ["Sakit", detail.kehadiran.sakit],
                          ["Izin", detail.kehadiran.izin],
                          ["Alpa", detail.kehadiran.alpa],
                          ["Total Hari", kehadiranTotal],
                        ].map(([label, nilai]) => (
                          <div
                            key={label}
                            className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-center dark:border-slate-800 dark:bg-slate-800/60 print:rounded-none print:border-slate-800 print:bg-white print:p-2"
                          >
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-700">
                              {label}
                            </p>
                            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white print:text-sm">
                              {nilai}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2.5 text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 print:text-xs print:text-slate-900">
                        C. Catatan Perkembangan Siswa
                      </h3>

                      {detail.catatan.length === 0 && (
                        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-400 dark:border-slate-800 print:border-solid print:border-slate-400 print:py-2 print:text-xs">
                          Belum ada catatan perkembangan pada semester ini.
                        </p>
                      )}

                      <ul className="space-y-2.5 print:space-y-1.5">
                        {detail.catatan.map((c) => (
                          <li
                            key={c.id}
                            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-800/30 print:rounded-none print:border-slate-400 print:bg-white print:p-2 print:text-xs"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 print:text-[11px] print:text-slate-700">
                                <span className="font-medium tabular-nums">
                                  {String(c.tanggal).slice(0, 10)}
                                </span>
                                {c.kategori && (
                                  <span className="rounded-md bg-sky-100/80 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-900/60 dark:text-sky-200 print:bg-slate-200 print:text-slate-900">
                                    {c.kategori}
                                  </span>
                                )}
                                <span>• {c.nama_guru}</span>
                              </div>
                              <p className="leading-relaxed text-slate-800 dark:text-slate-200 print:text-slate-900">
                                {c.catatan}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => hapusCatatan(c.id)}
                              className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/60 print:hidden"
                            >
                              Hapus
                            </button>
                          </li>
                        ))}
                      </ul>

                      <form
                        onSubmit={tambahCatatan}
                        className="mt-4 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40 print:hidden"
                      >
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          Tambah Catatan Baru
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label>
                            <span className={labelClass}>Tanggal</span>
                            <input
                              type="date"
                              className={inputClass}
                              value={catatanForm.tanggal}
                              onChange={(e) =>
                                setCatatanForm({
                                  ...catatanForm,
                                  tanggal: e.target.value,
                                })
                              }
                            />
                          </label>
                          <label>
                            <span className={labelClass}>
                              Kategori (opsional)
                            </span>
                            <input
                              className={inputClass}
                              placeholder="Akademik, sikap, prestasi..."
                              value={catatanForm.kategori}
                              onChange={(e) =>
                                setCatatanForm({
                                  ...catatanForm,
                                  kategori: e.target.value,
                                })
                              }
                            />
                          </label>
                        </div>
                        <label className="block">
                          <span className={labelClass}>Catatan</span>
                          <textarea
                            rows={3}
                            className={inputClass}
                            placeholder="Tuliskan catatan perkembangan siswa..."
                            value={catatanForm.catatan}
                            onChange={(e) =>
                              setCatatanForm({
                                ...catatanForm,
                                catatan: e.target.value,
                              })
                            }
                          />
                        </label>
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
                          >
                            Simpan Catatan
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* Tanda Tangan Orang Tua, Wali Kelas, dan Kepala Sekolah */}
                    <div className="hidden grid-cols-3 gap-6 pt-8 text-center text-xs text-slate-900 print:grid">
                      <div>
                        <p className="mb-16">Orang Tua / Wali</p>
                        <p className="font-semibold underline">
                          ( ______________________ )
                        </p>
                      </div>
                      <div>
                        <p className="mb-16">Wali Kelas</p>
                        <p className="font-semibold underline">
                          {infoWaliKelas.nama || "( ______________________ )"}
                        </p>
                        {infoWaliKelas.nama && (
                          <p className="mt-1 tabular-nums text-slate-700">
                            NIP. {infoWaliKelas.nip || "-"}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="mb-16">Kepala Sekolah</p>
                        <p className="font-semibold underline">
                          {infoKepalaSekolah.nama ||
                            "( ______________________ )"}
                        </p>
                        {infoKepalaSekolah.nama && (
                          <p className="mt-1 tabular-nums text-slate-700">
                            NIP. {infoKepalaSekolah.nip || "-"}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Main>
  );
}

export default Raport;
