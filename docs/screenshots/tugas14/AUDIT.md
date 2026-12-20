# Tugas 14 — Audit dan persiapan deployment PlayHub

**20 Desember 2026 · Tahap 1 · Pengujian lokal**

> Pembaruan Tugas 14 — Bagian Render di bawah ini mencatat rencana awal. Konfigurasi saat ini memakai [dua project Vercel](VERCEL.md). Hasil migrasi database tercatat di [MIGRASI.md](MIGRASI.md).

Konfigurasi disiapkan untuk React di Vercel, NestJS di Render dan PostgreSQL di Neon. Belum ada deployment, koneksi ke Neon, migrasi pada database pengguna, atau perubahan kredensial. Pengujian yang menulis data menggunakan database sementara di memori.

## 1. Struktur dan kondisi awal

| Lokasi | Hasil pemeriksaan |
| --- | --- |
| Root, `src/`, `public/` | React 19, Vite 8, Axios dan Vitest. `src/App.jsx` membuat dua klien Axios untuk autentikasi dan permintaan dengan JWT. |
| `playhub-backend/` | NestJS 12 dengan npm dan lockfile terpisah. `src/main.ts` mengatur Helmet, CORS, validasi DTO dan port. `ConfigModule` sudah bersifat global. |
| `playhub-backend/src/` | Modul auth, games, ai dan prisma. `AuthGuard` melindungi operasi game dan AI. `GET /` memberi respons sederhana untuk pemeriksaan HTTP. |
| `playhub-backend/prisma/` | Dua migrasi yang sudah ada membuat tabel `games` dan `users` dengan indeks unik. Schema dan SQL tidak diubah. |
| `playhub-backend/prisma7.config.ts` | Prisma CLI dan Client 7.10.0. Adapter `@prisma/adapter-pg` 7.10.1. Generator `prisma-client` menghasilkan CommonJS di `src/generated/prisma`, yang diabaikan Git. |
| `docs/screenshots/tugas10` sampai `tugas13` | Arsip bukti, skrip API, Playwright dan Lighthouse. Sejumlah skrip menulis ulang bukti dan menghapus baris uji. Jalankan pada salinan dengan data uji terpisah. |

Alur produksi yang direncanakan adalah browser → API NestJS → Neon. Untuk membuat draf game, NestJS mengirim deskripsi ke Groq. Pengguna tetap memeriksa draf sebelum menyimpan game. Token sesi disimpan di memori React.

## 2. Inventaris nilai tetap

| Kode atau konfigurasi | Temuan dan keputusan |
| --- | --- |
| `src/App.jsx` | URL `http://localhost:3001` menjadi nilai cadangan lokal. Semua permintaan auth, game dan AI menggunakan `VITE_API_URL` yang sama. |
| `src/components/AuthPage.jsx`, `src/App.jsx` | Rute UI `/`, `/login`, `/register` memakai History API. Tambahkan rewrite Vercel agar refresh membuka aplikasi. |
| `src/components/KomunitasGame.jsx` | Endpoint publik `https://jsonplaceholder.typicode.com/users` tetap terpisah dari API PlayHub. Komponen menggunakan fetch tanpa JWT dan menampilkan tombol coba lagi jika layanan gagal. |
| `playhub-backend/src/main.ts` | Port 3001 dan origin `http://localhost:5173` menjadi nilai cadangan. Host `0.0.0.0` untuk layanan web Render. Helmet dan tiga opsi ValidationPipe dipertahankan. |
| `src/app.module.ts` di backend | Hapus contoh literal kunci Observe. Aktif hanya jika dua variabel tersedia. Nama layanan tetap `playhub-backend`. |
| `src/auth/` di backend | JWT sudah memakai `JWT_SECRET` minimal 32 byte. HS256, masa aktif 15 menit, bcrypt cost 10, password minimal 8 karakter dan maksimal 72 byte dipertahankan. |
| `src/ai/ai.service.ts` di backend | Kunci, URL dan model sudah berasal dari ConfigService. Pencocokan tepat dengan endpoint HTTPS Groq dan larangan redirect mencegah kunci dikirim ke tujuan lain. |
| AI dan validasi | Input 3–500 karakter, batas 10 permintaan per menit per proses, timeout 20 detik, keluaran JSON maksimal 512 token. Aturan draf enam kolom, nama game minimal 3 karakter, tahun 1950–2147483647 dan debounce 300 ms tetap berlaku. |
| Database | Provider PostgreSQL, nama tabel, path schema, migrasi dan output generator adalah bagian struktur proyek. URL koneksi berasal dari environment. |
| Skrip lokal | `requests.http`, arsip pengujian dan README memuat localhost, port 3001/5173, port isolasi 3013, origin uji 5174, PostgreSQL lokal 5432, nama database, ID dan data contoh. Nilai tersebut tidak dipakai oleh aplikasi produksi. |
| Build | Dua lockfile terpisah. Build Nest semula mengandalkan client yang sudah ada dan mengompilasi seluruh folder sumber. Konfigurasi Vercel dan Render belum ada. Skrip lama `nest deploy` tidak dipakai untuk Render. |

