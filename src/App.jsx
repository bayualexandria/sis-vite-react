import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import "./App.css";
import {
  Home,
  Login,
  Sekolah,
  Kelas,
  ChangePassword,
  ForgetPassword,
  Mapel,
  UpdateDataGuru,
  GetById,
  Siswa,
  Guru,
  Profile,
  GuruMapel,
  Website,
  Absensi,
  KelasById,
  PageNotFound,
} from "./pages/Index";
import LoginPPDB from "./pages/ppdb/auth/LoginPPDB";
import RegisterPPDB from "./pages/ppdb/auth/RegisterPPDB";
import FormulirPPDB from "./pages/ppdb/pages/Formulir";
import GuruMapelById from "./pages/gurumapel/GuruMapelById";
import CalonSiswa from "./pages/calonsiswa/CalonSiswa";
import DashboardPPDB from "./pages/ppdb/pages/DashboardPPDB";
import { WebsitePPDB } from "./pages/ppdb/WebsitePPDB";
import GetCalonSiswaByUsername from "./pages/calonsiswa/GetCalonSiswaByUsername";
import PengaturanPPDB from "./pages/calonsiswa/PengaturanPPDB";
import {
  GuruPage,
  Fasilitas,
  Berita,
  ProfileSekolah,
  Jurusan,
  Kontak,
  Prestasi,
} from "./pages/web/Index";
import RekapAbsensi from "./pages/absensi/RekapAbsensi";
import AbsensiHarian from "./pages/absensi/AbsensiHarian";
import Penilaian from "./pages/penilaian/Penilaian";
import Raport from "./pages/raport/Raport";
import KontenWebsite from "./pages/konten/KontenWebsite";
import Pembayaran from "./pages/pembayaran/Pembayaran";
import AuditLogin from "./pages/audit/AuditLogin";
import HariLibur from "./pages/absensi/HariLibur";
import PortalSiswa from "./pages/siswa/PortalSiswa";
import LoginSiswa from "./pages/auth/LoginSiswa";
import PusatBantuan from "./pages/ppdb/pages/PusatBantuan";
import StatusSeleksi from "./pages/ppdb/pages/StatusSeleksi";

