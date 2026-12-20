# Tugas 14 — Koreksi deployment PlayHub di Vercel

**20 Desember 2026 · Konfigurasi dan pengujian lokal**

Frontend dan backend memakai dua project Vercel dari repositori Git yang sama. Masing-masing punya `package.json`, lockfile, `vercel.json`, dan `.vercelignore` sendiri. PostgreSQL tetap menggunakan [Neon yang sudah dimigrasikan](MIGRASI.md). Bagian Render dalam [audit awal](AUDIT.md) merupakan catatan tahap sebelumnya.

## Kendala dan diagnosis

Log yang dilaporkan untuk project backend memuat dua baris berikut.

```text
> playhub-react@0.0.0 build
> vite build
```

Hanya `package.json` di root repositori yang cocok dengan nama dan perintah tersebut. Paket backend bernama `playhub-backend@0.0.1` dan menjalankan `nest build`. Artinya, proses build yang gagal menggunakan paket frontend. Peringatan npm audit berasal dari dependensi frontend dan tidak menjelaskan pemilihan paket tersebut.

Dua hal perlu diperiksa secara terpisah.

1. **Direktori kerja.** Jika Root Directory project backend masih `./`, Vercel membaca konfigurasi Vite, output statis `dist` dan rewrite ke `index.html`. Override yang memaksa build dari root atau pemilihan project yang keliru juga bisa menghasilkan log tersebut. Nilai dashboard saat kegagalan belum diverifikasi langsung.
2. **Berkas yang tersedia.** Sebelumnya hanya ada `.vercelignore` di root dengan pola `playhub-backend/`. Menurut [aturan monorepo Vercel](https://vercel.com/docs/deployments/vercel-ignore#monorepos), jika project tidak mempunyai `.vercelignore` sendiri, Vercel memakai aturan dari root repositori. Aturan ignore dapat menyisihkan sumber backend. File tersebut tidak menentukan direktori kerja npm.

## Perbaikan di repositori

| Sebelum | Sesudah |
| --- | --- |
| Hanya ada [vercel.json frontend](../../../vercel.json). | [vercel.json backend](../../../playhub-backend/vercel.json) memilih preset `nestjs`, instalasi lengkap dan build npm dari folder backend. |
| Folder backend dikecualikan oleh [aturan frontend](../../../.vercelignore) tanpa aturan khusus backend. | [Aturan backend](../../../playhub-backend/.vercelignore) memiliki prioritas di project backend, mempertahankan source, konfigurasi TypeScript, schema, migrasi dan lockfile. File environment, TP, tes, hasil kompilasi dan client lama dikecualikan. |
| Pesan validasi URL dan contoh env mengacu ke Render. | Petunjuk kini menggunakan dua project Vercel. `render.yaml` disimpan sebagai arsip dan dikecualikan dari unggahan frontend. |
| Metadata lokal Vercel berpotensi masuk Git. | `.vercel/` diabaikan untuk kedua project. |

Konfigurasi baru di `playhub-backend/vercel.json`

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nestjs",
  "installCommand": "npm ci --include=dev",
  "buildCommand": "npm run build"
}
```

Kode frontend tetap memakai `VITE_API_URL` dan rewrite SPA ke `/index.html` untuk `/login` dan `/register`. Tidak ada rewrite SPA di backend. [Integrasi NestJS Vercel](https://vercel.com/docs/frameworks/backend/nestjs) mengenali `src/main.ts` dengan `bootstrap()` dan `app.listen()` sebagai satu Function. Tidak diperlukan handler tambahan atau perintah start terpisah.

## Pengaturan dashboard Vercel

Di **Settings → Build and Deployment**, periksa kedua project sesuai [panduan monorepo Vercel](https://vercel.com/docs/monorepos). Gunakan repositori yang sama dan atur direktori masing-masing. Nonaktifkan override dashboard lama yang bertentangan dengan file konfigurasi.

| Pengaturan | Frontend | Backend |
| --- | --- | --- |
| Root Directory | `./` | `playhub-backend` |
| Framework Preset | Vite | NestJS |
| Node.js | 24.x | 24.x |
| Install Command dari berkas | `npm ci --include=dev` | `npm ci --include=dev` |
| Build Command dari berkas | `npm run build` | `npm run build` |
| Output Directory | `dist` | Default NestJS, matikan Override dan kosongkan nilainya |
| Development Command | Default | Default |
| Include source files outside the Root Directory | Tidak diperlukan | Nonaktif, semua kebutuhan backend ada di dalam foldernya |

Root Directory ditetapkan di masing-masing project Vercel. Jangan menambahkan `cd playhub-backend` di Build Command ketika direktori itu sudah dipilih. Jangan memasukkan `vite build`, `npm run start:prod`, direktori output statis, atau perintah migrasi ke pengaturan backend.

### Environment Variables

| Project | Nama | Nilai yang diperlukan |
| --- | --- | --- |
| Frontend | `VITE_API_URL` | Origin HTTPS publik project backend, tanpa `/api`, `/games` atau garis miring akhir. Nilai masuk saat build. |
| Backend | `CORS_ORIGIN` | Origin HTTPS frontend persis, tanpa path atau garis miring akhir. Hanya satu origin didukung. |
| Backend | `DATABASE_URL` | URL pooled Neon dengan TLS. |
| Backend | `JWT_SECRET` | Rahasia acak minimal 32 byte. |
| Backend | `AI_API_KEY` | Kunci Groq yang disimpan sebagai rahasia backend. |
| Backend | `AI_API_URL` | `https://api.groq.com/openai/v1/chat/completions` |
| Backend | `AI_MODEL` | Model yang tersedia di Groq, misalnya `openai/gpt-oss-20b`. |