## 3. Variabel lingkungan

Gunakan [template frontend](../../../.env.example) dan [template backend](../../../playhub-backend/.env.example) hanya sebagai acuan. Jangan menimpa `.env` yang sudah ada. Hanya `VITE_API_URL` boleh masuk konfigurasi frontend PlayHub. Vite memasukkan nilainya saat build.

| Variabel | Lokal | Saat deployment nanti |
| --- | --- | --- |
| `VITE_API_URL` | Default `http://localhost:3001` | Vercel, URL HTTPS Render tanpa tambahan `/games` atau `/api`. Build ulang jika berubah. |
| `PORT` | Default 3001 | Biarkan Render menyediakan port. |
| `CORS_ORIGIN` | Default `http://localhost:5173` | Satu origin HTTPS Vercel persis tanpa path, garis miring akhir atau wildcard. Preview dengan domain lain tidak otomatis diizinkan. |
| `DATABASE_URL` | Koneksi PostgreSQL lokal | Koneksi Neon pooled dengan host `-pooler` untuk PrismaPg. |
| `DIRECT_URL` | Boleh kosong | Koneksi Neon langsung untuk CLI pada branch dan database yang sama. Pertahankan parameter TLS yang diberikan Neon pada kedua URL. |
| `JWT_SECRET` | Rahasia lokal yang sudah ada | Nilai acak tersendiri minimal 32 byte, hanya di backend. |
| `AI_API_KEY` | Kunci Groq backend | Rahasia Render. Jika konfigurasi AI tidak lengkap, fitur AI mengembalikan 503. |
| `AI_API_URL` | `https://api.groq.com/openai/v1/chat/completions` | Endpoint yang sama di Render. |
| `AI_MODEL` | Contoh Tugas 13 `openai/gpt-oss-20b` | Gunakan model Groq yang tersedia untuk akun. |
| `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` | Opsional | Biarkan keduanya kosong jika tidak memakai Observe. |

## 4. Kode sebelum dan sesudah

Potongan berikut berfokus pada baris yang berubah. Path backend dihitung dari `playhub-backend/`.

### URL frontend dan build Vercel

Sebelum di `src/App.jsx`

```js
const baseURL = "http://localhost:3001";
```

Sesudah

```js
const baseURL = import.meta.env.VITE_API_URL?.trim() || "http://localhost:3001";
const authApi = axios.create({ baseURL });
```

Sebelumnya Vite belum memeriksa konfigurasi Vercel. Sekarang `vite.config.js` menghentikan build jika alamat HTTPS belum tersedia ketika `VERCEL=1`.

