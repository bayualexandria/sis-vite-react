import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Bell,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock,
  Menu,
  Sparkles,
} from "lucide-react";
import Main from "./components/Main";
import api from "../../../utils/repositories";
import KartuUjianModal from "./KartuUjianPPDB";
import { usePengaturanPPDB, formatTanggal, formatRentang } from "../usePengaturanPPDB";

export default function DashboardPPDB() {
  const navigate = useNavigate();
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);
  const [calonSiswa, setCalonSiswa] = useState({});
  const [pendaftaran, setPendaftaran] = useState({});
  const [showKartuModal, setShowKartuModal] = useState(false);
  const { pengaturan } = usePengaturanPPDB();

  // ============================================================
  // USERNAME & FETCH DATA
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

  // ============================================================
  // LOGIKA STATUS DINAMIS BERDASARKAN DATA
  // ============================================================

  const hasDataSiswa = Boolean(
    calonSiswa &&
    typeof calonSiswa === "object" &&
    Object.keys(calonSiswa).length > 0,
  );

  const hasPendaftaran = Boolean(
    pendaftaran &&
    typeof pendaftaran === "object" &&
    Object.keys(pendaftaran).length > 0,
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

  // Konfigurasi status verifikasi berdasarkan pendaftaran & keberadaan datanya
  const getVerificationConfig = () => {
    // Jika data pendaftaran tidak ada / kosong
    if (!hasPendaftaran) {
      return {
        text: "Mohon untuk mengisi formulir biodata dan berkas",
        badgeClass: "bg-amber-100 text-amber-800",
        iconBgClass: "bg-amber-50 text-amber-600",
        IconComponent: AlertCircle,
        description: "Silakan lengkapi data mandiri Anda terlebih dahulu.",
      };
    }

    const statusVerifikasi = pendaftaran?.status_verifikasi || "Pending";

    let text = "Verifikasi berkas: Pending";
    let badgeClass = "bg-amber-100 text-amber-800";
    let iconBgClass = "bg-amber-50 text-amber-600";
    let IconComponent = Clock;
    let description = "Berkas, data diri, dan data orang tua sedang diperiksa panitia.";

    if (statusVerifikasi === "Ditolak") {
      text = "Verifikasi berkas ditolak";
      badgeClass = "bg-rose-100 text-rose-800";
      iconBgClass = "bg-rose-50 text-rose-600";
      IconComponent = AlertCircle;
      description = "Silakan perbaiki dan isi ulang formulir pendaftaran Anda.";
    } else if (isLulus) {
      text = "Lulus seleksi";
      badgeClass = "bg-emerald-100 text-emerald-800";
      iconBgClass = "bg-emerald-50 text-emerald-600";
      IconComponent = CheckCircle2;
      description = "Selamat! Lihat halaman Status Seleksi untuk langkah berikutnya.";
    } else if (isTidakLulus) {
      text = "Tidak lulus tes seleksi";
      badgeClass = "bg-rose-100 text-rose-800";
      iconBgClass = "bg-rose-50 text-rose-600";
      IconComponent = AlertCircle;
      description = "Pendaftaran berhenti di tahap Tes Seleksi / Wawancara.";
    } else if (isMenungguTes) {
      text = "Berkas terverifikasi";
      badgeClass = "bg-blue-100 text-blue-800";
      iconBgClass = "bg-blue-50 text-blue-600";
      IconComponent = CheckCircle2;
      description = "Langkah berikutnya: tes seleksi / wawancara tatap muka.";
    }

    if (pendaftaran?.catatan_verifikasi) {
      description = `Catatan: ${pendaftaran.catatan_verifikasi}`;
    }

    return { text, badgeClass, iconBgClass, IconComponent, description };
  };

  const verificationConfig = getVerificationConfig();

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

  const studentData = {
    jalur: calonSiswa.jalur_pendaftaran || "Pendaftaran Reguler",
    progres: Math.round(
      ([
        "Pendaftaran Akun",
        "Pengisian Biodata & Berkas",
        "Verifikasi Berkas Panitia",
        "Tes Seleksi / Wawancara",
        "Pengumuman Hasil Akhir",
      ].filter((nama) => getStepStatus(nama) === "completed").length /
        5) *
        100,
    ),
  };

  const timelineSteps = [
    {
      title: "Pendaftaran Akun",
      status: getStepStatus("Pendaftaran Akun"),
      date: formatRentang(pengaturan.pendaftaran_mulai, pengaturan.pendaftaran_selesai) || "Jadwal menyusul",
    },
    {
      title: "Pengisian Biodata & Berkas",
      status: getStepStatus("Pengisian Biodata & Berkas"),
      date: pengaturan.pendaftaran_selesai
        ? `Sampai ${formatTanggal(pengaturan.pendaftaran_selesai)}`
        : "Jadwal menyusul",
    },
    {
      title: "Verifikasi Berkas Panitia",
      status: getStepStatus("Verifikasi Berkas Panitia"),
      date: pengaturan.pendaftaran_selesai
        ? `Setelah ${formatTanggal(pengaturan.pendaftaran_selesai)}`
        : "Jadwal menyusul",
    },
    {
      title: "Tes Seleksi / Wawancara",
      status: getStepStatus("Tes Seleksi / Wawancara"),
      date: formatTanggal(pengaturan.tanggal_tes) || "Jadwal menyusul",
    },
    {
      title: "Pengumuman Hasil Akhir",
      status: getStepStatus("Pengumuman Hasil Akhir"),
      date: formatTanggal(pengaturan.tanggal_pengumuman) || "Jadwal menyusul",
    },
  ];

  const IconComponent = verificationConfig.IconComponent;

  return (
    <Main>
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* TOP NAVBAR */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button className="lg:hidden p-2 bg-slate-100 rounded-xl text-slate-600 hover:bg-slate-200">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Dashboard Utama
              </h2>
              <p className="text-xs text-slate-500">
                Tahun Ajaran {pengaturan.tahun_ajaran}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative p-2.5 bg-slate-100 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-blue-600 rounded-full border-2 border-white" />
            </button>
          </div>
        </header>

        {/* CONTENT BODY */}
        <main className="p-6 lg:p-10 space-y-8 max-w-7xl mx-auto w-full">
          {/* BANNER WELCOME */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-600/10"
          >
            <div className="relative z-10 max-w-xl space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md border border-white/20 text-blue-200 text-xs font-semibold rounded-full">
                <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                Selamat Datang Kembali
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold leading-snug">
                Halo, {loading ? "Loading..." : user.nama_lengkap || "User"}! 👋
              </h3>
              <p className="text-sm text-blue-100/90 leading-relaxed">
                {!hasDataSiswa
                  ? "Silakan lengkapi biodata dan unggah berkas pendaftaran Anda untuk melanjutkan proses seleksi."
                  : isLulus
                    ? "Selamat, Anda dinyatakan lulus seleksi. Buka halaman Status Seleksi untuk informasi NIS dan lapor diri."
                    : isTidakLulus
                      ? "Anda belum lolos tes seleksi / wawancara. Terima kasih sudah mengikuti PPDB."
                      : isMenungguTes
                        ? "Berkas Anda sudah terverifikasi. Unduh kartu peserta dan ikuti tes tatap muka sesuai jadwal."
                        : "Berkas pendaftaran Anda saat ini sedang dalam proses pemeriksaan oleh panitia PPDB. Pastikan untuk mengecek pengumuman secara berkala."}
              </p>
            </div>
            <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          </motion.div>

          {/* GRID KARTU STATISTIK & STATUS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Status Pendaftaran / Verifikasi */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Status Berkas
                </span>
                <div
                  className={`p-2 rounded-xl ${verificationConfig.iconBgClass}`}
                >
                  <IconComponent className="w-5 h-5" />
                </div>
              </div>
              <div className="space-y-2">
                <span
                  className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${verificationConfig.badgeClass}`}
                >
                  {verificationConfig.text}
                </span>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {verificationConfig.description}
                </p>
              </div>
            </motion.div>

            {/* Jalur Pendaftaran */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Jalur PPDB
                </span>
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <GraduationCap className="w-5 h-5" />
                </div>
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  {studentData.jalur}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Nomor: {loading ? "Loading..." : user.username || "N/A"}
                </p>
              </div>
            </motion.div>

            {/* Progres Pendaftaran */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Progres Kelengkapan
                </span>
                <span className="text-sm font-bold text-blue-600">
                  {studentData.progres}%
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${studentData.progres}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="bg-blue-600 h-full rounded-full"
                />
              </div>
              <p className="text-xs text-slate-500">
                {!hasDataSiswa
                  ? "Langkah berikutnya: Isi Biodata & Berkas"
                  : isLulus
                    ? "Langkah berikutnya: Lapor Diri"
                    : isTidakLulus
                      ? "Alur pendaftaran selesai"
                      : isMenungguTes
                        ? "Langkah berikutnya: Tes Seleksi / Wawancara"
                        : "Langkah berikutnya: Verifikasi Berkas"}
              </p>
            </motion.div>
          </div>

          {/* MAIN SECTION: TIMELINE & QUICK ACTIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* TIMELINE ALUR PENDAFTARAN */}
            <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Alur Pendaftaran PPDB
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tahapan seleksi calon peserta didik
                  </p>
                </div>
              </div>

              <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
                {timelineSteps.map((step, idx) => {
                  const isCompleted = step.status === "completed";
                  const isCurrent = step.status === "current";
                  const isFailed = step.status === "failed";

                  return (
                    <div key={idx} className="relative flex items-start gap-4">
                      {/* Circle Dot Indicator */}
                      <div
                        className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-white ${
                          isFailed
                            ? "border-rose-500 text-rose-500"
                            : isCompleted
                            ? "border-emerald-500 text-emerald-500"
                            : isCurrent
                              ? "border-blue-600 text-blue-600 ring-4 ring-blue-50"
                              : "border-slate-300 text-slate-300"
                        }`}
                      >
                        {isFailed ? (
                          <AlertCircle className="w-4 h-4 fill-rose-500 text-white" />
                        ) : isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 fill-emerald-500 text-white" />
                        ) : (
                          <div
                            className={`w-2 h-2 rounded-full ${
                              isCurrent
                                ? "bg-blue-600 animate-ping"
                                : "bg-transparent"
                            }`}
                          />
                        )}
                      </div>

                      {/* Content Detail */}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4
                            className={`text-sm font-semibold ${
                              isFailed
                                ? "text-rose-600 font-bold"
                                : isCurrent
                                ? "text-blue-600 font-bold"
                                : "text-slate-800"
                            }`}
                          >
                            {step.title}
                          </h4>
                          <span className="text-xs text-slate-400 font-medium">
                            {step.date}
                          </span>
                        </div>
                        {isFailed && (
                          <p className="text-xs text-rose-700 mt-1 bg-rose-50/60 p-2.5 rounded-xl border border-rose-100">
                            Anda belum lolos tes seleksi / wawancara. Alur
                            pendaftaran berhenti di tahap ini.
                          </p>
                        )}
                        {isCurrent && (
                          <p className="text-xs text-slate-500 mt-1 bg-blue-50/60 p-2.5 rounded-xl border border-blue-100">
                            {step.title === "Pengisian Biodata & Berkas"
                              ? "Silakan lengkapi formulir biodata dan berkas pendaftaran Anda."
                              : step.title === "Tes Seleksi / Wawancara"
                                ? "Berkas Anda terverifikasi. Bersiap mengikuti tes seleksi / wawancara tatap muka sesuai jadwal."
                                : "Berkas Anda sedang dalam proses verifikasi tim administratif."}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* QUICK ACTIONS & PENGUMUMAN */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
                <h4 className="text-sm font-bold text-slate-900">
                  Kartu Peserta
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Cetak kartu tanda peserta PPDB sebagai syarat mengikuti tes
                  seleksi offline/online.
                </p>
                {/* 2. Update tombol Unduh Kartu Ujian */}
                <button
                  onClick={() => setShowKartuModal(true)}
                  disabled={!isVerifikasiOk}
                  className={`w-full py-3 px-4 font-medium text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-md ${
                    isVerifikasiOk
                      ? "bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isVerifikasiOk
                      ? "Unduh Kartu Ujian (PDF)"
                      : hasDataSiswa
                        ? "Tersedia setelah berkas terverifikasi"
                        : "Lengkapi Biodata untuk Unduh"}
                  </span>
                </button>
              </div>

              <div className="bg-amber-50/60 border border-amber-200/80 p-6 rounded-3xl space-y-3">
                <div className="flex items-center gap-2 text-amber-800">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Informasi Penting
                  </h4>
                </div>
                <p className="text-xs text-amber-900/80 leading-relaxed">
                  {pengaturan.pendaftaran_selesai ? (
                    <>
                      Pendaftaran PPDB ditutup pada{" "}
                      <strong>
                        {formatTanggal(pengaturan.pendaftaran_selesai)}
                      </strong>
                      . Pastikan seluruh berkas sudah lengkap sebelum tanggal
                      tersebut.
                    </>
                  ) : (
                    <>Jadwal PPDB akan diumumkan oleh panitia sekolah.</>
                  )}
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
      <KartuUjianModal
        isOpen={showKartuModal}
        onClose={() => setShowKartuModal(false)}
        user={user}
        calonSiswa={calonSiswa}
        pendaftaran={pendaftaran}
        
      />
    </Main>
  );
}
