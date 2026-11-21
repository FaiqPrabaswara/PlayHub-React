# PlayHub — Web Tugas 9 dan Tugas 10

PlayHub menggunakan React + Vite untuk frontend, NestJS untuk REST API, dan
PostgreSQL melalui Prisma 7 untuk penyimpanan data. Implementasi Tugas 10
menggantikan penyimpanan array pada Tugas 9 sehingga data tetap tersimpan setelah
backend dimulai ulang. Dokumentasi Tugas 9 tetap tersedia pada bagian arsip di bawah.

## Tugas 10 — PostgreSQL dan Prisma 7

### Konfigurasi database

| Pengaturan | Nilai lokal |
| --- | --- |
| Server database | PostgreSQL |
| Host dan port | `localhost:5432` |
| Database | `playhub_db` |
| Tabel game | `games` |
| Backend | `http://localhost:3001` |
| Frontend dan origin CORS | `http://localhost:5173` |

Buat database `playhub_db` melalui pgAdmin jika belum ada. Salin
[`playhub-backend/.env.example`](playhub-backend/.env.example) menjadi
`playhub-backend/.env`, kemudian isi `DATABASE_URL` dengan koneksi PostgreSQL lokal
beserta username dan password milik sendiri. Template sengaja tidak berisi nilai
koneksi. Jangan mengunggah `.env` atau menaruh password di kode, README, maupun screenshot.

Konfigurasi Prisma 7 berada di
[`prisma7.config.ts`](playhub-backend/prisma7.config.ts), yang membaca variabel
lingkungan tersebut. Karena nama file konfigurasinya khusus, perintah Prisma
di bawah selalu menggunakan `--config prisma7.config.ts`.

### Model Game dan migration

Model pada [`schema.prisma`](playhub-backend/prisma/schema.prisma):

```prisma
model Game {
  id             Int     @id @default(autoincrement())
  nama           String  @unique
  genre          String
  platform       String
  developer      String
  tahunRilis     Int
  sudahDimainkan Boolean @default(false)

  @@map("games")
}
```

Migration awal
[`20261121171219_init`](playhub-backend/prisma/migrations/20261121171219_init/migration.sql)
membuat tabel `games`, primary key `id`, dan unique index pada `nama`.
File schema dan migration disimpan dalam repository. Prisma Client dihasilkan
ke `playhub-backend/src/generated/prisma/` dan tidak perlu diunggah.

### CRUD melalui PrismaService

[`PrismaService`](playhub-backend/src/prisma/prisma.service.ts) menggunakan
`PrismaClient` dengan adapter `PrismaPg` dari `@prisma/adapter-pg`. Koneksi dibuka
pada `onModuleInit` dan ditutup pada `onModuleDestroy`. `PrismaModule`
menyediakan service ini untuk digunakan oleh
[`GamesService`](playhub-backend/src/games/games.service.ts).

| Metode | Endpoint | Operasi Prisma | Status berhasil |
| --- | --- | --- | --- |
| GET | `/games` | `game.findMany()` | 200 |
| GET | `/games/:id` | `game.findUnique()` | 200 |
| POST | `/games` | `game.create()` | 201 |
| PATCH | `/games/:id` | `game.update()` | 200 |
| DELETE | `/games/:id` | `game.delete()` | 200 |

Validasi tetap memakai DTO dan `ValidationPipe`. ID yang tidak ditemukan
menghasilkan 404; nama duplikat pada POST maupun PATCH menghasilkan 409.
Keunikan nama mengikuti unique index PostgreSQL tanpa normalisasi huruf besar/kecil.
Tombol Edit frontend saat ini mengubah nama, sedangkan API PATCH mendukung
perubahan sebagian field valid lainnya, termasuk genre.

### Menjalankan backend dan frontend

Siapkan Node.js/npm yang kompatibel dengan dependensi proyek, PostgreSQL yang
berjalan, database `playhub_db`, dan `.env` lokal yang sudah diisi.
Jalankan dari root proyek pada dua terminal terpisah.

Terminal 1 — backend:

```bash
cd playhub-backend
npm ci
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run start:dev
```

`migrate deploy` menerapkan migration yang belum dijalankan. Pada database proyek
yang sudah memiliki migration tersebut, migration tidak dijalankan ulang.
Jangan memakai `migrate reset` atau melakukan reset data untuk menjalankan proyek.
Jika ingin melihat status migration:

```bash
npx prisma migrate status --config prisma7.config.ts
```

Terminal 2 — frontend, dari root proyek:

```bash
npm ci
npm run dev -- --port 5173 --strictPort
```

Buka `http://localhost:5173`. Backend berjalan pada port 3001 dan frontend
mengakses `http://localhost:3001/games`. Di PowerShell yang memblokir `npm.ps1`,
gunakan `npm.cmd` dan `npx.cmd` untuk perintah yang sama.