```js
if (process.env.VERCEL === '1') {
  const apiUrl = process.env.VITE_API_URL?.trim()
  if (!URL.canParse(apiUrl) || new URL(apiUrl).protocol !== 'https:') {
    throw new Error('Isi VITE_API_URL di Vercel dengan URL HTTPS backend Render.')
  }
}
```

### Port dan CORS NestJS

Sebelum di `src/main.ts`

```ts
app.enableCors({
  origin: 'http://localhost:5173',
});
await app.listen(3001);
```

Sesudah

```ts
const config = app.get(ConfigService);
const port = Number(config.get<string>('PORT')?.trim() || '3001');
const origin = config.get<string>('CORS_ORIGIN')?.trim() || 'http://localhost:5173';
// Validasi port dan origin dilakukan sebelum enableCors.
app.enableCors({ origin });
await app.listen(port, '0.0.0.0');
```

### Prisma 7 dan Neon

Sebelum di `prisma7.config.ts`

```ts
import { defineConfig, env } from 'prisma/config';
// Di dalam defineConfig
datasource: { url: env('DATABASE_URL') },
```

Sesudah

```ts
import 'dotenv/config';
import { defineConfig } from 'prisma/config';
// Di dalam defineConfig
datasource: {
  url: process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL || '',
},
```

Pemuatan `dotenv/config` tetap digunakan dan `dotenv` dinyatakan langsung di package serta lockfile. Generate dapat berjalan tanpa kredensial. Perintah yang mengakses database memerlukan URL valid. Tidak ada `url` atau `directUrl` yang ditambahkan ke `schema.prisma`. Kode runtime `src/prisma/prisma.service.ts` tetap memakai adapter yang sudah ada.

```ts
const adapter = new PrismaPg({
  connectionString: config.getOrThrow<string>('DATABASE_URL'),
});
super({ adapter });
```

### NestJS Observe

Sebelum di `src/app.module.ts`

```ts
appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
```

Sesudah

```ts
enabled: Boolean(process.env.OBSERVE_APP_KEY && process.env.OBSERVE_APP_SECRET),
appKey: process.env.OBSERVE_APP_KEY,
appSecret: process.env.OBSERVE_APP_SECRET,
```

### Build dan start backend

Sebelum di `package.json`

```json
{
  "build": "nest build",
  "start:prod": "node dist/main"
}
```

Sesudah

```json
{
  "prisma:generate": "prisma generate --config prisma7.config.ts",
  "prisma:validate": "prisma validate --config prisma7.config.ts",
  "prisma:migrate:deploy": "prisma migrate deploy --config prisma7.config.ts",
  "prebuild": "npm run prisma:generate",
  "build": "nest build",
  "start:prod": "node dist/main.js"
}
```

Di `tsconfig.build.json`, `"include": ["src"]` menjadi `"include": ["src/main.ts"]`. TypeScript mengikuti impor dari entry point. File latihan lepas tidak ikut ke `dist`. Jest tetap mencari berkas tes melalui konfigurasi tersendiri.

## 5. Konfigurasi hosting baru

Kedua file berikut sebelumnya belum ada. Ini adalah persiapan untuk tahap berikutnya.

| Target | Direktori | Instalasi dan build | Hasil atau start |
| --- | --- | --- | --- |
| [Vercel](../../../vercel.json) | Root repositori | `npm ci --include=dev` lalu `npm run build` | `dist` |
| [Render](../../../render.yaml) | `playhub-backend` | `npm ci --include=dev && npm run build` | `npm run start:prod` |

File [`.vercelignore`](../../../.vercelignore) mengecualikan backend, dokumentasi dan file environment dari unggahan frontend. Aturan SPA di `vercel.json` mendukung akses langsung ke halaman login dan register.

```json
"rewrites": [
  { "source": "/(.*)", "destination": "/index.html" }
]
```

Bagian inti Blueprint Render

