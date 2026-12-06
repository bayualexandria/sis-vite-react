import { useCallback, useEffect, useMemo, useState } from "react";

import Main from "../../components/Main/Main";
import api from "../../utils/repositories";

/* =========================================================
   Portal siswa: data milik siswa yang sedang login
   GET saya/ringkasan | saya/jadwal | saya/absensi | saya/raport | saya/pembayaran
========================================================= */

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const inputClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900";

const TABS = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "jadwal", label: "Jadwal" },
  { id: "absensi", label: "Absensi" },
  { id: "nilai", label: "Nilai" },
  { id: "pembayaran", label: "Pembayaran" },
];

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const potongJam = (jam) => (jam ? String(jam).slice(0, 5) : "");

const formatTanggal = (nilai, opsi) => {
  const [y, m, d] = String(nilai ?? "").slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "-";
  return new Date(y, m - 1, d).toLocaleDateString(
    "id-ID",
    opsi ?? { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  );
};

const bulanIni = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const STATUS_ABSEN = {
  H: "bg-emerald-100 text-emerald-700",
  T: "bg-orange-100 text-orange-700",
  S: "bg-amber-100 text-amber-700",
  I: "bg-sky-100 text-sky-700",
  A: "bg-rose-100 text-rose-700",
};

const STATUS_BAYAR = {
  lunas: ["Lunas", "bg-emerald-100 text-emerald-700"],
  cicil: ["Cicil", "bg-amber-100 text-amber-700"],
  belum_lunas: ["Belum lunas", "bg-rose-100 text-rose-700"],
};

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function Kosong({ children }) {
  return (
    <p className="px-3 py-8 text-center text-sm text-slate-400">{children}</p>
  );
}

function Stat({ label, nilai, warna }) {
  return (
    <div className={cardClass}>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${warna ?? "text-slate-800 dark:text-white"}`}>
        {nilai}
      </p>
    </div>
  );
}

function PortalSiswa() {
  const [tab, setTab] = useState(() => {
    const awal = new URLSearchParams(window.location.search).get("tab");
    return TABS.some((t) => t.id === awal) ? awal : "ringkasan";
  });

  // Pesan hasil pembayaran online dan tombol yang sedang diproses
  const [infoBayar, setInfoBayar] = useState(null); // { jenis: "ok" | "error" | "info", teks }
  const [membayar, setMembayar] = useState(null);

  // Satu cache per tab; { data, error, loading }
  const [state, setState] = useState({});
  const [bulan, setBulan] = useState(bulanIni());

  const muat = useCallback(async (kunci, url, params) => {
    setState((s) => ({ ...s, [kunci]: { ...s[kunci], loading: true, error: "" } }));
    try {
      const res = await api.get(url, { params });
      setState((s) => ({ ...s, [kunci]: { data: res.data, loading: false, error: "" } }));
    } catch (err) {
      setState((s) => ({
        ...s,
        [kunci]: {
          data: null,
          loading: false,
          error: err?.response?.data?.message ?? "Gagal memuat data.",
        },
      }));
    }
  }, []);

  // Setelah kembali dari Midtrans (?order_id=...), cek statusnya lalu muat ulang tagihan.
  useEffect(() => {
    const orderId = new URLSearchParams(window.location.search).get("order_id");
    if (!orderId) return;
    window.history.replaceState({}, "", "/portal");

    api
      .post(`saya/pembayaran/online/${encodeURIComponent(orderId)}/sinkron`)
      .then((res) => {
        const status = res.data?.data?.status;
        setInfoBayar({
          jenis: status === "sukses" ? "ok" : status === "pending" ? "info" : "error",
          teks: res.data?.message ?? "Status pembayaran diperbarui.",
        });
        muat("pembayaran", "saya/pembayaran");
      })
      .catch((err) =>
        setInfoBayar({
          jenis: "error",
          teks: err?.response?.data?.message ?? "Gagal memeriksa status pembayaran.",
        }),
      );
  }, [muat]);

  useEffect(() => {
    if (tab === "ringkasan") muat("ringkasan", "saya/ringkasan");
    if (tab === "jadwal") muat("jadwal", "saya/jadwal");
    if (tab === "nilai") muat("nilai", "saya/raport");
    if (tab === "pembayaran") muat("pembayaran", "saya/pembayaran");
  }, [tab, muat]);

  const bayarOnline = async (tagihan) => {
    setMembayar(tagihan.id);
    setInfoBayar(null);
    try {
      const res = await api.post(`saya/pembayaran/${tagihan.id}/online`);
      window.location.href = res.data.redirect_url;
    } catch (err) {
      setInfoBayar({
        jenis: "error",
        teks: err?.response?.data?.message ?? "Gagal memulai pembayaran online.",
      });
      setMembayar(null);
    }
  };

  useEffect(() => {
    if (tab === "absensi") muat("absensi", "saya/absensi", { bulan });
  }, [tab, bulan, muat]);

  const aktif = state[tab] ?? { loading: true };
  const hariIni = HARI[new Date().getDay()];

  const jadwalPerHari = useMemo(() => {
    const peta = new Map();
    (state.jadwal?.data?.data ?? []).forEach((j) => {
      if (!peta.has(j.hari)) peta.set(j.hari, []);
      peta.get(j.hari).push(j);
    });
    return [...peta.entries()];
  }, [state.jadwal]);

  const ringkasan = state.ringkasan?.data?.data;

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
              Portal Siswa
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Jadwal, absensi, nilai, dan tagihan Anda dalam satu tempat.
            </p>
          </div>

          <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
                  tab === t.id
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {infoBayar && (
            <div
              className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
                infoBayar.jenis === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : infoBayar.jenis === "info"
                    ? "border-sky-200 bg-sky-50 text-sky-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {infoBayar.teks}
            </div>
          )}

          {aktif.error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {aktif.error}
            </div>
          )}

          {/* ===================== RINGKASAN ===================== */}
          {tab === "ringkasan" && ringkasan && (
            <div className="space-y-4">
              <div className={cardClass}>
                <p className="text-lg font-semibold text-slate-800 dark:text-white">
                  {ringkasan.nama}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  NIS {ringkasan.nis} • Kelas {ringkasan.nama_kelas}
                  {ringkasan.jurusan ? ` ${ringkasan.jurusan}` : ""}
                  {ringkasan.semester ? ` • ${ringkasan.semester}` : ""}
                </p>
                {ringkasan.wali_kelas && (
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Wali kelas: {ringkasan.wali_kelas}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <Stat label="Hadir" nilai={ringkasan.absensi?.hadir ?? 0} warna="text-emerald-600" />
                <Stat label="Terlambat" nilai={ringkasan.absensi?.terlambat ?? 0} warna="text-orange-600" />
                <Stat
                  label="Sakit / Izin"
                  nilai={(ringkasan.absensi?.sakit ?? 0) + (ringkasan.absensi?.izin ?? 0)}
                  warna="text-amber-600"
                />
                <Stat label="Alpa" nilai={ringkasan.absensi?.alpa ?? 0} warna="text-rose-600" />
                <Stat
                  label="Tagihan belum lunas"
                  nilai={rupiah(ringkasan.pembayaran?.total_belum_lunas)}
                />
              </div>
              <p className="text-xs text-slate-400">
                Absensi dihitung pada semester berjalan. Hari Minggu dan hari
                libur tidak dihitung.
              </p>
            </div>
          )}

          {/* ===================== JADWAL ===================== */}
          {tab === "jadwal" && (
            <div className="space-y-4">
              {!aktif.loading && jadwalPerHari.length === 0 && !aktif.error && (
                <div className={cardClass}>
                  <Kosong>Jadwal pelajaran kelas Anda belum tersedia.</Kosong>
                </div>
              )}
              {jadwalPerHari.map(([hari, daftar]) => (
                <div
                  key={hari}
                  className={`${cardClass} ${
                    hari === hariIni ? "ring-2 ring-sky-500/40" : ""
                  }`}
                >
                  <h2 className="mb-3 text-base font-semibold text-slate-800 dark:text-white">
                    {hari}
                    {hari === hariIni && (
                      <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700">
                        Hari ini
                      </span>
                    )}
                  </h2>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {daftar.map((j) => (
                      <li key={j.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-100">
                            {j.nama_mapel}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {j.nama_guru}
                          </p>
                        </div>
                        <span className="whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                          {potongJam(j.jam_mulai)} - {potongJam(j.jam_selesai)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* ===================== ABSENSI ===================== */}
          {tab === "absensi" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-sm font-medium text-slate-600 dark:text-slate-300" htmlFor="ps-bulan">
                  Bulan
                </label>
                <input
                  id="ps-bulan"
                  type="month"
                  className={inputClass}
                  value={bulan}
                  onChange={(e) => e.target.value && setBulan(e.target.value)}
                />
              </div>

              {state.absensi?.data?.ringkas && (
                <div className="flex flex-wrap gap-2 text-xs font-medium">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">
                    Hadir {state.absensi.data.ringkas.hadir}
                  </span>
                  <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-700">
                    Terlambat {state.absensi.data.ringkas.terlambat}
                  </span>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                    Sakit {state.absensi.data.ringkas.sakit}
                  </span>
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">
                    Izin {state.absensi.data.ringkas.izin}
                  </span>
                  <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-700">
                    Alpa {state.absensi.data.ringkas.alpa}
                  </span>
                </div>
              )}

              <div className={`${cardClass} overflow-x-auto`}>
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="px-3 py-2 font-medium">Tanggal</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Masuk</th>
                      <th className="px-3 py-2 font-medium">Pulang</th>
                      <th className="px-3 py-2 font-medium">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(state.absensi?.data?.data ?? []).map((a) => (
                      <tr key={a.tanggal} className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                        <td className="whitespace-nowrap px-3 py-2">{formatTanggal(a.tanggal)}</td>
                        <td className="px-3 py-2">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_ABSEN[a.kode] ?? "bg-slate-100 text-slate-600"}`}>
                            {a.nama_status}
                          </span>
                        </td>
                        <td className="px-3 py-2 tabular-nums">{potongJam(a.jam_masuk) || "-"}</td>
                        <td className="px-3 py-2 tabular-nums">{potongJam(a.jam_keluar) || "-"}</td>
                        <td className="px-3 py-2">{a.keterangan || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!aktif.loading && (state.absensi?.data?.data ?? []).length === 0 && !aktif.error && (
                  <Kosong>Belum ada catatan absensi pada bulan ini.</Kosong>
                )}
              </div>
            </div>
          )}

          {/* ===================== NILAI ===================== */}
          {tab === "nilai" && state.nilai?.data?.data && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat label="Semester" nilai={state.nilai.data.data.nama_semester} />
                <Stat label="Rata-rata" nilai={Number(state.nilai.data.data.rata_rata || 0).toFixed(1)} />
                <Stat label="Predikat" nilai={state.nilai.data.data.predikat || "-"} />
                <Stat
                  label="Peringkat"
                  nilai={`${state.nilai.data.data.peringkat} / ${state.nilai.data.data.jumlah_siswa}`}
                />
              </div>

              <div className={`${cardClass} overflow-x-auto`}>
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="px-3 py-2 font-medium">Mata pelajaran</th>
                      <th className="px-3 py-2 text-right font-medium">Nilai akhir</th>
                      <th className="px-3 py-2 font-medium">Predikat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.nilai.data.data.mapel.map((m) => (
                      <tr key={m.mata_pelajaran_id} className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                        <td className="px-3 py-2 font-medium">{m.nama_mapel}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{Number(m.nilai_akhir || 0).toFixed(1)}</td>
                        <td className="px-3 py-2">{m.predikat}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {state.nilai.data.data.mapel.length === 0 && (
                  <Kosong>Belum ada nilai pada semester ini.</Kosong>
                )}
              </div>

              <p className="text-xs text-slate-400">
                Raport resmi dicetak oleh wali kelas.
              </p>
            </div>
          )}

          {/* ===================== PEMBAYARAN ===================== */}
          {tab === "pembayaran" && state.pembayaran?.data && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat label="Lunas" nilai={state.pembayaran.data.ringkas.lunas} warna="text-emerald-600" />
                <Stat label="Cicil" nilai={state.pembayaran.data.ringkas.cicil} warna="text-amber-600" />
                <Stat label="Belum lunas" nilai={state.pembayaran.data.ringkas.belum_lunas} warna="text-rose-600" />
                <Stat label="Sisa tagihan" nilai={rupiah(state.pembayaran.data.ringkas.total_belum_lunas)} />
              </div>

              <div className={`${cardClass} overflow-x-auto`}>
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="px-3 py-2 font-medium">Jenis</th>
                      <th className="px-3 py-2 font-medium">Tahun ajaran</th>
                      <th className="px-3 py-2 text-right font-medium">Tagihan</th>
                      <th className="px-3 py-2 text-right font-medium">Dibayar</th>
                      <th className="px-3 py-2 text-right font-medium">Sisa</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Terakhir bayar</th>
                      <th className="px-3 py-2 font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.pembayaran.data.data.map((p) => {
                      const [label, warna] = STATUS_BAYAR[p.status] ?? [p.status, "bg-slate-100 text-slate-600"];
                      return (
                        <tr key={p.id} className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                          <td className="px-3 py-2 font-medium">{p.nama_jenis}</td>
                          <td className="px-3 py-2">{p.nama_tahun}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{rupiah(p.nominal)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{rupiah(p.dibayar)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{rupiah(p.sisa)}</td>
                          <td className="px-3 py-2">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${warna}`}>{label}</span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            {p.tanggal_pembayaran ? formatTanggal(p.tanggal_pembayaran, { day: "numeric", month: "short", year: "numeric" }) : "-"}
                          </td>
                          <td className="px-3 py-2">
                            {state.pembayaran.data.midtrans_aktif && p.sisa > 0 ? (
                              p.online_url ? (
                                <a
                                  href={p.online_url}
                                  className="inline-block whitespace-nowrap rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
                                >
                                  Lanjutkan pembayaran
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  disabled={membayar === p.id}
                                  onClick={() => bayarOnline(p)}
                                  className="whitespace-nowrap rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
                                >
                                  {membayar === p.id ? "Memproses..." : "Bayar online"}
                                </button>
                              )
                            ) : (
                              <span className="text-xs text-slate-400">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {state.pembayaran.data.data.length === 0 && (
                  <Kosong>Belum ada tagihan atau pembayaran.</Kosong>
                )}
              </div>
            </div>
          )}

          {aktif.loading && !aktif.error && (
            <p className="py-6 text-center text-sm text-slate-400">Memuat...</p>
          )}
        </div>
      </div>
    </Main>
  );
}

export default PortalSiswa;
