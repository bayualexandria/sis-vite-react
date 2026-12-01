import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

import Main from "../../components/Main/Main";
import api from "../../utils/repositories";

/* =========================================================
   Kelola Konten Website (admin)
   GET    public/konten?tipe=
   POST   konten/
   PUT    konten/:id
   DELETE konten/:id
========================================================= */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300";

const TABS = [
  { tipe: "berita", label: "Berita" },
  { tipe: "fasilitas", label: "Fasilitas" },
  { tipe: "prestasi", label: "Prestasi" },
];

const KATEGORI = {
  berita: ["pengumuman", "berita", "kegiatan"],
  fasilitas: ["akademik", "praktik", "penunjang", "olahraga"],
  prestasi: ["akademik", "non-akademik"],
};

const kosong = {
  judul: "",
  kategori: "",
  ikon: "",
  ringkasan: "",
  isi: "",
  penulis: "",
  tanggal: "",
  unggulan: false,
  // Khusus fasilitas
  kegiatan: "",
  spesifikasi: "",
  // Khusus prestasi
  year: "",
  level: "",
  peraih: "",
  penyelenggara: "",
};

const pesanError = (err, cadangan) => err?.response?.data?.message ?? cadangan;

const parseTambahan = (teks) => {
  try {
    const obj = JSON.parse(teks);
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
};

// Form -> data_tambahan (JSON teks) sesuai tipe
const buatTambahan = (tipe, f) => {
  if (tipe === "fasilitas") {
    return JSON.stringify({
      kegiatan: f.kegiatan
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
      spesifikasi: f.spesifikasi.trim(),
    });
  }
  if (tipe === "prestasi") {
    return JSON.stringify({
      year: f.year.trim(),
      level: f.level.trim(),
      peraih: f.peraih.trim(),
      penyelenggara: f.penyelenggara.trim(),
    });
  }
  return "";
};

function KontenWebsite() {
  const [tipe, setTipe] = useState("berita");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(kosong);
  const [editId, setEditId] = useState(null); // null = mode tambah
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [saving, setSaving] = useState(false);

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

  const muat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("public/konten", { params: { tipe } });
      setItems(res.data?.data ?? []);
    } catch (err) {
      setItems([]);
      setError(pesanError(err, "Gagal mengambil konten."));
    } finally {
      setLoading(false);
    }
  }, [tipe]);

  useEffect(() => {
    setFormTerbuka(false);
    setEditId(null);
    setForm(kosong);
    muat();
  }, [muat]);

  const ubah = (field) => (e) =>
    setForm({
      ...form,
      [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    });

  const bukaTambah = () => {
    setEditId(null);
    setForm(kosong);
    setFormTerbuka(true);
  };

  const bukaEdit = (item) => {
    const t = parseTambahan(item.data_tambahan);
    setEditId(item.id);
    setForm({
      ...kosong,
      judul: item.judul ?? "",
      kategori: item.kategori ?? "",
      ikon: item.ikon ?? "",
      ringkasan: item.ringkasan ?? "",
      isi: item.isi ?? "",
      penulis: item.penulis ?? "",
      tanggal: item.tanggal ? String(item.tanggal).slice(0, 10) : "",
      unggulan: Boolean(item.unggulan),
      kegiatan: Array.isArray(t.kegiatan) ? t.kegiatan.join("\n") : "",
      spesifikasi: t.spesifikasi ?? "",
      year: t.year ?? "",
      level: t.level ?? "",
      peraih: t.peraih ?? "",
      penyelenggara: t.penyelenggara ?? "",
    });
    setFormTerbuka(true);
  };

  const simpan = async (e) => {
    e.preventDefault();
    if (!form.judul.trim()) {
      toast("warning", "Judul wajib diisi");
      return;
    }

    const body = {
      tipe,
      judul: form.judul.trim(),
      kategori: form.kategori.trim(),
      ikon: form.ikon.trim(),
      ringkasan: form.ringkasan.trim(),
      isi: form.isi.trim(),
      penulis: form.penulis.trim(),
      tanggal: form.tanggal,
      unggulan: form.unggulan,
      data_tambahan: buatTambahan(tipe, form),
    };

    setSaving(true);
    try {
      if (editId) {
        await api.put(`konten/${editId}`, body);
        toast("success", "Konten diperbarui");
      } else {
        await api.post("konten/", body);
        toast("success", "Konten ditambahkan");
      }
      setFormTerbuka(false);
      setEditId(null);
      setForm(kosong);
      muat();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menyimpan konten"));
    } finally {
      setSaving(false);
    }
  };

  const hapus = async (item) => {
    const konfirmasi = await Swal.fire({
      icon: "warning",
      title: "Hapus konten?",
      text: `"${item.judul}" akan dihapus dari website.`,
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#e11d48",
    });
    if (!konfirmasi.isConfirmed) return;

    try {
      await api.delete(`konten/${item.id}`);
      toast("success", "Konten dihapus");
      muat();
    } catch (err) {
      toast("error", pesanError(err, "Gagal menghapus konten"));
    }
  };

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
              <Link to="/home" className="transition hover:text-sky-500">
                Dashboard
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Konten Website
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Kelola Konten Website
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Selama belum ada konten di sini, website menampilkan data bawaan.
            </p>
          </div>

          {/* Tab */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {TABS.map((t) => (
              <button
                key={t.tipe}
                type="button"
                onClick={() => setTipe(t.tipe)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  tipe === t.tipe
                    ? "bg-sky-500 text-white"
                    : "bg-white text-slate-600 hover:bg-sky-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              onClick={bukaTambah}
              className="ml-auto rounded-lg bg-emerald-500 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              + Tambah
            </button>
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-950 dark:text-rose-300">
              {error}
            </p>
          )}

          {/* Form */}
          {formTerbuka && (
            <form onSubmit={simpan} className={`${cardClass} mb-6 space-y-4`}>
              <h2 className="font-semibold text-slate-800 dark:text-white">
                {editId ? "Ubah" : "Tambah"} {TABS.find((t) => t.tipe === tipe)?.label}
              </h2>

              <label className="block">
                <span className={labelClass}>Judul</span>
                <input className={inputClass} value={form.judul} onChange={ubah("judul")} />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className={labelClass}>Kategori</span>
                  <input
                    className={inputClass}
                    list="daftar-kategori"
                    value={form.kategori}
                    onChange={ubah("kategori")}
                  />
                  <datalist id="daftar-kategori">
                    {KATEGORI[tipe].map((k) => (
                      <option key={k} value={k} />
                    ))}
                  </datalist>
                </label>
                <label className="block">
                  <span className={labelClass}>Ikon (emoji)</span>
                  <input className={inputClass} value={form.ikon} onChange={ubah("ikon")} />
                </label>
                {tipe !== "fasilitas" && (
                  <label className="block">
                    <span className={labelClass}>Tanggal</span>
                    <input
                      type="date"
                      className={inputClass}
                      value={form.tanggal}
                      onChange={ubah("tanggal")}
                    />
                  </label>
                )}
              </div>

              <label className="block">
                <span className={labelClass}>Ringkasan</span>
                <textarea rows={2} className={inputClass} value={form.ringkasan} onChange={ubah("ringkasan")} />
              </label>

              <label className="block">
                <span className={labelClass}>
                  {tipe === "berita" ? "Isi berita" : "Deskripsi"}
                </span>
                <textarea rows={5} className={inputClass} value={form.isi} onChange={ubah("isi")} />
              </label>

              {tipe === "berita" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className={labelClass}>Penulis</span>
                    <input className={inputClass} value={form.penulis} onChange={ubah("penulis")} />
                  </label>
                  <label className="flex items-center gap-2 pt-6 text-sm text-slate-600 dark:text-slate-300">
                    <input type="checkbox" checked={form.unggulan} onChange={ubah("unggulan")} />
                    Tampilkan sebagai berita utama
                  </label>
                </div>
              )}

              {tipe === "fasilitas" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className={labelClass}>Kegiatan (satu per baris)</span>
                    <textarea rows={4} className={inputClass} value={form.kegiatan} onChange={ubah("kegiatan")} />
                  </label>
                  <label className="block">
                    <span className={labelClass}>Spesifikasi</span>
                    <textarea rows={4} className={inputClass} value={form.spesifikasi} onChange={ubah("spesifikasi")} />
                  </label>
                </div>
              )}

              {tipe === "prestasi" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className={labelClass}>Tahun</span>
                    <input className={inputClass} value={form.year} onChange={ubah("year")} />
                  </label>
                  <label className="block">
                    <span className={labelClass}>Tingkat</span>
                    <input className={inputClass} placeholder="Tingkat Provinsi" value={form.level} onChange={ubah("level")} />
                  </label>
                  <label className="block">
                    <span className={labelClass}>Peraih</span>
                    <input className={inputClass} value={form.peraih} onChange={ubah("peraih")} />
                  </label>
                  <label className="block">
                    <span className={labelClass}>Penyelenggara</span>
                    <input className={inputClass} value={form.penyelenggara} onChange={ubah("penyelenggara")} />
                  </label>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
                <button
                  type="button"
                  onClick={() => setFormTerbuka(false)}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          {/* Daftar */}
          <div className={cardClass}>
            {loading && <p className="py-8 text-center text-sm text-slate-400">Memuat...</p>}

            {!loading && items.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                Belum ada konten. Website menampilkan data bawaan.
              </p>
            )}

            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                      {item.ikon} {item.judul}
                      {item.unggulan && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                          Utama
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.kategori || "-"}
                      {item.tanggal ? ` - ${String(item.tanggal).slice(0, 10)}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => bukaEdit(item)}
                      className="rounded-lg px-3 py-1 text-xs font-semibold text-sky-600 transition hover:bg-sky-50 dark:hover:bg-slate-800"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => hapus(item)}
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
      </div>
    </Main>
  );
}

export default KontenWebsite;