```yaml
rootDir: playhub-backend
autoDeployTrigger: "off"
buildCommand: npm ci --include=dev && npm run build
startCommand: npm run start:prod
healthCheckPath: /
```

Blueprint menggunakan Node 24, mode production dan paket free sebagai pilihan awal. Nilai privat menggunakan `sync: false`. Pemeriksaan `/` hanya memastikan proses HTTP merespons. Pemeriksaan itu tidak menjamin Neon atau Groq tersedia.

**Migrasi sengaja terpisah.** Pada tahap deployment nanti, pastikan kedua URL menunjuk ke target Neon yang benar. Periksa riwayat dengan `npx prisma migrate status --config prisma7.config.ts` dari folder backend. Untuk database baru, terapkan migrasi yang tersimpan dengan `npm run prisma:migrate:deploy` sebelum menerima traffic. Jika tabel sudah ada tanpa riwayat yang sesuai, tinjau baseline terlebih dahulu. Migrasi ini tidak memindahkan isi database lokal. Jangan gunakan reset.

## 6. Verifikasi lokal

Lingkungan pengujian memakai Windows, Node 24.22.1 dan npm 11.19.1. Untuk mengulang pada instalasi yang sudah memiliki dependensi dan database lokal, gunakan dua terminal. Pada instalasi bersih, jalankan `npm ci --include=dev` di masing-masing direktori terlebih dahulu.

**Terminal backend** dari root

```powershell
cd playhub-backend
npm run prisma:validate
npm run build
npm test -- --runInBand
npm run test:cov -- --runInBand
npm run test:e2e -- --runInBand
npm run lint
npm run start:prod
```

Untuk pengembangan harian, `npm run start:dev` menjalankan NestJS dalam mode watch setelah client tersedia.

**Terminal frontend** dari root

```powershell
npm test
npm run lint
npm run build
npm run dev -- --port 5173 --strictPort
```

Buka `http://localhost:5173/register` atau `http://localhost:5173/login`. Jika port frontend berubah, sesuaikan `CORS_ORIGIN`. Jika port backend berubah, sesuaikan `VITE_API_URL`. Mulai ulang proses terkait setelah mengubah konfigurasi lokal.

### Hasil pemeriksaan

| Pemeriksaan | Hasil |
| --- | --- |
| Instalasi bersih | Kedua lockfile berhasil dipakai oleh `npm ci --include=dev` dalam salinan tanpa file TP atau `.env` asli. npm memperingatkan tentang `glob@10.5.0` dan skrip instalasi dependensi backend. |
| Frontend | Build berhasil. Vitest **19/19**. Vite dev melayani `/`, `/login` dan `/register` dengan HTTP 200. |
| Backend | Validasi schema, generate dan build berhasil. Jest **23/23**, E2E **2/2**. Coverage unit Jest mencatat 39,35% statement. Tes coverage mengulang 23 tes yang sama. |
| Lint | Kedua perintah selesai dengan kode 0. Backend bersih. Dua peringatan lama di `KomunitasGame.jsx` terkait parameter `err` yang tidak digunakan dan pembaruan state dari effect. Komponen tidak diubah. |
| PostgreSQL lokal | Pemeriksaan hanya-baca mengonfirmasi tabel `games` dan `users`. Tidak mengambil isi tabel untuk laporan. |
| Prisma CLI | Tiga skenario URL sintetis lulus. `DIRECT_URL` diutamakan ketika tersedia. Nilai spasi atau variabel yang absen memakai `DATABASE_URL`. |
| Simulasi Vercel | Dengan `VERCEL=1`, build tanpa URL ditolak. Build dengan domain HTTPS contoh berhasil. Bundle memakai URL contoh tanpa `localhost:3001` dan tanpa nama variabel rahasia backend yang diperiksa. |
| Simulasi Render | Build bersih dengan `NODE_ENV=production` berhasil tanpa file environment. `npm run start:prod` merespons pada port uji. Port bawaan dan port khusus lulus pemeriksaan HTTP, Helmet, CORS preflight dan 401 tanpa JWT. Origin lain tidak mendapat izin yang cocok. Wildcard dan port 99999 ditolak saat startup. |
| Berkas hosting | JSON dan YAML dapat dibaca. Direktori aplikasi, output, rewrite, penonaktifan auto-deploy dan penanda nilai privat diverifikasi secara lokal. |
| Git | `.env` backend diabaikan Git. Dua file latihan tetap tidak terlacak dan tidak ikut hasil kompilasi akhir. Tidak ada file yang di-stage. |

