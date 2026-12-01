import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

import Main from "../../components/Main/Main";
import ExcelExport from "../../components/laporan/excel/ExcelExport";
import api from "../../utils/repositories";

/* =========================================================
   Pembayaran siswa (admin)
   GET/POST/PUT/DELETE jenis-pembayaran/
   GET/POST/PUT/DELETE pembayaran/
   Daftar siswa per kelas memakai raport/kelas (khusus admin)
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";

const STATUS = [
  { value: "lunas", label: "Lunas", warna: "bg-emerald-100 text-emerald-700" },
  { value: "cicil", label: "Cicil", warna: "bg-amber-100 text-amber-700" },
  { value: "belum_lunas", label: "Belum lunas", warna: "bg-rose-100 text-rose-700" },
];

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;
const hariIni = () => new Date().toISOString().slice(0, 10);

function Pembayaran() {
  const [tab, setTab] = useState("pembayaran");

  const [jenisList, setJenisList] = useState([]);
  const [kelasList, setKelasList] = useState([]);
  const [semesterList, setSemesterList] = useState([]);

  const [kelasId, setKelasId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [siswaList, setSiswaList] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    siswa_id: "",
    jenis_pembayaran_id: "",
    nominal: "",
    status: "lunas",
    tanggal_pembayaran: hariIni(),
    keterangan: "",
  });
  const [jenisForm, setJenisForm] = useState({ id: null, nama: "", nominal: "", keterangan: "" });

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

  const muatJenis = useCallback(async () => {
    try {
      const res = await api.get("jenis-pembayaran/");
      const data = res.data?.data ?? [];
      setJenisList(data);
      setForm((f) => ({
        ...f,
        jenis_pembayaran_id: f.jenis_pembayaran_id || (data[0] ? String(data[0].id) : ""),
      }));
    } catch (err) {
      setError(pesanError(err, "Gagal memuat jenis pembayaran."));
    }
  }, []);

  // Data awal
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

  // Daftar siswa pada kelas terpilih (untuk form)
  useEffect(() => {
    if (!kelasId) return;
    let batal = false;
    api
      .get("raport/kelas", { params: { kelas_id: kelasId } })
      .then((res) => {
        if (batal) return;
        const data = res.data?.data ?? [];
        setSiswaList(data);
        setForm((f) => ({ ...f, siswa_id: data[0] ? String(data[0].siswa_id) : "" }));
      })
      .catch(() => {
        if (!batal) setSiswaList([]);
      });
    return () => {
      batal = true;
    };
  }, [kelasId]);

  const muatPembayaran = useCallback(async () => {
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
    muatPembayaran();
  }, [muatPembayaran]);

  // ---------------------------------------------------------
  // Aksi pembayaran
  // ---------------------------------------------------------
  const tambahPembayaran = async (e) => {
    e.preventDefault();
    if (!form.siswa_id || !form.jenis_pembayaran_id) {
      toast("warning", "Pilih siswa dan jenis pembayaran");
      return;
    }
    try {
      await api.post("pembayaran/", {
        siswa_id: Number(form.siswa_id),
        jenis_pembayaran_id: Number(form.jenis_pembayaran_id),
        semester_id: semesterId ? Number(semesterId) : 0,
        nominal: form.nominal === "" ? 0 : Number(form.nominal),
        status: form.status,
        tanggal_pembayaran: form.status === "belum_lunas" ? "" : form.tanggal_pembayaran,
        keterangan: form.keterangan.trim(),
      });
      toast("success", "Pembayaran dicatat");
      setForm((f) => ({ ...f, nominal: "", keterangan: "" }));
      muatPembayaran();
    } catch (err) {
      toast("error", pesanError(err, "Gagal mencatat pembayaran"));
    }
  };

  const ubahStatus = async (item, status) => {
    try {
      await api.put(`pembayaran/${item.id}`, {
        nominal: item.nominal,
        status,
        tanggal_pembayaran:
          status === "belum_lunas"
            ? ""
            : item.tanggal_pembayaran
              ? String(item.tanggal_pembayaran).slice(0, 10)
              : hariIni(),
        keterangan: item.keterangan,
      });
      toast("success", "Status diperbarui");
      muatPembayaran();
    } catch (err) {
      toast("error", pesanError(err, "Gagal memperbarui status"));
    }
  };

  const hapusPembayaran = async (item) => {
    const k = await Swal.fire({
      icon: "warning",
      title: "Hapus catatan pembayaran?",
      text: `${item.nama_siswa} - ${item.nama_jenis}`,
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#e11d48",
    });
    if (!k.isConfirmed) return;
    try {
      await api.delete(`pembayaran/${item.id}`);
      toast("success", "Catatan dihapus");
      muatPembayaran();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menghapus"));
    }
  };

  // ---------------------------------------------------------
  // Aksi jenis pembayaran
  // ---------------------------------------------------------
  const simpanJenis = async (e) => {
    e.preventDefault();
    const body = {
      nama: jenisForm.nama.trim(),
      nominal: Number(jenisForm.nominal),
      keterangan: jenisForm.keterangan.trim(),
    };
    if (!body.nama || !(body.nominal > 0)) {
      toast("warning", "Nama dan nominal (lebih dari 0) wajib diisi");
      return;
    }
    try {
      if (jenisForm.id) {
        await api.put(`jenis-pembayaran/${jenisForm.id}`, body);
      } else {
        await api.post("jenis-pembayaran/", body);
      }
      toast("success", "Jenis pembayaran disimpan");
      setJenisForm({ id: null, nama: "", nominal: "", keterangan: "" });
      muatJenis();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menyimpan jenis pembayaran"));
    }
  };

  const hapusJenis = async (j) => {
    const k = await Swal.fire({
      icon: "warning",
      title: "Hapus jenis pembayaran?",
      text: j.nama,
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#e11d48",
    });
    if (!k.isConfirmed) return;
    try {
      await api.delete(`jenis-pembayaran/${j.id}`);
      toast("success", "Jenis pembayaran dihapus");
      muatJenis();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menghapus jenis pembayaran"));
    }
  };

  // ---------------------------------------------------------
  // Turunan
  // ---------------------------------------------------------
  const total = useMemo(() => {
    const hasil = { lunas: 0, cicil: 0, belum_lunas: 0 };
    items.forEach((i) => {
      if (hasil[i.status] !== undefined) hasil[i.status] += Number(i.nominal) || 0;
    });
    return hasil;
  }, [items]);

  const dataExcel = useMemo(
    () =>
      items.map((i, n) => ({
        No: n + 1,
        NIS: i.nis,
        Nama: i.nama_siswa,
        Jenis: i.nama_jenis,
        "Tahun Ajaran": i.nama_tahun,
        Tanggal: i.tanggal_pembayaran ? String(i.tanggal_pembayaran).slice(0, 10) : "",
        Nominal: i.nominal,
        Status: i.status,
        Keterangan: i.keterangan,
      })),
    [items],
  );

  const badge = (status) => STATUS.find((s) => s.value === status) ?? STATUS[2];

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
              <span className="font-medium text-slate-600 dark:text-slate-300">Pembayaran</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Pembayaran Siswa
            </h1>
          </div>

          <div className="mb-4 flex gap-2">
            {[
              ["pembayaran", "Pembayaran"],
              ["jenis", "Jenis Pembayaran"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  tab === key
                    ? "bg-sky-500 text-white"
                    : "bg-white text-slate-600 hover:bg-sky-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-950 dark:text-rose-300">
              {error}
            </p>
          )}

          {/* ===================== JENIS PEMBAYARAN ===================== */}
          {tab === "jenis" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <form onSubmit={simpanJenis} className={`${cardClass} space-y-3 lg:col-span-1`}>
                <h2 className="font-semibold text-slate-800 dark:text-white">
                  {jenisForm.id ? "Ubah" : "Tambah"} Jenis Pembayaran
                </h2>
                <label className="block">
                  <span className={labelClass}>Nama</span>
                  <input
                    className={inputClass}
                    placeholder="SPP Bulanan"
                    value={jenisForm.nama}
                    onChange={(e) => setJenisForm({ ...jenisForm, nama: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className={labelClass}>Nominal (Rp)</span>
                  <input
                    type="number"
                    min="0"
                    className={inputClass}
                    value={jenisForm.nominal}
                    onChange={(e) => setJenisForm({ ...jenisForm, nominal: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className={labelClass}>Keterangan</span>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={jenisForm.keterangan}
                    onChange={(e) => setJenisForm({ ...jenisForm, keterangan: e.target.value })}
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-600"
                  >
                    Simpan
                  </button>
                  {jenisForm.id && (
                    <button
                      type="button"
                      onClick={() => setJenisForm({ id: null, nama: "", nominal: "", keterangan: "" })}
                      className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>

              <div className={`${cardClass} lg:col-span-2`}>
                {jenisList.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-400">Belum ada jenis pembayaran.</p>
                )}
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {jenisList.map((j) => (
                    <li key={j.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-100">{j.nama}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {rupiah(j.nominal)}
                          {j.keterangan ? ` - ${j.keterangan}` : ""}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setJenisForm({
                              id: j.id,
                              nama: j.nama,
                              nominal: String(j.nominal),
                              keterangan: j.keterangan ?? "",
                            })
                          }
                          className="rounded-lg px-3 py-1 text-xs font-semibold text-sky-600 transition hover:bg-sky-50 dark:hover:bg-slate-800"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => hapusJenis(j)}
                          className="rounded-lg px-3 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950"
                        >
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* ===================== PEMBAYARAN ===================== */}
          {tab === "pembayaran" && (
            <>
              <div className={`${cardClass} mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3`}>
                <label>
                  <span className={labelClass}>Kelas</span>
                  <select className={inputClass} value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
                    <option value="">Semua kelas</option>
                    {kelasList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Tahun ajaran (lewat semester)</span>
                  <select className={inputClass} value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
                    <option value="">Semua / semester aktif untuk catatan baru</option>
                    {semesterList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama_tahun} - {s.nama_semester}
                        {s.is_active ? " (aktif)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Status</span>
                  <select className={inputClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="">Semua status</option>
                    {STATUS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {STATUS.map((s) => (
                  <div key={s.value} className={cardClass}>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{s.label}</p>
                    <p className="mt-1 text-xl font-bold text-slate-800 dark:text-white">
                      {rupiah(total[s.value])}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={tambahPembayaran} className={`${cardClass} mb-6`}>
                <h2 className="mb-3 font-semibold text-slate-800 dark:text-white">Catat Pembayaran</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <label>
                    <span className={labelClass}>Siswa</span>
                    <select
                      className={inputClass}
                      value={form.siswa_id}
                      onChange={(e) => setForm({ ...form, siswa_id: e.target.value })}
                    >
                      {siswaList.length === 0 && <option value="">Pilih kelas dahulu</option>}
                      {siswaList.map((s) => (
                        <option key={s.siswa_id} value={s.siswa_id}>
                          {s.nama} ({s.nis})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>Jenis</span>
                    <select
                      className={inputClass}
                      value={form.jenis_pembayaran_id}
                      onChange={(e) => setForm({ ...form, jenis_pembayaran_id: e.target.value })}
                    >
                      {jenisList.length === 0 && <option value="">Belum ada jenis</option>}
                      {jenisList.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.nama} ({rupiah(j.nominal)})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>Nominal (kosong = sesuai jenis)</span>
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={form.nominal}
                      onChange={(e) => setForm({ ...form, nominal: e.target.value })}
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Status</span>
                    <select
                      className={inputClass}
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      {STATUS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>Tanggal bayar</span>
                    <input
                      type="date"
                      className={inputClass}
                      disabled={form.status === "belum_lunas"}
                      value={form.tanggal_pembayaran}
                      onChange={(e) => setForm({ ...form, tanggal_pembayaran: e.target.value })}
                    />
                  </label>
                  <label className="sm:col-span-2">
                    <span className={labelClass}>Keterangan</span>
                    <input
                      className={inputClass}
                      value={form.keterangan}
                      onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-600"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              </form>

              <div className={cardClass}>
                <div className="mb-3 flex justify-end">
                  <ExcelExport data={dataExcel} fileName="Data Pembayaran Siswa" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead className="bg-sky-500 text-white">
                      <tr>
                        <th className="px-3 py-2">Siswa</th>
                        <th className="px-3 py-2">Jenis</th>
                        <th className="px-3 py-2">Tahun</th>
                        <th className="px-3 py-2">Tanggal</th>
                        <th className="px-3 py-2 text-right">Nominal</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2" />
                      </tr>
                    </thead>
                    <tbody className="text-slate-700 dark:text-slate-200">
                      {loading && (
                        <tr>
                          <td colSpan={7} className="px-3 py-10 text-center text-slate-400">
                            Memuat data...
                          </td>
                        </tr>
                      )}
                      {!loading && items.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-3 py-10 text-center text-slate-400">
                            Belum ada data pembayaran.
                          </td>
                        </tr>
                      )}
                      {!loading &&
                        items.map((i) => (
                          <tr key={i.id} className="border-b border-slate-100 dark:border-slate-800">
                            <td className="px-3 py-2 font-medium">
                              {i.nama_siswa}
                              <span className="block text-xs text-slate-400">{i.nis}</span>
                            </td>
                            <td className="px-3 py-2">{i.nama_jenis}</td>
                            <td className="px-3 py-2">{i.nama_tahun}</td>
                            <td className="px-3 py-2">
                              {i.tanggal_pembayaran ? String(i.tanggal_pembayaran).slice(0, 10) : "-"}
                            </td>
                            <td className="px-3 py-2 text-right">{rupiah(i.nominal)}</td>
                            <td className="px-3 py-2">
                              <select
                                value={i.status}
                                onChange={(e) => ubahStatus(i, e.target.value)}
                                className={`rounded-full border-0 px-2 py-1 text-xs font-semibold ${badge(i.status).warna}`}
                              >
                                {STATUS.map((s) => (
                                  <option key={s.value} value={s.value}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => hapusPembayaran(i)}
                                className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950"
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Main>
  );
}

export default Pembayaran;
