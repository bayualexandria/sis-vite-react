# Frontend Sistem Informasi Siswa (SIS)

Antarmuka web Sistem Informasi Siswa berbasis **Vite + React 19 + Tailwind 4**.
Backend: REST API Golang ([rest-api-golang-sis](https://github.com/bayualexandria/rest-api-golang-sis)).

## Menjalankan

```bash
npm install
cp .env.example .env     # lalu sesuaikan VITE_API_URL
npm run dev              # mode pengembangan
npm run build            # hasil build di folder dist/ (siap deploy ke Nginx/XAMPP/LAMPP)
```

Butuh Node.js terpasang. Jika aplikasi di-deploy ke subfolder (misalnya `/sis`),
tambahkan `basename="/sis"` pada `<BrowserRouter>` di `src/main.jsx`.

## Variabel lingkungan (`.env`)

| Variabel | Fungsi |
| --- | --- |
| `VITE_API_URL` | Alamat backend, diakhiri `/` (default `http://localhost:8080/`) |
| `VITE_GROQ_API_KEY` | Opsional, untuk chat AI. Variabel `VITE_*` ikut ter-bundle ke browser |

## Peran pengguna

| ID | Peran | Akses |
| --- | --- | --- |
| 1 | Admin | Semua menu |
| 2 | Wali Kelas | Kelas, absensi, guru-mapel, calon siswa PPDB |
| 3 | Guru | Absensi, guru-mapel, calon siswa PPDB |

Pembatasan route di frontend hanya untuk UX. Backend sudah memvalidasi token dan peran lewat `AuthMiddleware` dan `RoleMiddleware`.

## Fitur

**Sudah tersedia**
- Login, lupa/ganti password, login Google, profil
- CRUD guru, siswa, mapel, kelas, guru-mapel, dan jadwal mapel (termasuk tempat sampah guru dan siswa)
- Kartu Tanda Siswa (PDF + QR), jadwal mapel (PDF), ekspor Excel (siswa, guru, mapel, calon siswa)
- Penilaian dan input nilai siswa per kelas/semester; mapel otomatis mengikuti data Guru Mapel guru yang login (predikat otomatis, ekspor Excel)
- Absensi dengan pindai QR dan **rekap absensi per kelas/semester** (filter tanggal, ekspor Excel)
- PPDB online: registrasi, formulir, upload dokumen, status seleksi, kartu ujian
- Raport per kelas/siswa (rata-rata, peringkat, kehadiran, cetak) dan catatan perkembangan siswa
- Pembayaran siswa (jenis pembayaran, status lunas/cicil/belum, ekspor Excel)
- Kelola konten website: berita, fasilitas, prestasi (website memakai data bawaan bila belum ada konten)
- Dashboard grafik, profil sekolah, website publik, chat AI

**Belum / rencana**
- Cetak raport dalam format PDF resmi (saat ini memakai cetak browser)
- Unggah gambar untuk berita/fasilitas/prestasi (saat ini memakai emoji sebagai ikon)
- Portal siswa/orang tua untuk melihat raport dan tagihan

## Login Google

Frontend mengirim ID token Google ke `POST auth/google/admin`; server yang memverifikasinya.
Client ID Google hanya diatur di frontend (`clientId` di `LoginViaSocialMedia.jsx`); backend tidak membutuhkan `GOOGLE_CLIENT_ID`.