**Total 44 tes utama lulus.** Cakupan unit masih terbatas. Skenario integrasi berikut menambah pemeriksaan perilaku aplikasi.

### Regresi Tugas 9–13

Salinan uji memakai PGlite di memori dengan dua berkas SQL proyek, enam game sintetis dan rahasia JWT sementara. Operasi tambah, ubah serta hapus hanya menyentuh data buatan di memori. Untuk mengulang, isolasikan juga `.env` backend dalam salinan karena skrip arsip membacanya langsung. Keluaran gambar dan laporan lama di repositori tetap utuh.

| Tugas | Skenario yang dijalankan | Hasil |
| --- | --- | --- |
| 9 | Delapan kasus bernomor dari `playhub-backend/requests.http` dengan JWT uji | Lulus berurutan 200, 201, 200, 200, 200, 404, 400, 409. |
| 10 | `uji-api.cjs` dengan tambahan header JWT dari alat uji sementara, karena sejak Tugas 11 rute game memerlukan autentikasi | CRUD, CORS, perbandingan tabel dan persistensi sesudah restart backend lulus. |
| 11 | `uji.mjs` di Chromium | Register, validasi, duplikat, bcrypt, login, Bearer, Helmet, CORS, CRUD, logout, layar 390 px, kedaluwarsa dan 401 lulus. |
| 12 | `audit.mjs after` memakai Lighthouse 13.7.0 pada build lokal | Tiga skor performance desktop 100, 100, 100. Angka ini hanya berlaku untuk data sintetis dan lingkungan lokal. |
| 13 | `uji.mjs` dua kali, dengan simulasi Groq lalu endpoint resmi Groq | Keduanya lulus. Mencakup 400, 401, penolakan kunci uji, normalisasi, draf, edit, simpan, pencarian, debounce, filter dan logout. Hanya deskripsi game uji dikirim ke Groq. |

### Hal yang masih perlu diverifikasi saat deployment diizinkan

- Periksa domain final Vercel dan Render, akses langsung ke rute SPA, CORS dari browser dan proses start pada host sebenarnya.
- Pastikan target Neon, TLS, kedua jenis koneksi, status migrasi dan hak akses benar. Uji baca/tulis dengan data uji yang terpisah dari data pengguna.
- Uji kembali login dan AI pada lingkungan produksi. Koleksi game saat ini bersifat bersama untuk pengguna terautentikasi. Batas AI juga berlaku bersama dalam satu proses. Kedua perilaku lama dipertahankan.

## 7. Referensi teknis

- [Prisma ORM 7 dan pemuatan URL CLI](https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference) menjelaskan konfigurasi datasource serta generate tanpa URL.
- [Neon dan koneksi PostgreSQL](https://neon.com/docs/connect/connect-from-any-app) menjelaskan penggunaan koneksi pooled dan langsung.
- [Vite di Vercel](https://vercel.com/docs/frameworks/frontend/vite) dan [pengecualian berkas Vercel](https://vercel.com/docs/deployments/vercel-ignore) menjadi acuan untuk SPA dan batas unggahan.
- [Web service Render](https://render.com/docs/web-services) dan [spesifikasi Blueprint](https://render.com/docs/blueprint-spec) menjadi acuan host, port, health check dan auto-deploy.
