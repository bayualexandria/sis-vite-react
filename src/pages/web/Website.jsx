import { useEffect, useState } from "react";
import axios from "axios";
import repo from "../../utils/repo";
import api from "../../utils/repositories";
import repoimages from "../../utils/repoimages";
import { Link } from "react-router-dom";
import NavbarSection from "./components/NavbarSection";
import FooterSection from "./components/FooterSection";
import FloatingChatAI from "./components/FloatingChatAI";
import { useKonten, mapBerita, mapPrestasi, mapFasilitas } from "./useKonten";
import {
  usePengaturanPPDB,
  formatRentang,
  formatTanggal,
} from "../ppdb/usePengaturanPPDB";

// Daftar kompetensi keahlian (ubah sesuai sekolah)
const JURUSAN = [
  { short: "TKJ", title: "Teknik Komputer dan Jaringan", description: "Mempelajari jaringan komputer, sistem operasi, server, dan teknologi informasi." },
  { short: "TM", title: "Teknik Mesin", description: "Mempelajari teknologi mesin, perawatan, produksi, dan teknik manufaktur." },
  { short: "TKR", title: "Teknik Kendaraan Ringan", description: "Mempelajari teknologi kendaraan, mesin otomotif, dan perawatan kendaraan." },
  { short: "TK", title: "Teknik Konstruksi", description: "Mempelajari konstruksi bangunan, gambar teknik, dan pekerjaan konstruksi." },
  { short: "AKL", title: "Akuntansi", description: "Mempelajari pengelolaan keuangan, akuntansi, dan administrasi." },
  { short: "RPL", title: "Rekayasa Perangkat Lunak", description: "Mempelajari pemrograman, aplikasi, website, database, dan teknologi digital." },
];

// Dipakai bila fasilitas belum diisi lewat menu Konten Website
const FASILITAS_BAWAAN = [
  { title: "Laboratorium Komputer", text: "Laboratorium komputer untuk mendukung pembelajaran teknologi." },
  { title: "Workshop Praktik", text: "Tempat praktik siswa sesuai kompetensi keahlian." },
  { title: "Perpustakaan", text: "Menyediakan berbagai sumber belajar untuk siswa." },
  { title: "Lapangan Olahraga", text: "Fasilitas olahraga dan kegiatan ekstrakurikuler." },
  { title: "Ruang Ibadah", text: "Fasilitas untuk mendukung kegiatan keagamaan." },
  { title: "Internet Sekolah", text: "Akses internet untuk mendukung pembelajaran digital." },
];

