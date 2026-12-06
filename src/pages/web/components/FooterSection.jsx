import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import repo from "../../../utils/repo";
import repoimages from "../../../utils/repoimages";
import { usePengaturanPPDB } from "../../ppdb/usePengaturanPPDB";

const NAVIGASI = [
  { to: "/", label: "Beranda" },
  { to: "/profil", label: "Profil" },
  { to: "/jurusan", label: "Jurusan" },
  { to: "/fasilitas", label: "Fasilitas" },
  { to: "/tenaga-pengajar", label: "Tenaga Pengajar" },
  { to: "/prestasi", label: "Prestasi" },
  { to: "/berita", label: "Berita" },
  { to: "/kontak", label: "Kontak" },
];

function Ikon({ children }) {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

function BarisKontak({ ikon, children }) {
  if (!children) return null;
  return (
    <li className="flex gap-3">
      {ikon}
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

const kelasLink = "text-sm text-slate-400 transition hover:text-white";

export default function FooterSection() {
  const [sekolah, setSekolah] = useState(null);
  const { pengaturan } = usePengaturanPPDB();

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

  const nama = sekolah?.nama_sekolah || "Nama Sekolah";

  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-12 lg:px-8">
        {/* Brand */}
        <div className="lg:col-span-4">
          <div className="flex items-center gap-3">
            {sekolah?.image_profile ? (
              <img src={repoimages + sekolah.image_profile} alt="" className="h-11 w-11 rounded-xl bg-white/5 object-contain p-1" />
            ) : (
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
                {nama.charAt(0)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate font-bold text-white">{nama}</p>
              <p className="text-xs text-slate-500">Sekolah Menengah Kejuruan</p>
            </div>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
            Mempersiapkan generasi muda yang kompeten, berkarakter, mandiri, dan siap menghadapi dunia kerja.
          </p>
        </div>

        {/* Navigasi */}
        <nav className="lg:col-span-3" aria-label="Navigasi footer">
          <h3 className="mb-5 text-sm font-semibold text-white">Jelajahi</h3>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-1">
            {NAVIGASI.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className={kelasLink}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* PPDB & akses */}
        <div className="lg:col-span-2">
          <h3 className="mb-5 text-sm font-semibold text-white">Layanan</h3>
          <ul className="space-y-3">
            <li>
              <Link to="/ppdb" className={kelasLink}>
                PPDB {pengaturan.tahun_ajaran}
              </Link>
            </li>
            <li>
              <Link to="/login-siswa" className={kelasLink}>
                Login Siswa
              </Link>
            </li>
            <li>
              <Link to="/login" className={kelasLink}>
                Guru &amp; Staf
              </Link>
            </li>
          </ul>
        </div>

        {/* Kontak */}
        <div className="lg:col-span-3">
          <h3 className="mb-5 text-sm font-semibold text-white">Kontak</h3>
          <ul className="space-y-4 text-sm leading-6 text-slate-400">
            <BarisKontak
              ikon={
                <Ikon>
                  <path d="M12 21s7-5.7 7-11a7 7 0 10-14 0c0 5.3 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </Ikon>
              }
            >
              {sekolah?.alamat}
            </BarisKontak>
            <BarisKontak
              ikon={
                <Ikon>
                  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
                </Ikon>
              }
            >
              {sekolah?.no_telp}
            </BarisKontak>
            <BarisKontak
              ikon={
                <Ikon>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </Ikon>
              }
            >
              {sekolah?.email}
            </BarisKontak>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <p className="mx-auto max-w-7xl px-4 py-6 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} {nama}. Hak cipta dilindungi.
        </p>
      </div>
    </footer>
  );
}
