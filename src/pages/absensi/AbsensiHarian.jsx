import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Main from "../../components/Main/Main";
import api from "../../utils/repositories";
import repo from "../../utils/repo";
import { Pager, SearchInput, useTableSearchPagination } from "../../components/table/TableControls";

/* =========================================================
   Absensi harian per kelas + input manual Sakit / Izin / Alpa
   (admin dan wali kelas)
   GET  absensi/harian?kelas_id=&tanggal=
   POST absensi/manual   (multipart bila ada lampiran)
   GET  absensi/lampiran/:id   (unduh surat)
   Hari Minggu dan hari libur tidak ada absensi.
   Status HADIR hanya lewat pemindaian QR.
   Sakit wajib melampirkan surat (PDF/JPG/PNG); Izin boleh dengan atau
   tanpa surat.
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";

const STATUS_BADGE = {
  H: "bg-emerald-100 text-emerald-700",
  T: "bg-orange-100 text-orange-700",
  S: "bg-amber-100 text-amber-700",
  I: "bg-sky-100 text-sky-700",
  A: "bg-rose-100 text-rose-700",
};

const TIPE_SURAT_SAH = [".pdf", ".jpg", ".jpeg", ".png"];
const UKURAN_MAKS_SURAT = 5 * 1024 * 1024; // 5 MB, sama dengan batas di backend

const potongJam = (jam) => (jam ? String(jam).slice(0, 5) : "");

const hariIni = () => {
  const d = new Date();
  const dua = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
};

const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;

function AbsensiHarian() {
  const [kelasList, setKelasList] = useState([]);
  const [kelasId, setKelasId] = useState("");
  const [tanggal, setTanggal] = useState(hariIni());

  const [data, setData] = useState([]);
  const [adaAbsensi, setAdaAbsensi] = useState(true);
  const [alasan, setAlasan] = useState("");
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState(null); // { jenis: "ok" | "error", teks }

  // Isian per baris: { [siswa_kelas_id]: { status, keterangan, file, errorFile } }
  const [isian, setIsian] = useState({});
  const [menyimpan, setMenyimpan] = useState(null);

  useEffect(() => {
    let batal = false;
    api
      .get("ruang-kelas/")
      .then((res) => {
        if (batal) return;
        const unik = new Map();
        (res.data?.data ?? []).forEach((item) => {
          if (!unik.has(item.kelas_id)) {
            unik.set(item.kelas_id, {
              id: item.kelas_id,
              label: `${item.nama_kelas} - ${item.jurusan}`,
            });
          }
        });
        const daftar = [...unik.values()];
        setKelasList(daftar);
        if (daftar.length > 0) setKelasId(String(daftar[0].id));
      })
      .catch(() => {
        if (!batal) {
          setPesan({ jenis: "error", teks: "Gagal memuat daftar kelas." });
        }
      });
    return () => {
      batal = true;
    };
  }, []);

  const muat = useCallback(async () => {
    if (!kelasId) return;
    setLoading(true);
    try {
      const res = await api.get("absensi/harian", {
        params: { kelas_id: kelasId, tanggal },
      });
      setData(res.data?.data ?? []);
      setAdaAbsensi(res.data?.ada_absensi !== false);
      setAlasan(res.data?.alasan ?? "");
    } catch (err) {
      setData([]);
      setPesan({
        jenis: "error",
        teks: pesanError(err, "Gagal memuat absensi harian."),
      });
    } finally {
      setLoading(false);
    }
  }, [kelasId, tanggal]);

  useEffect(() => {
    muat();
  }, [muat]);

  const ubahIsian = (id, perubahan) =>
    setIsian((s) => ({
      ...s,
      [id]: { status: "S", keterangan: "", file: null, errorFile: "", ...s[id], ...perubahan },
    }));

  const pilihFile = (id, fileList) => {
    const file = fileList?.[0] ?? null;
    if (!file) {
      ubahIsian(id, { file: null, errorFile: "" });
      return;
    }
    const ext = `.${file.name.split(".").pop()?.toLowerCase()}`;
    if (!TIPE_SURAT_SAH.includes(ext)) {
      ubahIsian(id, { file: null, errorFile: "Format surat harus PDF, JPG, atau PNG." });
      return;
    }
    if (file.size > UKURAN_MAKS_SURAT) {
      ubahIsian(id, { file: null, errorFile: "Ukuran surat maksimal 5 MB." });
      return;
    }
    ubahIsian(id, { file, errorFile: "" });
  };

  const simpan = async (item) => {
    const nilai = { status: "S", keterangan: "", file: null, ...isian[item.siswa_kelas_id] };

    if (nilai.status === "S" && !nilai.file && !item.ada_lampiran) {
      ubahIsian(item.siswa_kelas_id, { errorFile: "Surat sakit wajib diunggah." });
      return;
    }

    setMenyimpan(item.siswa_kelas_id);
    setPesan(null);
    try {
      const form = new FormData();
      form.append("siswa_kelas_id", item.siswa_kelas_id);
      form.append("tanggal", tanggal);
      form.append("status", nilai.status);
      form.append("keterangan", nilai.keterangan);
      if (nilai.status !== "A" && nilai.file) {
        form.append("lampiran", nilai.file);
      }

      const res = await api.post("absensi/manual", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setPesan({
        jenis: "ok",
        teks: `${item.nama}: ${res.data?.message ?? "Absensi disimpan."}`,
      });
      setIsian((s) => {
        const salinan = { ...s };
        delete salinan[item.siswa_kelas_id];
        return salinan;
      });
      await muat();
    } catch (err) {
      setPesan({ jenis: "error", teks: pesanError(err, "Gagal menyimpan absensi.") });
    } finally {
      setMenyimpan(null);
    }
  };

  const ringkasan = useMemo(() => {
    const hitung = { H: 0, T: 0, S: 0, I: 0, A: 0, kosong: 0 };
    data.forEach((d) => {
      if (d.kode && hitung[d.kode] !== undefined) hitung[d.kode] += 1;
      else hitung.kosong += 1;
    });
    return hitung;
  }, [data]);

  const carian = useTableSearchPagination(
    data,
    (item, kata) =>
      String(item.nis).toLowerCase().includes(kata) ||
      item.nama.toLowerCase().includes(kata),
    10,
  );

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
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Absensi Harian
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Absensi Harian
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Lihat kehadiran siswa per hari dan catat Sakit, Izin, atau Alpa
              bagi siswa yang tidak memindai QR. Status Hadir hanya lewat
              pemindaian. Sakit wajib melampirkan surat (PDF, JPG, atau PNG);
              Izin boleh dengan atau tanpa surat.
            </p>
          </div>

          <div className={`${cardClass} mb-4`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
              <div>
                <label className={labelClass} htmlFor="ah-kelas">
                  Kelas
                </label>
                <select
                  id="ah-kelas"
                  className={inputClass}
                  value={kelasId}
                  onChange={(e) => setKelasId(e.target.value)}
                >
                  {kelasList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="ah-tanggal">
                  Tanggal
                </label>
                <input
                  id="ah-tanggal"
                  type="date"
                  max={hariIni()}
                  className={inputClass}
                  value={tanggal}
                  onChange={(e) => e.target.value && setTanggal(e.target.value)}
                />
              </div>
            </div>
          </div>

          {!adaAbsensi && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <strong>Tidak ada absensi pada tanggal ini</strong>
              {alasan ? ` (${alasan})` : ""}. Tidak ada Hadir maupun Alpa.
            </div>
          )}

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

          {adaAbsensi && data.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">
                Hadir {ringkasan.H + ringkasan.T}
              </span>
              <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-700">
                Terlambat {ringkasan.T}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                Sakit {ringkasan.S}
              </span>
              <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">
                Izin {ringkasan.I}
              </span>
              <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-700">
                Alpa {ringkasan.A}
              </span>
              <span className="rounded-full bg-slate-200 px-3 py-1 text-slate-600">
                Belum ada {ringkasan.kosong}
              </span>
            </div>
          )}

          <div className="mb-3">
            <SearchInput
              value={carian.search}
              onChange={carian.setSearch}
              placeholder="Cari NIS atau nama siswa..."
            />
          </div>

          <div className={`${cardClass} overflow-x-auto`}>
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-3 py-2 font-medium">Nama</th>
                  <th className="px-3 py-2 font-medium">NIS</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Masuk</th>
                  <th className="px-3 py-2 font-medium">Pulang</th>
                  <th className="px-3 py-2 font-medium">Catat manual</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                      Memuat...
                    </td>
                  </tr>
                )}
                {!loading && data.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                      Belum ada siswa aktif pada kelas ini.
                    </td>
                  </tr>
                )}
                {!loading && data.length > 0 && carian.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                      Tidak ada siswa yang cocok dengan pencarian.
                    </td>
                  </tr>
                )}
                {!loading &&
                  carian.items.map((item) => {
                    const dipindai = Boolean(item.jam_masuk);
                    const bisaDicatat = adaAbsensi && !dipindai;
                    const nilai = {
                      status: "S",
                      keterangan: "",
                      file: null,
                      errorFile: "",
                      ...isian[item.siswa_kelas_id],
                    };
                    const wajibSurat = nilai.status === "S" && !item.ada_lampiran;

                    return (
                      <tr
                        key={item.siswa_kelas_id}
                        className="border-b border-slate-100 align-top text-slate-700 dark:border-slate-800 dark:text-slate-200"
                      >
                        <td className="px-3 py-2 font-medium">{item.nama}</td>
                        <td className="px-3 py-2">{item.nis}</td>
                        <td className="px-3 py-2">
                          {item.kode ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                STATUS_BADGE[item.kode] ?? "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {item.nama_status}
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              {adaAbsensi ? "Belum ada" : "-"}
                            </span>
                          )}
                          {item.keterangan && (
                            <p className="mt-1 text-xs text-slate-400">
                              {item.keterangan}
                            </p>
                          )}
                          {item.ada_lampiran && (
                            <a
                              href={`${repo}api/absensi/lampiran/${item.absensi_id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
                            >
                              Lihat surat
                            </a>
                          )}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {potongJam(item.jam_masuk) || "-"}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {potongJam(item.jam_keluar) || "-"}
                        </td>
                        <td className="px-3 py-2">
                          {bisaDicatat ? (
                            <div className="flex w-full max-w-sm flex-col gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  aria-label={`Status ${item.nama}`}
                                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                                  value={nilai.status}
                                  onChange={(e) =>
                                    ubahIsian(item.siswa_kelas_id, { status: e.target.value })
                                  }
                                >
                                  <option value="S">Sakit</option>
                                  <option value="I">Izin</option>
                                  <option value="A">Alpa</option>
                                </select>
                                <input
                                  aria-label={`Keterangan ${item.nama}`}
                                  className="w-40 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                                  placeholder="Keterangan"
                                  value={nilai.keterangan}
                                  onChange={(e) =>
                                    ubahIsian(item.siswa_kelas_id, { keterangan: e.target.value })
                                  }
                                />
                              </div>

                              {nilai.status !== "A" && (
                                <div>
                                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                    <input
                                      type="file"
                                      accept=".pdf,.jpg,.jpeg,.png"
                                      className="hidden"
                                      onChange={(e) =>
                                        pilihFile(item.siswa_kelas_id, e.target.files)
                                      }
                                    />
                                    <span className="rounded-lg border border-slate-300 px-2.5 py-1 font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                                      {nilai.file
                                        ? "Ganti surat"
                                        : wajibSurat
                                          ? "Unggah surat (wajib)"
                                          : "Unggah surat (opsional)"}
                                    </span>
                                    {nilai.file && (
                                      <span className="truncate" title={nilai.file.name}>
                                        {nilai.file.name}
                                      </span>
                                    )}
                                  </label>
                                  {nilai.errorFile && (
                                    <p className="mt-1 text-xs text-rose-600">{nilai.errorFile}</p>
                                  )}
                                </div>
                              )}

                              <button
                                type="button"
                                disabled={menyimpan === item.siswa_kelas_id}
                                onClick={() => simpan(item)}
                                className="self-start rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-700 disabled:opacity-60"
                              >
                                {menyimpan === item.siswa_kelas_id ? "Menyimpan..." : "Simpan"}
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {dipindai ? "Hadir lewat pemindaian" : "-"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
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
    </Main>
  );
}

export default AbsensiHarian;