Pemeriksaan build:

```bash
# Dari root proyek
npm run build

# Dari folder playhub-backend
npm run build
```

### Hasil pengujian CRUD dan persistensi

Pengujian aktual pada 22 November 2026 (WIB) berhasil. Ringkasan dan respons
lengkap tersedia di
[`hasil-pengujian.json`](docs/screenshots/tugas10/hasil-pengujian.json).

| Pengujian | Hasil |
| --- | --- |
| PostgreSQL dan GET semua game | 6 game utama; HTTP 200; data API sesuai query PostgreSQL |
| GET berdasarkan ID | HTTP 200; data sesuai |
| POST `Game Testing Tugas 10` | HTTP 201; ID aktual hasil POST adalah 7 |
| PATCH game sementara | HTTP 200; genre menjadi `RPG Testing` |
| Restart backend lalu GET | HTTP 200; data dan genre tetap tersimpan |
| Verifikasi PostgreSQL setelah restart | Data sementara sesuai hasil PATCH |
| DELETE menggunakan ID hasil POST | HTTP 200; GET berikutnya 404 |
| Pemeriksaan akhir tabel | Keenam game utama tetap sama persis dengan data awal |

Enam game utama adalah Minecraft, Valorant, Elden Ring, Stardew Valley,
Hollow Knight, dan Terraria. Game sementara ID 7 sudah dihapus. Pada pengujian
ulang, selalu gunakan ID baru dari respons POST, jangan mengasumsikan ID 7.

### Dokumentasi screenshot Tugas 10

Folder [`docs/screenshots/tugas10/`](docs/screenshots/tugas10/) berisi **14 PNG asli**
yang diambil menggunakan Playwright dan Chromium. Screenshot frontend dibuat
dari aplikasi yang berjalan; enam game berhasil dimuat tanpa error JavaScript.

| File | Isi |
| --- | --- |
| [01-database-games.png](docs/screenshots/tugas10/01-database-games.png) | Dokumentasi hasil SELECT PostgreSQL langsung pada sesi screenshot |
| [02-get-all.png](docs/screenshots/tugas10/02-get-all.png) | GET semua game aktual, HTTP 200 |
| [03-get-by-id.png](docs/screenshots/tugas10/03-get-by-id.png) | GET detail aktual, HTTP 200 |
| [04-post-game.png](docs/screenshots/tugas10/04-post-game.png) | Arsip POST aktual, HTTP 201 |
| [05-patch-game.png](docs/screenshots/tugas10/05-patch-game.png) | Arsip PATCH aktual, HTTP 200 |
| [06-persistensi-setelah-restart.png](docs/screenshots/tugas10/06-persistensi-setelah-restart.png) | Arsip GET setelah restart dan catatan restart |
| [07-delete-game.png](docs/screenshots/tugas10/07-delete-game.png) | Arsip DELETE aktual, HTTP 200 |
| [07b-get-setelah-delete.png](docs/screenshots/tugas10/07b-get-setelah-delete.png) | Arsip GET setelah DELETE, HTTP 404 |
| [08-frontend-desktop.png](docs/screenshots/tugas10/08-frontend-desktop.png) | Desktop, viewport 1440 × 900 |
| [08-frontend-desktop-full.png](docs/screenshots/tugas10/08-frontend-desktop-full.png) | Seluruh halaman desktop |
| [08-frontend-desktop-daftar-game.png](docs/screenshots/tugas10/08-frontend-desktop-daftar-game.png) | Daftar game pada desktop |
| [09-frontend-mobile.png](docs/screenshots/tugas10/09-frontend-mobile.png) | Emulasi mobile, viewport 390 × 844 |
| [09-frontend-mobile-full.png](docs/screenshots/tugas10/09-frontend-mobile-full.png) | Seluruh halaman mobile |
| [09-frontend-mobile-daftar-game.png](docs/screenshots/tugas10/09-frontend-mobile-daftar-game.png) | Daftar game pada mobile |

Bukti API/database adalah screenshot halaman dokumentasi lokal yang menampilkan
hasil aktual, bukan screenshot Postman atau pgAdmin. Bukti CRUD dan restart
menampilkan arsip pengujian sebelumnya, diberi label dan waktu sumber secara jelas;
operasi tulis tersebut tidak dijalankan ulang saat screenshot. Tidak ada respons
API yang dikarang. Rincian dimensi dan verifikasi tersedia dalam
[`hasil-screenshot-playwright.json`](docs/screenshots/tugas10/hasil-screenshot-playwright.json)
dan [laporan pengujian](docs/screenshots/tugas10/LAPORAN.txt).

Untuk mengambil ulang screenshot setelah kedua server berjalan:

```bash
npm ci
npx playwright install chromium
node docs/screenshots/tugas10/ambil-screenshot.mjs
```

