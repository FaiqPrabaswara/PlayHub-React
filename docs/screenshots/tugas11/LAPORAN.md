# Laporan pengujian PlayHub — Tugas 11

Pada 28 November 2026, Playwright menjalankan Chromium 159 pada React di
`localhost:5173` dan NestJS di `localhost:3001`. PostgreSQL yang digunakan
adalah `playhub_db`. Pengujian membuat akun dummy dengan alamat
`@example.test` dan password acak, lalu membersihkan akun serta game sementara.
Waktu sesi, versi browser, dan hasil pemeriksaan tersedia dalam
[hasil pengujian aktual](hasil-pengujian.json).

## Hasil

| Pemeriksaan | Hasil aktual |
| --- | --- |
| Migrasi dan Prisma Client | Dua migrasi sudah diterapkan. Migrasi kedua membuat tabel `users` dan indeks email unik. Client Prisma 7.10.0 berhasil dihasilkan. |
| Registrasi | 201. Respons hanya berisi `id`, `nama`, `email`, dan `createdAt`. Registrasi ulang dengan kapitalisasi email berbeda menghasilkan 409 dan pesan tampil di form. |
| Validasi | Nama kosong, email salah, field tambahan, dan password pendek menghasilkan 400. Password uji 72 byte UTF-8 diterima. Tambahan satu byte menghasilkan 400. |
| Penyimpanan password | SELECT pada akun dummy menghasilkan hash bcrypt sepanjang 60 karakter. `bcrypt.getRounds` menghasilkan 10 dan `bcrypt.compare` mengonfirmasi kecocokan. |
| Login | Password benar menghasilkan 200 dan `accessToken` dengan selisih `exp - iat` sebesar 900 detik. Password salah menghasilkan 401 dan pesan di form. |
| AuthGuard | Semua rute game menolak request tanpa token. GET dengan token invalid atau JWT bertanda tangan valid yang sudah kedaluwarsa menghasilkan 401. GET dengan token login menghasilkan 200. |
| CRUD dari PlayHub | Game sementara berhasil ditambahkan (201), dibaca per ID (200), diedit (200), dan dihapus (200). Pembacaan ID yang sama setelah penghapusan menghasilkan 404. Header Bearer diperiksa pada request Axios. |
| Helmet dan CORS | Respons memuat `content-security-policy`, `x-content-type-options`, `x-frame-options`, dan `referrer-policy`. Browser di origin port 5173 dapat membaca API. Origin port 5174 tidak memperoleh izin CORS untuk origin tersebut. |
| Alur React | Akses awal, logout, dan refresh menampilkan login. Timer kedaluwarsa diuji dengan memajukan jam browser. Request dengan token kedaluwarsa juga dikirim ke server untuk menguji penanganan 401 asli oleh Axios. |
| Fitur sebelumnya | Enam kartu game sesuai data PostgreSQL, jumlah kembali ke enam setelah penghapusan, dan 10 kartu anggota komunitas tampil. Login dan koleksi diuji pada lebar layar 390 piksel. |
| Build dan tes | Build Vite dan NestJS lulus. Jest meluluskan tiga unit test dan satu tes e2e. Lint backend lulus. Pemeriksaan lint frontend menemukan dua peringatan lama di `KomunitasGame.jsx` mengenai variabel catch dan pemanggilan pembaruan state dari effect. |

**Integritas koleksi.** Minecraft, Valorant, Elden Ring, Stardew Valley,
Hollow Knight, dan Terraria tetap memiliki ID 1–6. Semua kolom dari enam baris
dibandingkan berdasarkan ID. SHA-256 sebelum migrasi dan setelah pengujian
sama, yaitu `bcfcf147cb550d087c14273ba83ab5f8dd2b2387ed46e78d00cd85f079fb2c1a`.

## Indeks screenshot