function Website() {
  const [sekolah, setSekolah] = useState(null);
  const [loading, setLoading] = useState(true);

  // State Data Guru & API
  const [listGuru, setListGuru] = useState([]);
  const [searchQueryGuru, setSearchQueryGuru] = useState("");
  const [activeTabGuru, setActiveTabGuru] = useState("semua");
  const [selectedGuru, setSelectedGuru] = useState(null);

  // Jadwal PPDB dan konten dinamis dari menu admin
  const { pengaturan, dibuka, pesan: pesanPpdb } = usePengaturanPPDB();
  const berita = useKonten("berita").map(mapBerita);
  const prestasi = useKonten("prestasi").map(mapPrestasi);
  const fasilitasKonten = useKonten("fasilitas").map(mapFasilitas);

  const userProfile = async () => {
    try {
      const [resSekolah, resGuru] = await Promise.all([
        axios.get(`${repo}api/profile-sekolah`),
        api.get("public/guru").catch(() => ({ data: { data: [] } })),
      ]);

      setSekolah(resSekolah.data?.data || null);

      const dataGuruMentah = resGuru.data?.data || resGuru.data || [];

      // Fungsi hierarki: Kepala Sekolah (1), Wakasek (2), Staf Inti (3), Guru (4), Lainnya (5)
      const getHierarkiBobot = (guru) => {
        const jabatan = (guru.status_guru || guru.position || "").toLowerCase();
        if (jabatan.includes("kepala sekolah")) return 1;
        if (jabatan.includes("wakil kepala") || jabatan.includes("wakasek"))
          return 2;
        if (
          jabatan.includes("kurikulum") ||
          jabatan.includes("kesiswaan") ||
          jabatan.includes("bendahara") ||
          jabatan.includes("tata usaha") ||
          jabatan.includes("tu")
        )
          return 3;
        if (jabatan.includes("guru") || jabatan.includes("pengajar")) return 4;
        return 5;
      };

      const dataGuruTerurut = [...dataGuruMentah].sort((a, b) => {
        return getHierarkiBobot(a) - getHierarkiBobot(b);
      });

      setListGuru(dataGuruTerurut);
    } catch (error) {
      console.error("Gagal mengambil data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    userProfile();
  }, []);

  const namaSekolah = sekolah?.nama_sekolah || "SMK Nama Sekolah";
  const alamatSekolah = sekolah?.alamat || "Alamat sekolah belum tersedia";
  const teleponSekolah = sekolah?.no_telp || "Nomor telepon belum tersedia";
  const emailSekolah = sekolah?.email || "Email sekolah belum tersedia";

  // Logika Filter Guru
  const pimpinanUtama = listGuru.filter((guru) => {
    const jabatan = (guru.status_guru || guru.position || "").toLowerCase();
    return jabatan.includes("kepala sekolah") || jabatan.includes("wakil");
  });

  const sisaGuruStaf = listGuru.filter((guru) => {
    const jabatan = (guru.status_guru || guru.position || "").toLowerCase();
    return !jabatan.includes("kepala sekolah") && !jabatan.includes("wakil");
  });

  const filterByQueryAndTab = (list) => {
    return list.filter((guru) => {
      const query = searchQueryGuru.toLowerCase();
      const nama = (guru.nama || guru.name || "").toLowerCase();
      const mapel = (
        guru.mapel ||
        guru.subject ||
        guru.bidang ||
        ""
      ).toLowerCase();
      const jabatan = (guru.status_guru || guru.position || "").toLowerCase();

      const matchesSearch =
        nama.includes(query) ||
        mapel.includes(query) ||
        jabatan.includes(query);

      if (activeTabGuru === "guru") {
        return (
          matchesSearch &&
          (jabatan.includes("guru") || jabatan.includes("pengajar"))
        );
      } else if (activeTabGuru === "staf") {
        return (
          matchesSearch &&
          (jabatan.includes("tata usaha") ||
            jabatan.includes("tu") ||
            jabatan.includes("bendahara") ||
            jabatan.includes("operator") ||
            jabatan.includes("staff"))
        );
      }
      return matchesSearch;
    });
  };

  const filteredPimpinan = filterByQueryAndTab(pimpinanUtama);
  const filteredGuruStaf = filterByQueryAndTab(sisaGuruStaf);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen scroll-smooth bg-[#F8FAFC] text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* =========================================================
          NAVBAR
      ========================================================== */}
      <NavbarSection />

      {/* =========================================================
          HERO
      ========================================================== */}
      <section
        id="home"
        className="relative scroll-mt-20 overflow-hidden bg-slate-950 text-white"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-blue-600/25 blur-[140px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-28">
          <div className="lg:col-span-7">
            <Link
              to="/ppdb"
              className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 py-1.5 pl-2 pr-4 text-sm text-slate-200 backdrop-blur transition hover:bg-white/10"
            >
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  dibuka ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                }`}
              >
                {dibuka ? "Dibuka" : "Info"}
              </span>
              PPDB {pengaturan.tahun_ajaran}
              <span aria-hidden="true">→</span>
            </Link>

            <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Wujudkan masa depan
              <span className="block bg-gradient-to-r from-blue-300 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                bersama {namaSekolah}
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Pendidikan kejuruan yang membekali peserta didik dengan kompetensi,
              karakter, dan kemandirian untuk siap bekerja, berwirausaha, dan
              melanjutkan pendidikan.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/ppdb"
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
              >
                {dibuka ? "Daftar sekarang" : "Lihat info PPDB"}
              </Link>
              <a
                href="#jurusan"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Lihat jurusan
              </a>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-8">
              <Stat angka={listGuru.length || "-"} teks="Guru & staf" />
              <Stat angka={JURUSAN.length} teks="Kompetensi keahlian" />
              <Stat angka={pengaturan.tahun_ajaran} teks="Tahun ajaran PPDB" />
            </dl>
          </div>

          {/* Kartu informasi PPDB */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8">
              <p className="text-sm font-semibold text-white">Jadwal PPDB {pengaturan.tahun_ajaran}</p>
              <p className="mt-1 text-sm text-slate-400">
                {dibuka ? "Pendaftaran sedang berlangsung." : pesanPpdb || "Jadwal segera diumumkan."}
              </p>

              <ol className="mt-6 space-y-5">
                <JadwalItem
                  judul="Pendaftaran"
                  nilai={formatRentang(pengaturan.pendaftaran_mulai, pengaturan.pendaftaran_selesai)}
                />
                <JadwalItem
                  judul="Tes seleksi / wawancara"
                  nilai={
                    pengaturan.tanggal_tes
                      ? `${formatTanggal(pengaturan.tanggal_tes)}${pengaturan.jam_tes ? `, ${pengaturan.jam_tes}` : ""}`
                      : ""
                  }
                />
                <JadwalItem judul="Pengumuman" nilai={formatTanggal(pengaturan.tanggal_pengumuman)} />
              </ol>

              <Link
                to="/ppdb"
                className="mt-7 flex items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
              >
                Buka halaman PPDB
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          PROFIL SEKOLAH
      ========================================================== */}
      <section id="about" className="scroll-mt-20 bg-white py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            label="Profil sekolah"
            title="Membangun Generasi Kompeten dan Berkarakter"
            description="Pendidikan kejuruan yang mempersiapkan siswa menghadapi dunia kerja, dunia industri, dan pendidikan tinggi."
          />
          <div className="mt-14 grid items-center gap-12 lg:grid-cols-2">
            <div className="relative min-h-[420px] overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-blue-600 to-indigo-700 p-8 shadow-2xl shadow-blue-900/10">
              <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10" />
              <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-white/10" />
              <div className="relative flex h-full min-h-[350px] items-center justify-center">
                <div className="text-center text-white">
                  <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-6xl backdrop-blur-md">
                    S
                  </div>
                  <h3 className="mt-7 text-2xl font-extrabold">{namaSekolah}</h3>
                  <p className="mt-2 text-sm text-blue-100">
                    Sekolah Menengah Kejuruan
                  </p>
                </div>
              </div>
            </div>
            <div>
              <span className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase">
                TENTANG SEKOLAH
              </span>
              <h3 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {namaSekolah}
              </h3>
              <p className="mt-5 leading-8 text-slate-600">
                {namaSekolah} merupakan lembaga pendidikan menengah kejuruan
                yang berkomitmen menghasilkan lulusan yang memiliki kompetensi
                sesuai dengan kebutuhan dunia kerja dan perkembangan teknologi.
              </p>
              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                <InfoBox
                  icon="01"
                  title="Visi"
                  text="Menjadi SMK yang unggul, kompeten, berkarakter, dan menghasilkan lulusan yang mampu bersaing."
                />
                <InfoBox
                  icon="02"
                  title="Misi"
                  text="Menyelenggarakan pendidikan kejuruan yang berkualitas sesuai kebutuhan dunia industri."
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          KOMPETENSI KEAHLIAN (JURUSAN)
      ========================================================== */}
      <section
        id="jurusan"
        className="scroll-mt-20 bg-slate-50/50 py-24 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            label="Kompetensi keahlian"
            title="Pilih Jurusan Sesuai Minat dan Bakat"
            description="Kembangkan kemampuan dan keahlian untuk mempersiapkan masa depan."
          />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {JURUSAN.map((j, n) => (
              <Jurusan
                key={j.short}
                number={String(n + 1).padStart(2, "0")}
                title={j.title}
                short={j.short}
                description={j.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          FASILITAS
      ========================================================== */}
      <section id="fasilitas" className="scroll-mt-20 bg-white py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            label="Fasilitas"
            title="Fasilitas Pembelajaran"
            description="Didukung fasilitas yang menunjang kegiatan belajar teori maupun praktik."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(fasilitasKonten.length > 0
              ? fasilitasKonten.slice(0, 6).map((f) => ({ title: f.title, text: f.shortDesc, icon: f.icon }))
              : FASILITAS_BAWAAN
            ).map((f, n) => (
              <Facility
                key={f.title}
                number={f.icon || String(n + 1).padStart(2, "0")}
                title={f.title}
                text={f.text}
              />
            ))}
          </div>
          {fasilitasKonten.length > 0 && (
            <div className="mt-10 text-center">
              <Link to="/fasilitas" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                Lihat semua fasilitas →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          BERITA TERBARU
      ========================================================== */}
      {berita.length > 0 && (
        <section id="berita" className="scroll-mt-20 bg-slate-50/60 py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              label="Berita"
              title="Kabar terbaru dari sekolah"
              description="Informasi kegiatan, pengumuman, dan perkembangan terbaru."
            />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {berita.slice(0, 3).map((b) => (
                <Link
                  key={b.id}
                  to="/berita"
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-lg"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold capitalize text-blue-700">{b.category}</span>
                    <span>{b.date}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold leading-snug text-slate-900 transition group-hover:text-blue-700">{b.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{b.shortDesc}</p>
                  <span className="mt-5 text-sm font-semibold text-blue-600">Baca selengkapnya →</span>
                </Link>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link to="/berita" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                Lihat semua berita →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          PRESTASI
      ========================================================== */}
      {prestasi.length > 0 && (
        <section id="prestasi" className="scroll-mt-20 bg-white py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              label="Prestasi"
              title="Capaian siswa dan sekolah"
              description="Hasil kerja keras peserta didik dan tenaga pendidik."
            />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {prestasi.slice(0, 3).map((p) => (
                <div key={p.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {p.year && <span className="font-semibold text-slate-700">{p.year}</span>}
                    {p.level && <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">{p.level}</span>}
                  </div>
                  <h3 className="mt-4 text-lg font-bold leading-snug text-slate-900">{p.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{p.shortDesc}</p>
                  {p.peraih && <p className="mt-4 text-xs font-semibold text-slate-500">{p.peraih}</p>}
                </div>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link to="/prestasi" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                Lihat semua prestasi →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          GURU & STAF PROFESIONAL
      ========================================================== */}
      <section
        id="guru"
        className="scroll-mt-20 bg-slate-50/80 py-24 lg:py-28 border-t border-slate-200/60"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            label="Tenaga pengajar & staf"
            title="Civitas Akademika Profesional"
            description="Mengenal lebih dekat para pendidik berdedikasi tinggi dan staf ahli yang membimbing siswa."
          />

          {/* Search Bar & Tabs Filter Guru */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="relative w-full sm:w-80">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQueryGuru}
                onChange={(e) => setSearchQueryGuru(e.target.value)}
                placeholder="Cari guru, mapel, atau jabatan..."
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-800 shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 placeholder:text-slate-400"
              />
            </div>
            <div className="flex flex-wrap gap-2 justify-center w-full sm:w-auto">
              {[
                { id: "semua", label: "Semua Anggota" },
                { id: "guru", label: "Dewan Guru" },
                { id: "staf", label: "Staf & Administrasi" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTabGuru(tab.id)}
                  className={`rounded-2xl px-5 py-3 text-xs font-bold transition-all duration-300 ${
                    activeTabGuru === tab.id
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-16 space-y-16">
            {filteredPimpinan.length === 0 && filteredGuruStaf.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center shadow-sm">
                <h3 className="mt-3 text-base font-bold text-slate-700">
                  Tidak ada guru/staf yang ditemukan
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Coba ubah kata kunci pencarian Anda.
                </p>
              </div>
            ) : (
              <>
                {/* 1. Spotlight Pimpinan Sekolah */}
                {filteredPimpinan.length > 0 &&
                  activeTabGuru === "semua" &&
                  searchQueryGuru === "" && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-1.5 rounded-full bg-blue-600"></div>
                        <div>
                          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                            Pimpinan Sekolah
                          </h3>
                          <p className="text-xs text-slate-500">
                            Jajaran pimpinan tertinggi institusi
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-6 sm:grid-cols-2 max-w-4xl mx-auto">
                        {filteredPimpinan.map((guru, index) => (
                          <div
                            key={guru.id || index}
                            onClick={() => setSelectedGuru(guru)}
                            className="group relative cursor-pointer overflow-hidden rounded-3xl bg-white border border-slate-200/80 p-6 shadow-xl shadow-slate-100 transition-all duration-300 hover:-translate-y-2 hover:border-blue-400 hover:shadow-2xl flex items-center gap-5"
                          >
                            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-blue-50 shadow-inner">
                              {guru.image_profile || guru.image ? (
                                <img
                                  src={`${repoimages}${guru.image_profile || guru.image}`}
                                  alt={guru.nama || guru.name}
                                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-3xl font-extrabold text-blue-600">
                                  {(guru.nama || guru.name || "G").charAt(0)}
                                </div>
                              )}
                              <span className="absolute top-2 right-2 rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-extrabold uppercase text-white shadow">
                                Top
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                                {guru.status_guru ||
                                  guru.position ||
                                  "Pimpinan Sekolah"}
                              </span>
                              <h4 className="text-lg font-extrabold text-slate-900 group-hover:text-blue-600 transition">
                                {guru.nama || guru.name}
                              </h4>
                              <p className="text-xs leading-relaxed text-slate-500 line-clamp-2">
                                {guru.mapel ||
                                  guru.subject ||
                                  "Manajemen & Strategi Akademik"}
                              </p>
                              <span className="inline-block text-xs font-bold text-blue-600 pt-1 group-hover:underline">
                                Lihat Profil →
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* 2. Dewan Guru & Staf Lainnya */}
                <div className="space-y-6">
                  {activeTabGuru === "semua" &&
                    searchQueryGuru === "" &&
                    filteredPimpinan.length > 0 && (
                      <div className="flex items-center gap-3 pt-6 border-t border-slate-200">
                        <div className="h-7 w-1.5 rounded-full bg-slate-400"></div>
                        <div>
                          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                            Dewan Guru & Staf
                          </h3>
                          <p className="text-xs text-slate-500">
                            Tenaga pendidik profesional dan staf pendukung
                          </p>
                        </div>
                      </div>
                    )}

                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {(activeTabGuru === "semua" && searchQueryGuru === ""
                      ? filteredGuruStaf
                      : [...filteredPimpinan, ...filteredGuruStaf]
                    ).map((guru, index) => (
                      <div
                        key={guru.id || index}
                        onClick={() => setSelectedGuru(guru)}
                        className="group relative cursor-pointer overflow-hidden rounded-3xl bg-white border border-slate-200/80 p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-xl flex flex-col justify-between"
                      >
                        <div>
                          <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-3xl font-extrabold text-slate-600 group-hover:bg-blue-600 group-hover:text-white transition duration-300 shadow-inner">
                            {guru.image_profile || guru.image ? (
                              <img
                                src={`${repoimages}${guru.image_profile || guru.image}`}
                                alt={guru.nama || guru.name}
                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                              />
                            ) : (
                              (guru.nama || guru.name || "G").charAt(0)
                            )}
                          </div>

                          <h4 className="mt-5 text-base font-bold text-slate-900 transition group-hover:text-blue-600">
                            {guru.nama || guru.name}
                          </h4>

                          <p className="mt-1 text-xs font-semibold text-blue-600">
                            {guru.status_guru ||
                              guru.position ||
                              "Guru Pengajar"}
                          </p>

                          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500">
                            {guru.mapel ||
                              guru.subject ||
                              guru.bidang ||
                              "Staf & Administrasi Sekolah"}
                          </p>
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100">
                          <span className="inline-block text-xs font-bold text-slate-400 group-hover:text-blue-600 transition">
                            Lihat Detail →
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* =========================================================
          KEGIATAN SISWA
      ========================================================== */}
      <section id="kegiatan" className="scroll-mt-20 bg-white py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            label="Kegiatan siswa"
            title="Aktif, Kreatif dan Berprestasi"
            description="Sekolah tidak hanya tentang belajar di dalam kelas."
          />
          <div className="mt-14 grid grid-cols-2 gap-5 lg:grid-cols-4">
            <Activity number="01" title="Olahraga" />
            <Activity number="02" title="Seni & Budaya" />
            <Activity number="03" title="Pramuka" />
            <Activity number="04" title="Organisasi Siswa" />
          </div>
        </div>
      </section>

      {/* =========================================================
          AJAKAN PPDB
      ========================================================== */}
      <section className="bg-white pb-24 pt-4 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 px-6 py-14 text-center text-white shadow-2xl shadow-blue-900/20 sm:px-12">
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
            <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">
              Bergabunglah bersama {namaSekolah}
            </h2>
            <p className="relative mx-auto mt-4 max-w-2xl text-base leading-7 text-blue-100">
              {dibuka
                ? `Pendaftaran PPDB ${pengaturan.tahun_ajaran} sedang dibuka${
                    pengaturan.pendaftaran_selesai ? ` sampai ${formatTanggal(pengaturan.pendaftaran_selesai)}` : ""
                  }. Buat akun dan lengkapi berkas secara online.`
                : pesanPpdb || `Informasi PPDB ${pengaturan.tahun_ajaran} akan segera diumumkan.`}
            </p>
            <Link
              to="/ppdb"
              className="relative mt-8 inline-flex items-center justify-center rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
            >
              {dibuka ? "Daftar PPDB" : "Lihat info PPDB"}
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          MODAL DETAIL GURU / STAF
      ========================================================== */}
      {selectedGuru && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-lg transform overflow-hidden rounded-3xl bg-white shadow-2xl transition-all border border-slate-100">
            {/* Header Modal */}
            <div className="relative bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 p-6 text-white sm:p-8">
              <button
                onClick={() => setSelectedGuru(null)}
                aria-label="Tutup"
                className="absolute top-5 right-5 rounded-full bg-white/10 p-2 text-white/70 backdrop-blur-md transition hover:bg-white/20 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>

              <div className="flex items-center gap-5">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white/10 p-1 shadow-inner backdrop-blur-md ring-2 ring-white/20">
                  {selectedGuru.image_profile || selectedGuru.image ? (
                    <img
                      src={`${repoimages}${selectedGuru.image_profile || selectedGuru.image}`}
                      alt={selectedGuru.nama || selectedGuru.name}
                      className="h-full w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-2xl font-extrabold text-white">
                      {(selectedGuru.nama || selectedGuru.name || "G").charAt(
                        0,
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1 pr-6">
                  <span className="inline-block rounded-full bg-blue-500/20 px-3 py-1 text-[11px] font-bold text-blue-300 ring-1 ring-inset ring-blue-400/30">
                    {selectedGuru.status_guru ||
                      selectedGuru.position ||
                      "Guru Pengajar"}
                  </span>
                  <h3 className="text-xl font-extrabold tracking-tight text-white">
                    {selectedGuru.nama || selectedGuru.name}
                  </h3>
                </div>
              </div>
            </div>

            {/* Body Modal */}
            <div className="space-y-4 p-6 sm:p-8 bg-slate-50/50 max-h-[60vh] overflow-y-auto">
              <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Mata Pelajaran / Bidang Keahlian
                </div>
                <p className="mt-1.5 text-sm font-bold text-slate-800">
                  {selectedGuru.mapel || selectedGuru.subject || "-"}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Pendidikan Terakhir
                </div>
                <p className="mt-1.5 text-sm font-bold text-slate-800">
                  {selectedGuru.pendidikan || selectedGuru.education || "-"}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Biografi & Latar Belakang
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {selectedGuru.bio ||
                    selectedGuru.description ||
                    "Belum ada informasi biografi yang ditambahkan untuk pengajar ini."}
                </p>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="bg-white p-6 pt-4 border-t border-slate-100">
              <button
                onClick={() => setSelectedGuru(null)}
                className="w-full rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/20 transition hover:bg-blue-600"
              >
                Tutup Profil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          FOOTER & FLOATING CHAT AI
      ========================================================== */}
      <FooterSection />
      <FloatingChatAI
        alamatSekolah={alamatSekolah}
        teleponSekolah={teleponSekolah}
        emailSekolah={emailSekolah}
      />
    </div>
  );
}

// Sub-komponen pendukung tampilan
function Stat({ angka, teks }) {
  return (
    <div>
      <dd className="text-2xl font-extrabold text-white sm:text-3xl">{angka}</dd>
      <dt className="mt-1 text-xs text-slate-400">{teks}</dt>
    </div>
  );
}

function JadwalItem({ judul, nilai }) {
  return (
    <li className="flex gap-4">
      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-400 ring-4 ring-blue-400/20" />
      <div>
        <p className="text-sm font-medium text-white">{judul}</p>
        <p className="text-sm text-slate-400">{nilai || "Jadwal segera diumumkan"}</p>
      </div>
    </li>
  );
}

function SectionHeader({ label, title, description }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="inline-block rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
        {label}
      </span>
      <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
        {description}
      </p>
    </div>
  );
}

function InfoBox({ title, text }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
      <h4 className="font-bold text-slate-900">{title}</h4>
      <p className="mt-2 text-xs leading-relaxed text-slate-600">{text}</p>
    </div>
  );
}

function Jurusan({ number, title, short, description }) {
  return (
    <div className="group rounded-3xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-xl">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-blue-600">{number}</span>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
          {short}
        </span>
      </div>
      <h3 className="mt-5 text-lg font-bold text-slate-900 group-hover:text-blue-600 transition">
        {title}
      </h3>
      <p className="mt-2 text-xs leading-relaxed text-slate-600">
        {description}
      </p>
    </div>
  );
}

function Facility({ number, title, text }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300">
      <span className="text-xs font-extrabold text-blue-600">{number}</span>
      <h4 className="mt-3 font-bold text-slate-900">{title}</h4>
      <p className="mt-1 text-xs text-slate-600">{text}</p>
    </div>
  );
}

function Activity({ number, title }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 text-center">
      <span className="text-xs font-bold text-blue-600">{number}</span>
      <h4 className="mt-2 font-bold text-slate-900">{title}</h4>
    </div>
  );
}

export default Website;
