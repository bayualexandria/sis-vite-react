import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Main from "../components/Main/Main";
import api from "../utils/repositories";

/* =========================================================
   ICONS
========================================================= */

const Icons = {
  Users: ({ className = "w-6 h-6" }) => (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
      />
      <circle cx="9" cy="7" r="4" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M22 21v-2a4 4 0 0 3-3.87M16 3.13a4 4 0 0 1 0 7.75"
      />
    </svg>
  ),

  Student: ({ className = "w-6 h-6" }) => (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 10.5 12 5l9 5.5-9 5.5-9-5.5Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 13.2V17c0 1.5 2.24 3 5 3s5-1.5 5-3v-3.8"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 10.5v5" />
    </svg>
  ),

  Book: ({ className = "w-6 h-6" }) => (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"
      />
    </svg>
  ),

  Calendar: ({ className = "w-6 h-6" }) => (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  ),

  Activity: ({ className = "w-5 h-5" }) => (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 12h4l3-8 4 16 3-8h4"
      />
    </svg>
  ),

  ArrowRight: ({ className = "w-5 h-5" }) => (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 12h14M13 6l6 6-6 6"
      />
    </svg>
  ),

  PieChartIcon: ({ className = "w-5 h-5" }) => (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21.21 15.89A10 10 0 1 1 8 2.83"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M22 12A10 10 0 0 0 12 2v10z"
      />
    </svg>
  ),
};

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
  to,
  title,
  description,
  count,
  loading,
  icon: Icon,
  iconWrapper,
}) {
  const Wrapper = to ? Link : "div";
  const wrapperProps = to ? { to } : {};

  return (
    <Wrapper
      {...wrapperProps}
      className={`
        group relative overflow-hidden rounded-2xl
        border border-slate-200 bg-white p-5 shadow-sm
        transition-shadow duration-200
        dark:border-slate-800 dark:bg-slate-900
        ${to ? "hover:shadow-md" : ""}
      `}
    >
      <div className="relative">
        <div className="flex items-start justify-between">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconWrapper}`}
          >
            <Icon className="h-6 w-6" />
          </div>

          {to && (
            <div
              className="
                flex h-8 w-8 items-center justify-center rounded-full
                bg-slate-50 text-slate-400
                transition-colors
                group-hover:bg-primary group-hover:text-white
                dark:bg-slate-800 dark:text-slate-400
              "
            >
              <Icons.ArrowRight className="h-4 w-4" />
            </div>
          )}
        </div>

        <div className="mt-6">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <div className="mt-1">
            {loading ? (
              <div className="h-9 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700" />
            ) : (
              <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {count}
              </span>
            )}
          </div>

          <p className="mt-2 text-xs leading-5 text-slate-400 dark:text-slate-500">
            {description}
          </p>
        </div>
      </div>
    </Wrapper>
  );
}

/* =========================================================
   CUSTOM TOOLTIP
========================================================= */

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const item = payload[0];

  return (
    <div className="min-w-[150px] rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl dark:border-slate-700 dark:bg-slate-800">
      <p className="text-xs font-medium text-slate-400 dark:text-slate-500">
        {item.name || item.payload.name}
      </p>

      <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
        {item.value}
      </p>

      <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
        Data terdaftar
      </p>
    </div>
  );
}

/* =========================================================
   PROSTHETIC BAR CHART
========================================================= */

function SchoolBarChart({ chartData, loading, totalData }) {
  return (
    <div
      className="
        rounded-2xl border border-slate-200 bg-white
        p-5 shadow-sm sm:p-6
        dark:border-slate-800 dark:bg-slate-900
      "
    >
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div
              className="
                flex h-10 w-10 items-center justify-center rounded-xl
                bg-slate-100 text-slate-700
                dark:bg-slate-800 dark:text-slate-200
              "
            >
              <Icons.Activity className="h-5 w-5" />
            </div>

            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Statistik Batang
              </h3>

              <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                Perbandingan data Guru, Siswa dan Mata Pelajaran
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 px-4 py-2.5 dark:bg-slate-800">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Total Data
          </p>

          <p className="mt-0.5 text-lg font-bold text-slate-800 dark:text-white">
            {loading ? "..." : totalData}
          </p>
        </div>
      </div>

      {/* LEGEND */}
      <div className="mt-6 flex items-center gap-5 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Guru
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-lime-500" />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Siswa
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Mata Pelajaran
          </span>
        </div>
      </div>

      {/* CHART */}
      <div className="mt-6 h-[340px] w-full">
        {loading ? (
          <div className="flex h-full items-end justify-center gap-16 px-10 pb-12">
            <div className="h-32 w-20 animate-pulse rounded-t-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-52 w-20 animate-pulse rounded-t-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{
                top: 30,
                right: 20,
                left: -15,
                bottom: 10,
              }}
              barCategoryGap="35%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-700"
              />

              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: "#64748b",
                  fontSize: 12,
                  fontWeight: 500,
                }}
              />

              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                width={45}
                tick={{
                  fill: "#94a3b8",
                  fontSize: 11,
                }}
              />

              <Tooltip
                cursor={{
                  fill: "#f8fafc",
                }}
                content={<CustomTooltip />}
              />

              <Bar
                dataKey="total"
                radius={[10, 10, 0, 0]}
                maxBarSize={80}
                animationDuration={900}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}

                <LabelList
                  dataKey="total"
                  position="top"
                  offset={10}
                  fill="#334155"
                  fontSize={13}
                  fontWeight={700}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   PIE / CIRCLE CHART
========================================================= */

function SchoolPieChart({ chartData, loading, totalData }) {
  return (
    <div
      className="
        rounded-2xl border border-slate-200 bg-white
        p-5 shadow-sm sm:p-6
        dark:border-slate-800 dark:bg-slate-900
      "
    >
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="
              flex h-10 w-10 items-center justify-center rounded-xl
              bg-slate-100 text-slate-700
              dark:bg-slate-800 dark:text-slate-200
            "
          >
            <Icons.PieChartIcon className="h-5 w-5" />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Persentase Distribusi
            </h3>

            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
              Proporsi data sekolah
            </p>
          </div>
        </div>
      </div>

      {/* CHART */}
      <div className="relative mt-6 h-[340px] w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-48 w-48 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip content={<CustomTooltip />} />
              <Pie
                data={chartData}
                cx="50%"
                cy="45%"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={5}
                dataKey="total"
                animationDuration={900}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                formatter={(value) => (
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {value}
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        )}

        {/* CENTER LABEL (DONUT HOLE) */}
        {!loading && (
          <div className="pointer-events-none absolute inset-0 mb-8 flex flex-col items-center justify-center">
            <span className="text-xs font-medium text-slate-400">Total</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white">
              {totalData}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   HOME
========================================================= */

const DAFTAR_HARI = [
  "Semua",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

// Pemetaan indeks urutan hari untuk sorting
const URUTAN_HARI = {
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5,
  sabtu: 6,
  minggu: 7,
};

function Home() {
  const [guru, setGuru] = useState(0);
  const [kelasList, setKelasList] = useState([]);
  const [selectedKelasId, setSelectedKelasId] = useState(null);

  const [jadwalList, setJadwalList] = useState([]);
  const [selectedHari, setSelectedHari] = useState("Semua");

  const [siswa, setSiswa] = useState(0);
  const [mapel, setMapel] = useState(0);

  const [loadingGuru, setLoadingGuru] = useState(true);
  const [loadingJadwalMapel, setLoadingJadwalMapel] = useState(true);
  const [loadingKelas, setLoadingKelas] = useState(true);
  const [loadingSiswa, setLoadingSiswa] = useState(true);
  const [loadingMapel, setLoadingMapel] = useState(true);

  /* =======================================================
     GET GURU
  ======================================================= */

  const dataGuru = useCallback(async () => {
    try {
      setLoadingGuru(true);
      const response = await api.get("guru/");
      if (response?.status === 200) {
        setGuru(response?.data?.data?.length ?? 0);
      }
    } catch (error) {
      console.error("Gagal mengambil data guru:", error);
      setGuru(0);
    } finally {
      setLoadingGuru(false);
    }
  }, []);

  /* =======================================================
     GET KELAS
  ======================================================= */

  const dataKelas = useCallback(async () => {
    try {
      setLoadingKelas(true);
      const response = await api.get("kelas/");
      if (response?.status === 200) {
        const data = response?.data?.data ?? [];
        setKelasList(data);
        if (data.length > 0 && !selectedKelasId) {
          setSelectedKelasId(data[0].id);
        }
      }
    } catch (error) {
      console.error("Gagal mengambil data kelas:", error);
      setKelasList([]);
    } finally {
      setLoadingKelas(false);
    }
  }, [selectedKelasId]);

  /* =======================================================
     GET JADWAL MAPEL BY ID KELAS
  ======================================================= */

  const dataJadwalMapelByIdKelas = useCallback(async (kelasId) => {
    if (!kelasId) return;
    try {
      setLoadingJadwalMapel(true);
      const response = await api.get(`jadwal-mapel/kelas/${kelasId}`);
      if (response?.status === 200) {
        setJadwalList(response?.data?.data ?? []);
      }
    } catch (error) {
      console.error("Gagal mengambil data jadwal mapel:", error);
      setJadwalList([]);
    } finally {
      setLoadingJadwalMapel(false);
    }
  }, []);

  /* =======================================================
     GET SISWA & MAPEL
  ======================================================= */

  const dataSiswa = useCallback(async () => {
    try {
      setLoadingSiswa(true);
      const response = await api.get("siswa/");
      if (response?.status === 200) {
        setSiswa(response?.data?.data?.length ?? 0);
      }
    } catch (error) {
      console.error("Gagal mengambil data siswa:", error);
      setSiswa(0);
    } finally {
      setLoadingSiswa(false);
    }
  }, []);

  const dataMapel = useCallback(async () => {
    try {
      setLoadingMapel(true);
      const response = await api.get("mapel/");
      if (response?.status === 200) {
        setMapel(response?.data?.data?.length ?? 0);
      }
    } catch (error) {
      console.error("Gagal mengambil data mapel:", error);
      setMapel(0);
    } finally {
      setLoadingMapel(false);
    }
  }, []);

  /* =======================================================
     INITIAL LOAD & EFFECTS
  ======================================================= */

  useEffect(() => {
    dataGuru();
    dataKelas();
    dataSiswa();
    dataMapel();
  }, [dataGuru, dataSiswa, dataMapel, dataKelas]);

  useEffect(() => {
    if (selectedKelasId) {
      dataJadwalMapelByIdKelas(selectedKelasId);
    }
  }, [selectedKelasId, dataJadwalMapelByIdKelas]);

  // Filter & Urutkan Jadwal berdasarkan Hari
  const filteredJadwal = useMemo(() => {
    let result = [...jadwalList];

    if (selectedHari === "Semua") {
      return result.sort((a, b) => {
        const hariA = URUTAN_HARI[a?.hari?.toLowerCase()] ?? 99;
        const hariB = URUTAN_HARI[b?.hari?.toLowerCase()] ?? 99;

        if (hariA !== hariB) {
          return hariA - hariB;
        }

        const jamA = a?.jam_mulai || a?.jam_awal || "";
        const jamB = b?.jam_mulai || b?.jam_awal || "";
        return jamA.localeCompare(jamB);
      });
    }

    return result.filter(
      (item) => item?.hari?.toLowerCase() === selectedHari.toLowerCase(),
    );
  }, [jadwalList, selectedHari]);

  const loading = loadingGuru || loadingSiswa || loadingMapel;

  /* =======================================================
     PERAN, SAPAAN, DAN JALAN PINTAS
  ======================================================= */

  const idPeran = Number(localStorage.getItem("id_user"));
  const isAdmin = idPeran === 1;
  const namaPeran =
    idPeran === 1
      ? "Administrator"
      : idPeran === 2
        ? "Wali Kelas"
        : idPeran === 3
          ? "Guru"
          : "Pengguna";

  const sekarang = new Date();
  const jam = sekarang.getHours();
  const sapaan =
    jam < 11
      ? "Selamat pagi"
      : jam < 15
        ? "Selamat siang"
        : jam < 18
          ? "Selamat sore"
          : "Selamat malam";
  const tanggalHariIni = sekarang.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const jalanPintas = [
    { to: "/absensi", label: "Absensi", desc: "Catat kehadiran siswa", roles: [1, 2, 3] },
    { to: "/penilaian", label: "Penilaian", desc: "Input nilai siswa", roles: [1, 2, 3] },
    { to: "/raport", label: "Raport", desc: "Lihat dan cetak raport", roles: [1, 2] },
    { to: "/kelas", label: "Ruang Kelas", desc: "Kelola siswa per kelas", roles: [1, 2] },
    { to: "/siswa-ppdb", label: "Siswa PPDB", desc: "Verifikasi calon siswa", roles: [1, 2] },
    { to: "/pembayaran", label: "Pembayaran", desc: "Pantau pembayaran siswa", roles: [1] },
    { to: "/konten", label: "Konten Website", desc: "Atur isi website sekolah", roles: [1] },
    { to: "/audit-login", label: "Audit Login", desc: "Tinjau riwayat login", roles: [1] },
  ].filter((item) => item.roles.includes(idPeran));

  const chartData = useMemo(
    () => [
      { name: "Guru", total: guru, color: "#0ea5e9" },
      { name: "Siswa", total: siswa, color: "#6366f1" },
      { name: "Mata Pelajaran", total: mapel, color: "#14b8a6" },
    ],
    [guru, siswa, mapel],
  );

  const totalData = guru + siswa + mapel;

  return (
    <Main>
      <div className="min-h-screen bg-slate-100 pt-[76px] dark:bg-slate-950 lg:ml-64">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* HEADER */}
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {tanggalHariIni}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {sapaan}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
                {isAdmin
                  ? "Pantau data sekolah dan kelola administrasi dari satu tempat."
                  : "Lihat jadwal pelajaran dan buka menu yang Anda perlukan."}
              </p>
            </div>

            <span className="inline-flex items-center self-start rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary sm:self-auto">
              {namaPeran}
            </span>
          </div>

          {/* RINGKASAN DATA CARDS */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Ringkasan Data
                </h2>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  Informasi utama sekolah
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                to={isAdmin ? "/guru" : undefined}
                title="Guru"
                description="Jumlah guru yang terdaftar"
                count={guru}
                loading={loadingGuru}
                icon={Icons.Users}
                iconWrapper="bg-primary/10 text-primary"
              />

              <StatCard
                to={isAdmin ? "/siswa" : undefined}
                title="Siswa"
                description="Jumlah siswa yang terdaftar"
                count={siswa}
                loading={loadingSiswa}
                icon={Icons.Student}
                iconWrapper="bg-primary/10 text-primary"
              />

              <StatCard
                to={isAdmin ? "/mapel" : undefined}
                title="Mata Pelajaran"
                description="Mata pelajaran tersedia"
                count={mapel}
                loading={loadingMapel}
                icon={Icons.Book}
                iconWrapper="bg-primary/10 text-primary"
              />

              <StatCard
                title="Jadwal Kelas Terpilih"
                description="Jumlah jam pelajaran pada kelas yang dipilih"
                count={jadwalList.length}
                loading={loadingJadwalMapel}
                icon={Icons.Calendar}
                iconWrapper="bg-primary/10 text-primary"
              />
            </div>
          </section>

          {/* JALAN PINTAS */}
          {jalanPintas.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
                Jalan pintas
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {jalanPintas.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs transition hover:border-primary/40 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-primary/50"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </span>
                    </span>
                    <Icons.ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-primary dark:text-slate-600" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* =========================================================
              SECTION JADWAL PELAJARAN (TANPA IKON, SEJAJAR SEBARIS)
          ========================================================= */}

          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-primary"></span>
                  Jadwal Pelajaran
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Daftar urutan jam pelajaran dan guru pengampu per kelas &
                  jurusan
                </p>
              </div>

              {/* TAB SELEKSI KELAS & JURUSAN */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-400 mr-1">
                  Kelas:
                </span>
                {loadingKelas ? (
                  <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                ) : (
                  kelasList.map((k) => {
                    const namaKelas = k.nama_kelas || k.nama || `Kelas ${k.id}`;
                    const namaJurusan =
                      k.jurusan || k.nama_jurusan || k.program_keahlian || "";

                    return (
                      <button
                        key={k.id}
                        onClick={() => setSelectedKelasId(k.id)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                          selectedKelasId === k.id
                            ? "bg-primary text-white shadow-sm"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        }`}
                      >
                        <span>{namaKelas}</span>
                        {namaJurusan && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              selectedKelasId === k.id
                                ? "bg-white/20 text-white"
                                : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {namaJurusan}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* TAB SELEKSI HARI */}
            <div className="mt-4 flex flex-wrap gap-1.5 overflow-x-auto pb-1">
              {DAFTAR_HARI.map((hari) => (
                <button
                  key={hari}
                  onClick={() => setSelectedHari(hari)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                    selectedHari === hari
                      ? "bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900"
                      : "bg-slate-50 text-slate-500 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-400"
                  }`}
                >
                  {hari}
                </button>
              ))}
            </div>

            {/* LIST CONTAINER JADWAL (SEJAJAR SEBARIS, TANPA IKON) */}
            <div className="mt-5">
              {loadingJadwalMapel ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                    />
                  ))}
                </div>
              ) : filteredJadwal.length > 0 ? (
                <div className="space-y-2">
                  {filteredJadwal.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="group flex flex-col gap-2 rounded-xl border border-slate-100 bg-white p-3.5 shadow-2xs transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
                    >
                      {/* KIRI: Badge Hari & Nama Mapel */}
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-14 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[10px] font-bold text-primary">
                          {item?.hari || "Hari"}
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-white group-hover:text-primary transition-colors">
                            {item?.mapel?.nama_mapel ||
                              item?.nama_mapel ||
                              "Mata Pelajaran"}
                          </h4>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500">
                            Mata Pelajaran Akademik
                          </p>
                        </div>
                      </div>

                      {/* KANAN: Jam & Guru Pengampu (Sejajar Sebaris dengan Titik Pemisah, Tanpa Ikon) */}
                      <div className="flex items-center gap-2 text-xs border-t border-slate-100 pt-2 dark:border-slate-800 sm:border-0 sm:pt-0">
                        <span className="rounded-md bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item?.jam_mulai || item?.jam_awal || "--:--"} -{" "}
                          {item?.jam_selesai || item?.jam_akhir || "--:--"}
                        </span>

                        <span className="text-slate-300 dark:text-slate-600">
                          •
                        </span>

                        <span className="rounded-md bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                          {item?.guru?.nama_guru ||
                            item?.nama_guru ||
                            "Guru Belum Ditentukan"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                    <Icons.Calendar className="h-5 w-5" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tidak ada jadwal pelajaran
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Belum ada jadwal yang terdaftar untuk kelas dan hari ini.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* CHARTS (BAR & PIE GRID) */}
          <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SchoolBarChart
                chartData={chartData}
                loading={loading}
                totalData={totalData}
              />
            </div>

            <div className="lg:col-span-1">
              <SchoolPieChart
                chartData={chartData}
                loading={loading}
                totalData={totalData}
              />
            </div>
          </section>
        </div>
      </div>
    </Main>
  );
}

export default Home;