| File | Yang terlihat |
| --- | --- |
| [01-register-page.png](01-register-page.png) | Form pendaftaran desktop. |
| [02-register-success.png](02-register-success.png) | Pesan sukses dari alur register dan pengalihan ke login. |
| [03-login-page.png](03-login-page.png) | Form login saat membuka PlayHub tanpa sesi. |
| [04-login-access-token.png](04-login-access-token.png) | Status dan field token dari respons login aktual. Nilai token disamarkan. |
| [05-authorization-bearer.png](05-authorization-bearer.png) | Tab **Network** asli di Chromium, rincian GET /games, status 200, dan header Authorization. Hanya nilai token pada tampilan DevTools yang ditutup sebelum pengambilan gambar. |
| [06-unauthorized-401.png](06-unauthorized-401.png) | Respons JSON asli ketika browser membuka /games tanpa token. |
| [07-database-password-hash.png](07-database-password-hash.png) | Baris akun dummy dari PostgreSQL. Penanda algoritma dan cost terlihat, salt dan sisa hash disamarkan. |
| [08-security-headers-helmet.png](08-security-headers-helmet.png) | Header keamanan yang dibaca dari respons GET /games. |
| [09-playhub-after-login.png](09-playhub-after-login.png) | Halaman PlayHub desktop dengan koleksi setelah login. |
| [10-crud-with-token.png](10-crud-with-token.png) | Rekaman operasi Axios pada ID game sementara dan status aktual setelah penghapusan. |
| [11-logout.png](11-logout.png) | Halaman login dengan pesan logout. |
| [12-mobile-login.png](12-mobile-login.png) | Form login mobile pada viewport 390 × 844. |
| [13-mobile-playhub.png](13-mobile-playhub.png) | Halaman penuh koleksi pada lebar mobile setelah login. |

Gambar 04, 07, 08, dan 10 menampilkan halaman laporan lokal yang diisi dari
respons atau query pada sesi yang sama. Gambar 05 menggunakan panel DevTools
bawaan. Seluruh 13 gambar diambil dengan Playwright.

## Mengulang pengujian

Jalankan backend dan frontend sesuai README. Dari root proyek, jalankan
`node docs/screenshots/tugas11/uji.mjs` dengan Chromium Playwright terpasang.
Gunakan database proyek yang berisi enam game utama. Skrip membuat data uji
unik, memeriksa isi game sebelum dan sesudah pengujian, lalu memperbarui
gambar dan hasil JSON. Pengujian komunitas membutuhkan koneksi ke JSONPlaceholder.

## Berkas yang dibuat atau diubah

| Lokasi | Berkas |
| --- | --- |
| Root | `README.md` |
| `playhub-backend/` | `.env.example`, `package.json`, `package-lock.json`, `jest.config.ts`. File lokal `.env` juga diperbarui dan diabaikan Git. |
| `playhub-backend/prisma/` | `schema.prisma`, `migrations/20261128000000_add_users/migration.sql` |
| `playhub-backend/src/` | `main.ts` |
| `playhub-backend/src/auth/` | `auth.module.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.guard.ts`, `dto/register.dto.ts`, `dto/login.dto.ts` |
| `playhub-backend/src/games/` | `games.module.ts`, `games.controller.ts`, `games.controller.spec.ts`, `games.service.spec.ts` |
| `playhub-backend/test/` | `jest-e2e.json` |
| `src/` | `App.jsx`, `App.css`, `PlayHub.jsx`, `components/AuthPage.jsx`, `components/Header.jsx` |
| `docs/screenshots/tugas11/` | Ketiga belas PNG pada indeks, `uji.mjs`, `hasil-pengujian.json`, dan `LAPORAN.md` ini. |

Hasil instalasi, build, dan generate bersifat lokal, termasuk `node_modules/`,
`dist/`, dan `playhub-backend/src/generated/prisma/`. Petunjuk instalasi
dan penjelasan keamanan tersedia di [README proyek](../../../README.md).
