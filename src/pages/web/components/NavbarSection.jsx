import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import axios from "axios";

import repo from "../../../utils/repo";
import repoimages from "../../../utils/repoimages";
import { usePengaturanPPDB } from "../../ppdb/usePengaturanPPDB";

/* =========================================================
   Navbar website sekolah
   - Tautan aktif ditandai
   - Tombol PPDB mengikuti jadwal yang diatur admin
   - Menu "Masuk" memisahkan login siswa dan login guru/staf
========================================================= */

const MENU = [
  { to: "/", label: "Beranda", end: true },
  { to: "/profil", label: "Profil" },
  { to: "/jurusan", label: "Jurusan" },
  { to: "/fasilitas", label: "Fasilitas" },
  { to: "/tenaga-pengajar", label: "Tenaga Pengajar" },
  { to: "/prestasi", label: "Prestasi" },
  { to: "/berita", label: "Berita" },
  { to: "/kontak", label: "Kontak" },
];

const AKSES = [
  { to: "/login-siswa", judul: "Siswa", desc: "Jadwal, nilai, absensi, dan tagihan" },
  { to: "/login", judul: "Guru, wali kelas & admin", desc: "Pengelolaan data sekolah" },
];

function IkonMenu({ terbuka }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {terbuka ? (
        <path d="M6 6l12 12M18 6L6 18" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" />
      )}
    </svg>
  );
}

export default function NavbarSection() {
  const [menuMobile, setMenuMobile] = useState(false);
  const [menuMasuk, setMenuMasuk] = useState(false);
  const [sekolah, setSekolah] = useState(null);
  const [menggulir, setMenggulir] = useState(false);
  const { pengaturan, dibuka } = usePengaturanPPDB();
  const lokasi = useLocation();
  const refMasuk = useRef(null);

  const namaSekolah = sekolah?.nama_sekolah || "Nama Sekolah";

  useEffect(() => {
    let batal = false;
    axios
      .get(`${repo}api/profile-sekolah`)
      .then((res) => {
        if (!batal) setSekolah(res.data?.data || null);
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, []);

  // Tutup menu saat pindah halaman
  useEffect(() => {
    setMenuMobile(false);
    setMenuMasuk(false);
  }, [lokasi.pathname]);

  // Bayangan muncul saat halaman digulir
  useEffect(() => {
    const onScroll = () => setMenggulir(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Tutup dropdown saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!menuMasuk) return undefined;
    const klikLuar = (e) => {
      if (refMasuk.current && !refMasuk.current.contains(e.target)) setMenuMasuk(false);
    };
    const tombol = (e) => e.key === "Escape" && setMenuMasuk(false);
    document.addEventListener("mousedown", klikLuar);
    document.addEventListener("keydown", tombol);
    return () => {
      document.removeEventListener("mousedown", klikLuar);
      document.removeEventListener("keydown", tombol);
    };
  }, [menuMasuk]);

  const kelasLink = ({ isActive }) =>
    `relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "text-blue-700 after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-blue-600"
        : "text-slate-600 hover:text-slate-900"
    }`;

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-white/90 backdrop-blur-xl transition-shadow ${
        menggulir ? "border-slate-200 shadow-md shadow-slate-900/5" : "border-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo & nama sekolah */}
        <Link to="/" className="flex min-w-0 items-center gap-3" aria-label={`Beranda ${namaSekolah}`}>
          {sekolah?.image_profile ? (
            <img
              src={repoimages + sekolah.image_profile}
              alt=""
              className="h-10 w-10 shrink-0 rounded-xl object-contain"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
              {namaSekolah.charAt(0)}
            </span>
          )}
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold text-slate-900 sm:text-base">{namaSekolah}</span>
            <span className="hidden text-xs text-slate-500 sm:block">Sekolah Menengah Kejuruan</span>
          </span>
        </Link>

        {/* Navigasi desktop */}
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Navigasi utama">
          {MENU.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.end} className={kelasLink}>
              {m.label}
            </NavLink>
          ))}
        </nav>

        {/* Aksi */}
        <div className="flex items-center gap-2">
          <Link
            to="/ppdb"
            className="hidden items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 sm:inline-flex"
          >
            {dibuka && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
              </span>
            )}
            PPDB {pengaturan.tahun_ajaran}
          </Link>

          <div className="relative hidden xl:block" ref={refMasuk}>
            <button
              type="button"
              onClick={() => setMenuMasuk((v) => !v)}
              aria-expanded={menuMasuk}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
            >
              Masuk
              <svg viewBox="0 0 20 20" className={`h-4 w-4 transition ${menuMasuk ? "rotate-180" : ""}`} fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
            </button>

            {menuMasuk && (
              <div role="menu" className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
                {AKSES.map((a) => (
                  <Link key={a.to} to={a.to} role="menuitem" className="block rounded-xl px-3.5 py-3 transition hover:bg-slate-50">
                    <span className="block text-sm font-semibold text-slate-900">{a.judul}</span>
                    <span className="block text-xs text-slate-500">{a.desc}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuMobile((v) => !v)}
            aria-expanded={menuMobile}
            aria-controls="menu-mobile"
            aria-label={menuMobile ? "Tutup menu" : "Buka menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 xl:hidden"
          >
            <IkonMenu terbuka={menuMobile} />
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {menuMobile && (
        <div id="menu-mobile" className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-slate-200 bg-white xl:hidden">
          <nav className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6" aria-label="Navigasi mobile">
            {MENU.map((m) => (
              <NavLink
                key={m.to}
                to={m.to}
                end={m.end}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-3 text-sm font-medium ${
                    isActive ? "bg-blue-50 text-blue-700" : "text-slate-700 hover:bg-slate-50"
                  }`
                }
              >
                {m.label}
              </NavLink>
            ))}

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <Link to="/ppdb" className="block rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white">
                PPDB {pengaturan.tahun_ajaran}
              </Link>
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login-siswa" className="rounded-xl border border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-700">
                  Login Siswa
                </Link>
                <Link to="/login" className="rounded-xl border border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-700">
                  Guru &amp; Staf
                </Link>
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
