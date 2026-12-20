# Tugas 14 — Migrasi PostgreSQL production ke Neon

**20 Desember 2026 · Verifikasi akhir pukul 20.18.47 WIB**

Kedua migrasi Prisma berhasil diterapkan di Neon. Enam game utama sudah tersalin dan seluruh kolomnya cocok dengan data lokal. Tabel `users` kosong. Koneksi langsung dan koneksi pooling berhasil diverifikasi.

## Konfigurasi dan target

- Prisma CLI 7.10.0 menggunakan [prisma7.config.ts](../../../playhub-backend/prisma7.config.ts), [schema.prisma](../../../playhub-backend/prisma/schema.prisma) dan direktori [migrations](../../../playhub-backend/prisma/migrations/).
- Proses migrasi membaca `playhub-backend/.env.production` secara eksplisit dengan `dotenv.parse`. Hanya `DIRECT_URL` dan `DATABASE_URL` dari file itu yang dipilih untuk koneksi production. `DOTENV_CONFIG_PATH` diarahkan ke `.env.production` pada proses CLI. File `.env` lokal tidak diubah.
- Kedua file environment diabaikan Git. Alamat server, identitas proyek, nama database, akun dan kredensial tidak dicatat dalam laporan.
- Kedua URL memakai PostgreSQL dengan TLS dan sertifikat terverifikasi. Host langsung dan host dengan penanda `-pooler` berpasangan. Kedua sesi melaporkan identitas proyek, branch dan endpoint Neon yang sama, dengan database yang sama dan schema `public`.
- Sebelum migrasi, katalog tujuan kosong. Tidak ada tabel aplikasi, riwayat migrasi, sequence, indeks atau view pengguna. Koneksi lokal hanya digunakan untuk membaca enam game melalui transaksi `READ ONLY`.

Bagian konfigurasi Prisma 7 yang menentukan koneksi CLI tetap seperti pada [audit tahap pertama](AUDIT.md).

```ts
datasource: {
  url: process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL || '',
},
```

Pemeriksaan awal memastikan `DIRECT_URL` tersedia dan menunjuk ke Neon. Output Prisma diperiksa untuk memastikan CLI memilih host langsung. [PrismaService](../../../playhub-backend/src/prisma/prisma.service.ts) tetap memakai `DATABASE_URL` dengan adapter `PrismaPg`.

## Hasil migrasi

Perintah berikut dijalankan dari `playhub-backend/` melalui Prisma CLI lokal setelah environment production dipilih. Nama variabel dan perintah ditampilkan tanpa nilai koneksi.

| Tahap | Perintah Prisma | Hasil aktual |
| --- | --- | --- |
| Validasi | `prisma validate --config prisma7.config.ts` | Schema valid, kode keluar 0. |
| Status awal | `prisma migrate status --config prisma7.config.ts` | Kode keluar 1 karena dua migrasi belum diterapkan pada database baru. Tidak ada konflik riwayat. |
| Penerapan | `prisma migrate deploy --config prisma7.config.ts` | Berhasil, kode keluar 0. |
| Status akhir | `prisma migrate status --config prisma7.config.ts` | Database mutakhir, kode keluar 0. |
| Perbandingan | `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code --config prisma7.config.ts` | Kode keluar 0, tidak ada perbedaan schema. |

| Migrasi | Selesai pada 20 Desember 2026 (WIB) | Objek utama |
| --- | --- | --- |
| [20261121171219_init](../../../playhub-backend/prisma/migrations/20261121171219_init/migration.sql) | 20.17.54,168 | Tabel `games`, primary key dan indeks unik `nama` |
| [20261128000000_add_users](../../../playhub-backend/prisma/migrations/20261128000000_add_users/migration.sql) | 20.17.54,334 | Tabel `users`, primary key dan indeks unik `email` |

Kedua entri `_prisma_migrations` memiliki waktu selesai, langkah yang diterapkan dan checksum yang cocok dengan berkas SQL proyek. Tidak ada migrasi gagal, dibatalkan atau tertunda.

## Verifikasi tabel

Pemeriksaan katalog PostgreSQL mengonfirmasi 12 kolom wajib, dua primary key dan dua indeks unik. Nama, tipe, nilai default dan aturan `NOT NULL` cocok dengan schema.

| Tabel | Kolom |
| --- | --- |
| `games` | `id` integer otomatis, `nama` teks unik, `genre`, `platform` dan `developer` teks, `tahunRilis` integer, `sudahDimainkan` boolean dengan default `false` |
| `users` | `id` integer otomatis, `nama` teks, `email` teks unik, `passwordHash` teks, `createdAt` timestamp(3) dengan default `CURRENT_TIMESTAMP` |

## Penyalinan enam game

Sesudah migrasi, kedua tabel aplikasi masih kosong. Enam game dipilih berdasarkan nama dari koleksi utama [Tugas 10](../tugas10/01-database-games.json). Sumber setiap nilai adalah PostgreSQL lokal. Tidak ada akun lokal yang dibaca atau disalin.

Penyalinan berlangsung dalam satu transaksi melalui koneksi langsung Neon. Setelah mengunci tabel `games` untuk mencegah penulisan bersamaan, proses memeriksa ulang bahwa tabel kosong dan ID otomatis pertama adalah 1. Enam baris dimasukkan menurut urutan ID sumber menggunakan parameter SQL tanpa mengisi kolom `id` secara manual. Seluruh kolom dibandingkan sebelum transaksi disimpan pada pukul 20.18.35 WIB.

| ID lokal dan Neon | Nama game |
| --- | --- |
| 1 | Minecraft |
| 2 | Valorant |
| 3 | Elden Ring |
| 4 | Stardew Valley |
| 5 | Hollow Knight |
| 6 | Terraria |

## Pemeriksaan akhir

| Tabel Neon | Sesudah migrasi | Sesudah penyalinan | ID otomatis berikutnya |
| --- | ---: | ---: | ---: |
| `games` | 0 | 6 | 7 |
| `users` | 0 | 0 | 1 |
| `_prisma_migrations` | 2 | 2 | Tidak berlaku |

ID berikutnya dihitung dari `last_value`, `is_called` dan `increment_by` setiap sequence, lalu dibandingkan dengan ID terbesar. Pemeriksaan ini tidak mengonsumsi nomor baru atau mengubah sequence.

Setelah transaksi selesai, koneksi langsung dan pooling sama-sama mengembalikan enam game yang identik dengan sumber. Uji tambahan melalui Prisma Client 7 dan `PrismaPg` menggunakan `DATABASE_URL` berhasil membaca enam game dengan `game.findMany()` dan menghitung nol akun dengan `user.count()`.

Database lokal, file environment, kode aplikasi, schema dan berkas migrasi tetap utuh. Tahap ini tidak mencakup deployment Render atau Vercel.
