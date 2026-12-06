// Halaman login sesuai peran: siswa (id_user 4) memakai login terpisah dari
// admin, guru, dan wali kelas. Panggil SEBELUM data login dihapus dari localStorage.
export function halamanLogin() {
  const idUser = String(localStorage.getItem("id_user") ?? "").replace(/"/g, "");
  return idUser === "4" ? "/login-siswa" : "/login";
}

const bersihkan = (nilai) => String(nilai ?? "").replace(/["']/g, "").trim();

export function adalahSiswa() {
  return bersihkan(localStorage.getItem("id_user")) === "4";
}

// Endpoint logout: siswa memakai /logout/:nis, peran lain /logout-admin.
export function urlLogout() {
  if (adalahSiswa()) {
    return `/logout/${bersihkan(localStorage.getItem("username"))}`;
  }
  return "/logout-admin";
}