Skrip screenshot hanya menjalankan GET API dan SELECT database. File `.env`,
`node_modules/`, hasil build, laporan sementara Playwright, dan Prisma Client
hasil generate diabaikan oleh Git. `.env.example` hanya berisi template kosong.

## Dokumentasi Tugas 9 (arsip)

Bagian berikut mempertahankan dokumentasi implementasi Tugas 9. Keterangan
penyimpanan array dan perilaku duplikat di bagian ini menjelaskan versi Tugas 9;
implementasi saat ini mengikuti bagian Tugas 10 di atas. Seluruh screenshot
Tugas 9 di `docs/screenshots/` tetap dipertahankan.

PlayHub adalah aplikasi pengelolaan daftar game dengan frontend React + Vite
(JavaScript/JSX), backend NestJS + TypeScript, dan Axios untuk komunikasi API.

## Fitur

- Menampilkan daftar game dan ringkasan jumlah game.
- Menambahkan game melalui form: nama, genre, platform, developer, tahun rilis,
  dan status sudah dimainkan.
- Mengubah nama game melalui tombol Edit dan menghapus game dengan konfirmasi.
- Menampilkan status pemuatan, pesan kegagalan, dan bagian komunitas game.
- Backend menyediakan CRUD, validasi input, serta respons error 400, 404, dan 409.

Data disimpan dalam array di memori backend, belum menggunakan database.
Data akan hilang saat backend dimulai ulang.

## Struktur proyek

```text
PlayHub-React-master/
├── src/                     # Frontend React dan komponen
├── public/                  # Aset publik frontend
├── index.html
├── package.json             # Dependensi dan perintah frontend
├── vite.config.js
├── playhub-backend/
│   ├── src/
│   │   ├── games/           # Controller, service, DTO, dan entity game
│   │   └── main.ts          # Port, CORS, dan validasi
│   ├── test/
│   ├── requests.http        # Contoh request API
│   └── package.json         # Dependensi dan perintah backend
└── docs/screenshots/        # Screenshot asli pengujian
```

## Menjalankan aplikasi

Siapkan Node.js dan npm yang kompatibel dengan dependensi proyek. Jalankan
backend dan frontend pada dua terminal terpisah dari root proyek.

Terminal 1 — backend:

```bash
cd playhub-backend
npm install
npm run start:dev
```

API berjalan di `http://localhost:3001`. Terminal 2 — frontend:

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`. Pastikan port 5173 tersedia karena CORS backend
mengizinkan origin tersebut. Frontend mengakses API `http://localhost:3001/games`.

Untuk memeriksa build, jalankan `npm run build` di root dan di folder
`playhub-backend`. Folder `node_modules/`, `dist/`, dan file `.env` diabaikan oleh
aturan `.gitignore` masing-masing.

## Endpoint API

URL dasar: `http://localhost:3001`.

| Metode | Endpoint | Fungsi | Status berhasil |
| --- | --- | --- | --- |
| GET | `/games` | Menampilkan semua game | 200 |
| GET | `/games/:id` | Menampilkan game berdasarkan ID | 200 |
| POST | `/games` | Menambahkan game | 201 |
| PATCH | `/games/:id` | Mengubah sebagian data game | 200 |
| DELETE | `/games/:id` | Menghapus dan mengembalikan game yang dihapus | 200 |

Contoh body POST dengan header `Content-Type: application/json`:

```json
{
  "nama": "Minecraft",
  "genre": "Sandbox",
  "platform": "PC",
  "developer": "Mojang",
  "tahunRilis": 2011,
  "sudahDimainkan": true
}
```

PATCH menerima sebagian kolom, misalnya `{"nama": "Minecraft Java"}`.
API mendukung perubahan kolom game lainnya, sedangkan tombol Edit di frontend
saat ini hanya mengubah nama.

- **400:** input tidak valid, kolom tambahan yang tidak diizinkan, atau ID bukan
  angka. Nama minimal 3 karakter; genre, platform, dan developer berupa string
  tidak kosong; tahun rilis berupa angka minimal 1950; status berupa boolean.
- **404:** ID game tidak ditemukan.
- **409:** POST menggunakan nama yang sudah ada, tanpa membedakan huruf besar
  dan kecil. Pemeriksaan nama duplikat saat ini hanya dilakukan pada POST.

## Dokumentasi screenshot

Tersedia 14 screenshot PNG asli di
[`docs/screenshots/`](docs/screenshots/README.md), mencakup dokumentasi API,
respons error, frontend, dan resource NestJS. Daftar file tersedia pada indeks
tersebut. Tidak ada screenshot baru yang dibuat atau pengujian API/UI yang
dijalankan ulang selama penyiapan repository ini. Contoh request tersedia di
[`playhub-backend/requests.http`](playhub-backend/requests.http).
