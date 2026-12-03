import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  FileCheck2,
  UserCheck,
  ShieldCheck,
  MapPin,
  Award,
  CalendarClock,
} from "lucide-react";
import api from "../../../utils/repositories"; // Sesuaikan path repository Anda
import Main from "./components/Main";
import { usePengaturanPPDB, formatTanggal } from "../usePengaturanPPDB";

// Varian animasi untuk kontainer & item (Stagger effect)
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

export default function StatusSeleksi() {
  const navigate = useNavigate();
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);
  const [calonSiswa, setCalonSiswa] = useState({});
  const [pendaftaran, setPendaftaran] = useState({});
  const [mengirimLapor, setMengirimLapor] = useState(false);
  const { pengaturan } = usePengaturanPPDB();
  const sudahLaporDiri = Boolean(pendaftaran?.lapor_diri_at);

  // ============================================================
  // USERNAME & FETCH DATA (Sesuai DashboardPPDB)
  // ============================================================
  const getUsername = () => {
    const storedUsername = localStorage.getItem("username");
    if (!storedUsername) return null;
    try {
      return JSON.parse(storedUsername);
    } catch {
      return storedUsername;
    }
  };

  const getUserData = useCallback(async () => {
    const username = getUsername();
    if (!username) {
      setLoading(false);
      navigate("/ppdb/login", { replace: true });
      return;
    }
    try {
      let response = await api.get(`ppdb/user/${username}`, {
        withCredentials: true,
      });
      setUser(response.data.data || {});
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  }, [navigate]);

  const getPendaftaran = useCallback(async () => {
    const username = getUsername();
    if (!username) {
      setLoading(false);
      navigate("/ppdb/login", { replace: true });
      return;
    }
    try {
      let response = await api.get(`ppdb/pendaftaran/${username}`, {
        withCredentials: true,
      });
      setPendaftaran(response.data.data || {});
    } catch (error) {
      console.error("Error fetching pendaftaran data:", error);
    }
  }, [navigate]);

  const getDataCalonSiswa = useCallback(async () => {
    const username = getUsername();
    if (!username) {
      setLoading(false);
      navigate("/ppdb/login", { replace: true });
      return;
    }
    try {
      setLoading(true);
      let response = await api.get(`ppdb/data-siswa/${username}`, {
        withCredentials: true,
      });
      setCalonSiswa(response.data.data || {});
    } catch (error) {
      console.error("Error fetching calon siswa data:", error);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    getDataCalonSiswa();
    getUserData();
    getPendaftaran();
  }, [getUserData, getDataCalonSiswa, getPendaftaran]);

  const handleLaporDiri = async () => {
    setMengirimLapor(true);
    try {
      await api.post("ppdb/lapor-diri", {}, { withCredentials: true });
      await getPendaftaran();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Lapor diri gagal",
        text:
          error?.response?.data?.message ||
          "Terjadi kesalahan, silakan coba lagi.",
        confirmButtonText: "Tutup",
      });
    } finally {
      setMengirimLapor(false);
    }
  };

  // ============================================================
  // LOGIKA STATUS & TAHAPAN DINAMIS (Persis DashboardPPDB)
  // ============================================================
  const hasDataSiswa = Boolean(
    calonSiswa &&
    typeof calonSiswa === "object" &&
    Object.keys(calonSiswa).length > 0,
  );

  // Alur seleksi:
  //  - status_verifikasi: verifikasi berkas, data diri, dan data orang tua
  //  - status_kelulusan : "Proses" setelah Diverifikasi (menunggu tes tatap muka),
  //                       lalu "Lulus" atau "Tidak_lulus" sebagai hasil tes
  const isVerifikasiOk = pendaftaran?.status_verifikasi === "Diverifikasi";
  const hasilTes = pendaftaran?.status_kelulusan;
  const isLulus = isVerifikasiOk && hasilTes === "Lulus";
  const isTidakLulus = isVerifikasiOk && hasilTes === "Tidak_lulus";
  const isMenungguTes = isVerifikasiOk && !isLulus && !isTidakLulus;

  const getStepStatus = (stepName) => {
    if (stepName === "Pendaftaran Akun") {
      return "completed";
    }

    if (stepName === "Pengisian Biodata & Berkas") {
      return hasDataSiswa ? "completed" : "current";
    }

    if (stepName === "Verifikasi Berkas Panitia") {
      if (!hasDataSiswa) return "upcoming";
      return isVerifikasiOk ? "completed" : "current";
    }

    if (stepName === "Tes Seleksi / Wawancara") {
      if (!isVerifikasiOk) return "upcoming";
      if (isLulus) return "completed";
      if (isTidakLulus) return "failed"; // alur berhenti di tahap ini
      return "current";
    }

    if (stepName === "Pengumuman Hasil Akhir") {
      return isLulus ? "completed" : "upcoming";
    }

    return "upcoming";
  };

  const stepsList = [
    { title: "Pendaftaran Akun", status: getStepStatus("Pendaftaran Akun") },
    {
      title: "Pengisian Biodata & Berkas",
      status: getStepStatus("Pengisian Biodata & Berkas"),
    },
    {
      title: "Verifikasi Berkas Panitia",
      status: getStepStatus("Verifikasi Berkas Panitia"),
    },
    {
      title: "Tes Seleksi / Wawancara",
      status: getStepStatus("Tes Seleksi / Wawancara"),
    },
    {
      title: "Pengumuman Hasil Akhir",
      status: getStepStatus("Pengumuman Hasil Akhir"),
    },
  ];

  const completedCount = stepsList.filter(
    (s) => s.status === "completed",
  ).length;
  const currentStageIndicator = Math.min(
    completedCount + (stepsList.some((s) => s.status === "current") ? 1 : 0),
    5,
  );

  const isDiterima = isLulus;

  const statusBanner = isLulus
    ? { kelas: "bg-emerald-600", ikon: "ok", judul: "SELAMAT! ANDA DINYATAKAN LULUS SELEKSI" }
    : isTidakLulus
      ? { kelas: "bg-rose-600", ikon: "tolak", judul: "BELUM LOLOS TES SELEKSI / WAWANCARA" }
      : pendaftaran?.status_verifikasi === "Ditolak"
        ? { kelas: "bg-rose-600", ikon: "tolak", judul: "VERIFIKASI BERKAS DITOLAK" }
        : isMenungguTes
          ? { kelas: "bg-blue-600", ikon: "tunggu", judul: "BERKAS TERVERIFIKASI, MENUNGGU TES TATAP MUKA" }
          : { kelas: "bg-amber-500", ikon: "tunggu", judul: "BERKAS DALAM PROSES VERIFIKASI" };

  return (
    <Main>
      {" "}
      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-16">
        {/* Header / Hero */}
        <section className="bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white py-12 px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-4xl mx-auto text-center space-y-2"
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 text-xs font-medium backdrop-blur-md">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              Portal Pengumuman Status Seleksi PPDB
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Cek Status Kelulusan Anda
            </h1>
          </motion.div>
        </section>

        {/* Main Container */}
        <main className="max-w-4xl mx-auto px-4 sm:px-6 -mt-6 space-y-6">
          {/* KARTU 1: TAHAPAN PENDAFTARAN PPDB DENGAN ANIMASI STAGGER */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Tahapan Pendaftaran PPDB
              </h2>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                Tahap {currentStageIndicator} dari 5
              </span>
            </div>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              {stepsList.map((step, idx) => {
                const isCompleted = step.status === "completed";
                const isCurrent = step.status === "current";
                const isFailed = step.status === "failed";

                return (
                  <motion.div
                    key={idx}
                    variants={itemVariants}
                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                    className={`p-4 rounded-2xl border flex flex-col items-center text-center justify-between gap-3 transition-colors ${
                      isFailed
                        ? "bg-rose-50/50 border-rose-500 ring-2 ring-rose-500/10 shadow-xs"
                        : isCurrent
                        ? "bg-blue-50/50 border-blue-600 ring-2 ring-blue-600/10 shadow-xs"
                        : isCompleted
                          ? "bg-emerald-50/30 border-emerald-300"
                          : "bg-slate-50/50 border-slate-200 opacity-60"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isFailed
                          ? "bg-rose-600 text-white shadow-xs"
                          : isCompleted
                          ? "bg-emerald-600 text-white shadow-xs"
                          : isCurrent
                            ? "bg-blue-600 text-white shadow-xs"
                            : "bg-slate-200 text-slate-400"
                      }`}
                    >
                      {isFailed ? (
                        <XCircle className="w-5 h-5" />
                      ) : isCompleted ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : isCurrent ? (
                        <Clock className="w-4 h-4 animate-spin" />
                      ) : (
                        <span className="text-xs font-bold">{idx + 1}</span>
                      )}
                    </div>
                    <span
                      className={`text-xs font-semibold leading-snug ${isCurrent ? "text-blue-700 font-bold" : "text-slate-800"}`}
                    >
                      {step.title}
                    </span>
                  </motion.div>
                );
              })}
            </motion.div>
          </motion.div>

          {/* KARTU 2: STATUS HASIL SELEKSI */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm"
          >
            {/* Banner Status Header */}
            <div
              className={`px-6 py-5 flex items-center gap-3.5 text-white ${statusBanner.kelas}`}
            >
              {statusBanner.ikon === "ok" && (
                <CheckCircle2 className="w-8 h-8 shrink-0" />
              )}
              {statusBanner.ikon === "tolak" && (
                <XCircle className="w-8 h-8 shrink-0" />
              )}
              {statusBanner.ikon === "tunggu" && (
                <Clock className="w-8 h-8 shrink-0" />
              )}
              <div>
                <p className="text-xs uppercase tracking-wider opacity-90 font-medium">
                  Status Hasil Seleksi
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  {statusBanner.judul}
                </h2>
              </div>
            </div>

            {/* Detail Informasi Siswa */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-xs text-slate-400 block font-medium">
                    No. Pendaftaran / NISN
                  </span>
                  <span className="font-bold text-slate-900 text-base">
                    {loading ? "Loading..." : user.username || "-"} /{" "}
                    {calonSiswa?.calon_siswa?.nisn || "-"}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-xs text-slate-400 block font-medium">
                    Nama Lengkap
                  </span>
                  <span className="font-bold text-slate-900 text-base">
                    {loading
                      ? "Loading..."
                      : calonSiswa?.calon_siswa?.nama_lengkap ||
                        user.nama_lengkap ||
                        "-"}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-xs text-slate-400 block font-medium">
                    Tahun Ajaran
                  </span>
                  <span className="font-bold text-blue-700 flex items-center gap-1.5 mt-0.5 text-sm sm:text-base">
                    <Award className="w-4 h-4 shrink-0" />
                    {pengaturan.tahun_ajaran}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-xs text-slate-400 block font-medium">
                    Asal Sekolah
                  </span>
                  <span className="font-semibold text-slate-800 text-base">
                    {calonSiswa?.calon_siswa?.sekolah_asal || "-"}
                  </span>
                </div>

                {pendaftaran?.catatan_verifikasi && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1 sm:col-span-2">
                    <span className="text-xs text-slate-400 block font-medium">
                      Catatan Panitia
                    </span>
                    <span className="font-medium text-slate-800 text-sm">
                      {pendaftaran.catatan_verifikasi}
                    </span>
                  </div>
                )}
              </div>

              {/* Keterangan Skor / Jarak */}
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-blue-800">
                    Keterangan Skor / Pemeringkatan
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {pendaftaran?.keterangan_skor ||
                      "Jarak Domisili & Verifikasi Berkas Sesuai Ketentuan Zonasi"}
                  </p>
                </div>
              </div>

              {/* Catatan Panitia */}
              <div className="text-xs sm:text-sm text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-200/70 leading-relaxed">
                <strong className="text-slate-800">Catatan Panitia: </strong>
                {pendaftaran?.catatan_verifikasi ||
                  "Seluruh berkas persyaratan telah diperiksa dan disesuaikan dengan ketentuan panitia seleksi."}
              </div>

              {/* Tombol Cetak / Unduh Bukti */}
              <div className="pt-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shadow-md"
                >
                  <Printer className="w-4 h-4" />
                  Cetak / Unduh Bukti Kelulusan
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* KARTU: INFORMASI TES TATAP MUKA (setelah berkas terverifikasi) */}
          {isMenungguTes && (
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-white border border-blue-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-3"
            >
              <h3 className="text-base font-bold text-slate-900">
                Tes Seleksi / Wawancara Tatap Muka
              </h3>
              <p className="text-sm text-slate-600">
                Berkas, data diri, dan data orang tua Anda sudah terverifikasi.
                Langkah berikutnya adalah tes tatap muka. Unduh kartu peserta
                di{" "}
                <Link
                  to="/ppdb/dashboard"
                  className="font-semibold text-blue-700 underline"
                >
                  dashboard PPDB
                </Link>{" "}
                dan bawa saat tes.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-400 block font-medium">
                    Jadwal
                  </span>
                  <span className="font-semibold text-slate-800">
                    {pengaturan.tanggal_tes
                      ? `${formatTanggal(pengaturan.tanggal_tes)}${pengaturan.jam_tes ? `, ${pengaturan.jam_tes}` : ""}`
                      : "Menunggu jadwal dari panitia"}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-400 block font-medium">
                    Lokasi
                  </span>
                  <span className="font-semibold text-slate-800">
                    {pengaturan.lokasi_tes || "Menunggu informasi dari panitia"}
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* KARTU 3: INFORMASI DAFTAR ULANG (Khusus jika Diterima) */}
          {isDiterima && (
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-white border border-emerald-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2.5 text-emerald-700">
                <CalendarClock className="w-6 h-6" />
                <h3 className="font-bold text-base sm:text-lg">
                  Informasi Daftar Ulang (Lapor Diri)
                </h3>
              </div>

              {pendaftaran?.nis_siswa && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-900">
                  Akun siswa Anda sudah dibuat. Masuk di{" "}
                  <Link to="/login" className="font-semibold underline">
                    halaman login siswa
                  </Link>{" "}
                  dengan NIS <strong>{pendaftaran.nis_siswa}</strong> sebagai
                  username dan kata sandi yang sama dengan akun PPDB Anda.
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900 font-medium">
                {pengaturan.batas_lapor_diri ? (
                  <>
                    <strong>Batas Akhir Lapor Diri:</strong>{" "}
                    {formatTanggal(pengaturan.batas_lapor_diri)}. Peserta yang
                    tidak melakukan lapor diri dianggap mengundurkan diri.
                  </>
                ) : (
                  <>Jadwal lapor diri akan diinformasikan oleh panitia sekolah.</>
                )}
              </div>

              <div className="text-xs sm:text-sm text-slate-600 space-y-2">
                <p className="font-semibold text-slate-800">
                  Dokumen Persyaratan Wajib yang Dibawa ke Sekolah:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Scan & Fotokopi Ijazah / SKL Asli</li>
                  <li>Kartu Keluarga (KK) Asli & Fotokopi</li>
                  <li>Akta Kelahiran & KTP Orang Tua / Wali</li>
                  <li>Pas Foto berwarna terbaru latar belakang merah/biru</li>
                </ul>
              </div>

              {sudahLaporDiri ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2">
                  <UserCheck className="w-5 h-5 shrink-0" />
                  Konfirmasi Lapor Diri Online Berhasil Tercatat!
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  type="button"
                  onClick={handleLaporDiri}
                  disabled={mengirimLapor}
                  className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <FileCheck2 className="w-5 h-5" />
                  {mengirimLapor
                    ? "Menyimpan..."
                    : "Konfirmasi Lapor Diri Online Sekarang"}
                </motion.button>
              )}
            </motion.div>
          )}
        </main>
      </div>
    </Main>
  );
}