// Definisi Role (Ubah value/ID-nya sesuai dengan DB/LocalStorage Anda)
const ROLES = {
  ADMIN: "1",
  WALIKELAS: "2",
  GURU: "3",
  SISWA: "4",
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<Website />} />
      <Route path="/tenaga-pengajar" element={<GuruPage />} />
      <Route path="/fasilitas" element={<Fasilitas />} />
      <Route path="/berita" element={<Berita />} />
      <Route path="/jurusan" element={<Jurusan />} />
      <Route path="/kontak" element={<Kontak />} />
      <Route path="/prestasi" element={<Prestasi />} />
      <Route path="/profil" element={<ProfileSekolah />} />
      <Route path="/ppdb" element={<WebsitePPDB />} />
      <Route
        path="/ppdb/login"
        element={
          <UnAthenticatedPPDB>
            <LoginPPDB />
          </UnAthenticatedPPDB>
        }
      />
      <Route
        path="/ppdb/register"
        element={
          <UnAthenticatedPPDB>
            <RegisterPPDB />
          </UnAthenticatedPPDB>
        }
      />
      <Route
        path="/ppdb/dashboard"
        element={
          <PrivateRoutePPDB>
            <DashboardPPDB />
          </PrivateRoutePPDB>
        }
      />

      <Route
        path="/ppdb/pusat-bantuan"
        element={
          <PrivateRoutePPDB>
            <PusatBantuan />
          </PrivateRoutePPDB>
        }
      />

      <Route
        path="/ppdb/status"
        element={
          <PrivateRoutePPDB>
            <StatusSeleksi />
          </PrivateRoutePPDB>
        }
      />

      <Route
        path="/ppdb/formulir"
        element={
          <PrivateRoutePPDB>
            <FormulirPPDB />
          </PrivateRoutePPDB>
        }
      />

      {/* Authentication */}
      <Route
        path="/login"
        element={
          <UnAthenticated>
            <Login />
          </UnAthenticated>
        }
      />
      <Route
        path="/login-siswa"
        element={
          <UnAthenticated>
            <LoginSiswa />
          </UnAthenticated>
        }
      />
      <Route
        path="/forget-password"
        element={
          <UnAthenticated>
            <ForgetPassword />
          </UnAthenticated>
        }
      />

      {/* Start Authorization */}
      {/* Main root - Dapat diakses semua user yang login */}
      <Route
        path="/home"
        element={
          <PrivateRoute>
            <HomeRoute />
          </PrivateRoute>
        }
      />

      {/* Portal siswa - Hanya Siswa */}
      <Route
        path="/portal"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.SISWA]}>
              <PortalSiswa />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Absensi - Dapat diakses oleh Admin, Guru, dan Siswa */}
      <Route
        path="/absensi"
        element={
          <PrivateRoute>
            <RoleRoute
              allowedRoles={[ROLES.ADMIN, ROLES.GURU, ROLES.WALIKELAS]}
            >
              <Absensi />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Absensi Harian + input manual - Admin, Wali Kelas */}
      <Route
        path="/absensi/harian"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN, ROLES.WALIKELAS]}>
              <AbsensiHarian />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Rekap Absensi - Admin, Wali Kelas, Guru */}
      <Route
        path="/absensi/rekap"
        element={
          <PrivateRoute>
            <RoleRoute
              allowedRoles={[ROLES.ADMIN, ROLES.GURU, ROLES.WALIKELAS]}
            >
              <RekapAbsensi />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Penilaian dan nilai siswa - Admin, Wali Kelas, Guru */}
      <Route
        path="/penilaian"
        element={
          <PrivateRoute>
            <RoleRoute
              allowedRoles={[ROLES.ADMIN, ROLES.GURU, ROLES.WALIKELAS]}
            >
              <Penilaian />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Raport - Admin dan Wali Kelas */}
      <Route
        path="/raport"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN, ROLES.WALIKELAS]}>
              <Raport />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Kelola konten website - Admin */}
      <Route
        path="/konten"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <KontenWebsite />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Pembayaran siswa - Admin */}
      <Route
        path="/pembayaran"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <Pembayaran />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Hari libur - Admin */}
      <Route
        path="/hari-libur"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <HariLibur />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Audit login - Admin */}
      <Route
        path="/audit-login"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <AuditLogin />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Calon Siswa */}

      <Route
        path="/siswa-ppdb"
        element={
          <PrivateRoute>
            <RoleRoute
              allowedRoles={[ROLES.ADMIN, ROLES.GURU, ROLES.WALIKELAS]}
            >
              <CalonSiswa />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      <Route
        path="/siswa-ppdb/pengaturan"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <PengaturanPPDB />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      <Route
        path="/siswa-ppdb/:username"
        element={
          <PrivateRoute>
            <RoleRoute
              allowedRoles={[ROLES.ADMIN, ROLES.GURU, ROLES.WALIKELAS]}
            >
              <GetCalonSiswaByUsername />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Profile - Dapat diakses semua user yang login */}
      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        }
      />

      {/* Change password - Dapat diakses semua user yang login */}
      <Route
        path="/change-password"
        element={
          <PrivateRoute>
            <ChangePassword />
          </PrivateRoute>
        }
      />

      {/* Guru - Contoh: Bisa diakses oleh Admin dan Guru */}
      <Route
        path="/guru"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <Guru />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Update guru by id - Hanya Admin */}
      <Route
        path="/guru/:nip"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <UpdateDataGuru />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Siswa - Bisa diakses oleh Admin, Guru, dan Siswa */}
      <Route
        path="/siswa"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <Siswa />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Update data siswa - Bisa diakses Admin dan Guru */}
      <Route
        path="/siswa/:nis"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <GetById />
            </RoleRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/mapel"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <Mapel />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Kelas - Bisa diakses Admin, Guru, dan Siswa */}
      <Route
        path="/kelas"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN, ROLES.WALIKELAS]}>
              <Kelas />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Kelas by id */}
      <Route
        path="/kelas/:nip/:id/:kelasid"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN, ROLES.WALIKELAS]}>
              <KelasById />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Guru Mapel */}
      <Route
        path="/guru-mapel"
        element={
          <PrivateRoute>
            <RoleRoute
              allowedRoles={[ROLES.ADMIN, ROLES.GURU, ROLES.WALIKELAS]}
            >
              <GuruMapel />
            </RoleRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/guru-mapel/:id"
        element={
          <PrivateRoute>
            <RoleRoute
              allowedRoles={[ROLES.ADMIN, ROLES.GURU, ROLES.WALIKELAS]}
            >
              <GuruMapelById />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Profile Sekolah - Hanya Admin */}
      <Route
        path="/profile-sekolah"
        element={
          <PrivateRoute>
            <RoleRoute allowedRoles={[ROLES.ADMIN]}>
              <Sekolah />
            </RoleRoute>
          </PrivateRoute>
        }
      />
      {/* End Authorization */}

      {/* Halaman tidak ditemukan (taruh paling bawah) */}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}

// ---------------- Helper Components ----------------

function PrivateRoute({ children }) {
  const location = useLocation();
  const isLoggedIn = localStorage.getItem("is_logged_in") === "true";
  // Portal siswa memakai halaman login sendiri.
  const loginTujuan = location.pathname.startsWith("/portal")
    ? "/login-siswa"
    : "/login";
  return isLoggedIn ? children : <Navigate to={loginTujuan} replace />;
}

function PrivateRoutePPDB({ children }) {
  const isLoggedIn = localStorage.getItem("is_logged_in_ppdb") === "true";
  return isLoggedIn ? children : <Navigate to="/ppdb/login" replace />;
}

function UnAthenticated({ children }) {
  const isLoggedIn = localStorage.getItem("is_logged_in");

  if (isLoggedIn !== "true") {
    return children;
  }
  return <Navigate to="/home" replace={true} />;
}

function UnAthenticatedPPDB({ children }) {
  const isLoggedIn = localStorage.getItem("is_logged_in_ppdb");

  if (isLoggedIn !== "true") {
    return children;
  }
  return <Navigate to="/ppdb/dashboard" replace={true} />;
}

// Siswa diarahkan ke portal siswa; peran lain ke dashboard.
function HomeRoute() {
  if (localStorage.getItem("id_user") === ROLES.SISWA) {
    return <Navigate to="/portal" replace={true} />;
  }
  return <Home />;
}

/**
 * RoleRoute pendukung Multiple Roles
 * @param {Array<string>|string} allowedRoles - Daftar role ID yang diizinkan, misal: ["1", "2"]
 */
function RoleRoute({ allowedRoles, children }) {
  const userRole = localStorage.getItem("id_user");

  // Pengecekan apakah userRole ada di dalam daftar allowedRoles
  const hasAccess = Array.isArray(allowedRoles)
    ? allowedRoles.includes(userRole)
    : allowedRoles === userRole;

  if (hasAccess) {
    return children;
  }

  // Jika tidak memiliki akses, redirect ke halaman /home
  return <Navigate to="/home" replace={true} />;
}

export default App;