Pilih cakupan Production untuk domain tetap. Jika memakai Preview, cocokkan origin frontend dan backend untuk lingkungan tersebut. Jangan menaruh rahasia di variabel `VITE_*`. Biarkan platform mengatur port. `DIRECT_URL` digunakan dalam proses migrasi terpisah dan tidak dibutuhkan oleh Function atau proses generate.

### Prisma 7

Urutan build yang diharapkan di project backend

```text
playhub-backend@0.0.1 prebuild
npm run prisma:generate
prisma generate --config prisma7.config.ts
Generated Prisma Client
playhub-backend@0.0.1 build
nest build
```

Hook `prebuild` di [package.json backend](../../../playhub-backend/package.json) sudah menjalankan generate pada setiap `npm run build`. Opsi `--include=dev` menyediakan Prisma CLI dan Nest CLI. Generator menulis ke `src/generated/prisma`. Saat runtime, `PrismaPg` menggunakan `DATABASE_URL`. Tidak ada migrasi saat install atau build.

## Peringatan npm audit frontend

Audit online dengan npm 11.19.1 menemukan satu kerentanan **critical** pada Vite 8.3.5, dependensi pengembangan langsung. [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) menjelaskan risiko eksekusi kode jarak jauh pada server pengembangan yang terekspos jaringan. Untuk seri 8.3, perbaikan dimulai pada 8.3.7. Hindari membuka server pengembangan ke jaringan publik.

| Uji | Hasil |
| --- | --- |
| `npm audit` pada lockfile proyek | 1 critical |
| `npm audit --omit=dev` | 0 temuan |
| Salinan terpisah dengan `npm install -D vite@8.3.7` | Rolldown 1.2.19, audit 0 temuan, 19 tes lulus dan build berhasil |

Versi di repositori tetap 8.3.5 karena tahap ini memeriksa peringatan. Rekomendasi pembaruan terarah di root saat siap memperbarui dependensi adalah `npm install -D vite@8.3.7`, lalu ulangi `npm audit`, `npm test` dan `npm run build`. Tidak ada pembaruan paksa.

## Hasil verifikasi lokal

| Pemeriksaan | Hasil |
| --- | --- |
| Kedua `vercel.json` | Valid terhadap [schema resmi Vercel](https://openapi.vercel.sh/vercel.json). |
| Pola ignore | File penting setiap aplikasi lolos. File environment dan latihan TP tidak masuk salinan build. |
| React Vite | 19/19 tes lulus. Build lokal dan build bersih dengan `VERCEL=1` serta URL HTTPS contoh berhasil. Bundle memakai URL contoh tanpa alamat API localhost atau nama variabel rahasia backend yang diperiksa. |
| NestJS | Build berhasil. Jest 23/23 dan E2E 2/2 lulus dengan variabel uji terisolasi. |
| Prisma 7 | Schema valid. Client 7.10.0 berhasil dibuat. File TypeScript dan hasil kompilasi JavaScript tersedia. |
| Lint | Kedua perintah selesai dengan kode 0. Dua peringatan lama di `KomunitasGame.jsx` tentang parameter `err` dan pembaruan state di effect. |
| Builder resmi `@vercel/nestjs` 37.0.1 | Salinan bersih dari source backend mendeteksi `src/main.ts`, menjalankan `playhub-backend@0.0.1` dan menghasilkan satu Function. Pengujian Node 24.x menyertakan client Prisma, compiler PostgreSQL, adapter dan bcrypt tanpa file environment. |
| Startup dari paket Function | Pengujian lokal di Windows, Node 24.22.1 dengan konfigurasi sintetis. `GET /` menghasilkan 200, preflight CORS 204, `GET /games` dan `POST /ai/parse-game` tanpa JWT menghasilkan 401. |

Total 44 tes aplikasi lulus. Pengujian tambahan dengan patch Vite mengulang 19 tes frontend yang sama. Pemeriksaan paket lokal tidak menguji infrastruktur Vercel, akses Neon atau respons Groq.

## Pemeriksaan untuk deployment berikutnya

1. Pastikan revisi Git yang dipilih sudah berisi dua file konfigurasi di `playhub-backend/`. Perubahan yang hanya ada di komputer belum terlihat dalam build dari Git.
2. Cocokkan nama project, Root Directory, preset dan environment di dashboard. Jika log backend masih menampilkan `playhub-react` atau `vite build`, periksa project serta override sebelum mengubah kode. Jangan menambahkan `VITE_API_URL` ke backend untuk melewati validasi Vite.
3. Setelah deployment diizinkan, periksa log pembuatan Prisma Client. Uji `GET /` di backend untuk HTTP 200 dan `GET /games` tanpa token untuk HTTP 401. Respons HTML frontend pada rute API menunjukkan target atau rewrite yang keliru.
4. Periksa akses langsung ke `/login` dan `/register` di frontend, lalu pastikan permintaan API menggunakan domain backend dan origin yang diizinkan.

Tidak ada perubahan fitur, migrasi, penulisan ke database, commit, push atau deployment dalam pemeriksaan ini. Dashboard Vercel dan perilaku domain produksi belum diuji.
