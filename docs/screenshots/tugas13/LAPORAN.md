# PlayHub · Web Tugas 13
## Integrasi Groq untuk mengisi form game

**Hasil pada 12 Desember 2026.** AI Game Composer mengubah deskripsi bahasa Indonesia menjadi draf enam kolom di form Tambah Game. Uji dengan Groq asli berhasil mengisi data Cyberpunk 2077. Pengguna kemudian mengubah nama dan status dimainkan sebelum menyimpan game uji. Setelah pengujian, seluruh kolom keenam game awal sama dengan kondisi sebelum pengujian.

## Arsitektur dan batas kepercayaan

Rancangan dibuat sebelum implementasi. React mengirim deskripsi beserta JWT ke NestJS. AuthGuard memeriksa sesi, ValidationPipe memeriksa ParseGameDto, lalu AiService memanggil Groq. Backend memeriksa balasan sebelum mengembalikan draf ke browser. [Rancangan dan diagram Mermaid](RANCANGAN.md)

![Alur dari deskripsi hingga penyimpanan](01-diagram-arsitektur.png)

API key tersimpan pada `playhub-backend/.env` yang diabaikan Git. AiService membaca `AI_API_KEY`, `AI_API_URL`, dan `AI_MODEL` melalui ConfigService. Key hanya digunakan di header autentikasi HTTPS ke endpoint resmi Groq. Deskripsi game dikirim sebagai pesan pengguna. JWT PlayHub hanya dipakai antara browser dan NestJS.

Model `openai/gpt-oss-20b` tercantum aktif di daftar model akun. Groq menerima permintaan Chat Completions dengan mode `json_object`. Model ini tercantum pada tabel kuota paket gratis. [Dokumentasi model](https://console.groq.com/docs/model/openai/gpt-oss-20b) · [Mode JSON](https://console.groq.com/docs/structured-outputs) · [Kuota Groq](https://console.groq.com/docs/rate-limits)

## Dari deskripsi ke draf

`POST /ai/parse-game` menerima objek dengan satu properti `text`. Deskripsi wajib berupa string, panjang maksimal 500 karakter, dengan minimal tiga karakter setelah spasi tepi dihapus. Sistem meminta JSON berisi informasi yang disebutkan pengguna. Backend membatasi keluaran ke 512 token dan waktu tunggu ke 20 detik.

Fungsi `normalize()` membaca JSON dan membentuk objek baru dari enam kolom. Nama dibersihkan dari spasi tepi dan harus memiliki minimal tiga karakter. Genre, platform, dan developer harus berupa string. Teks yang hilang atau salah tipe menjadi kosong. Tahun harus berupa bilangan bulat dari 1950 sampai batas kolom PostgreSQL INTEGER (2147483647). Tahun di luar rentang atau tidak diketahui menjadi `null`. Status harus boolean dan menggunakan `false` sebagai nilai awal. Properti tambahan dibuang. Balasan rusak menghasilkan HTTP 502 dengan pesan aplikasi.

![Data terstruktur dari permintaan Groq asli](03-ai-api-success.png)

## Pemeriksaan oleh pengguna

Tombol **Isi Form dengan AI** hanya meminta draf. Pengguna dapat memperbaiki seluruh kolom dan mengubah centang status. Teks **Periksa kembali informasi hasil AI sebelum menyimpan.** tampil di bawah composer. Tombol **Tambah Game** mengirim draf yang telah diperiksa ke `POST /games`. Form menjalankan validasi lokal dan endpoint penyimpanan menggunakan CreateGameDto.

Keputusan desain yang paling penting adalah mewakili tahun yang belum diketahui dengan `null`. React menampilkannya sebagai kolom angka kosong yang wajib diisi. Pada uji Komet Uji, tahun memang tidak disebutkan dan respons berisi `null`. Pengguna bisa melengkapi data sebelum masuk ke koleksi.

## Hasil pengujian

| Pengujian | Hasil |
| --- | --- |
| Groq asli, JWT valid | HTTP 200. Nama Cyberpunk 2077, genre Action RPG, platform PC, developer CD Projekt Red, tahun 2020, status belum dimainkan. |
| Tanpa JWT dan token tidak valid | Keduanya menghasilkan HTTP 401. Tes e2e dengan spy memastikan permintaan tanpa JWT berhenti sebelum AiService. |
| Validasi teks | String kosong, hanya spasi, dan 501 karakter masing-masing menghasilkan HTTP 400. |
| Kredensial rusak, Groq asli | Instance backend terpisah memakai kredensial uji. Backend mengembalikan HTTP 503 dengan pesan bahwa Groq menolak kredensial atau akses model. Sesi pengguna tetap berlaku dan instance utama berhasil digunakan sesudahnya. |
| Permintaan kolom di luar format, Groq asli | Masukan meminta tambahan kolom warna. Respons PlayHub tetap berisi enam kolom. Tahun yang tidak disebutkan menjadi null. |
| Normalisasi lokal | Masukan bertipe salah, tahun 1800, dan properti id menghasilkan draf dengan platform PC, tiga teks kosong, tahun null, status false, dan tanpa id. JSON rusak ditolak. |
| Form dan database | Seluruh kolom form cocok dengan respons. Nama dan centang status dapat diubah. Jumlah POST /games sebelum klik adalah 0 dan semua baris PostgreSQL masih identik. Sesudah klik ada 1 POST dan data tersimpan sesuai hasil edit. |
| Fitur sebelumnya | Register, login, logout, baca/tambah/edit/hapus, pencarian dengan debounce, serta filter sudah/belum dimainkan lulus pada Chromium. Tampilan seluler 390 px muat tanpa gulir horizontal. |
| Unit dengan mock Groq | Konfigurasi kosong, kredensial ditolak, rate limit, provider gagal, jaringan putus, timeout, dan format rusak menghasilkan error terkontrol. Panggilan ke-11 dalam semenit ditolak sebelum fetch dan kuota pulih setelah jendela waktu berlalu. |
| Suite dan build | 19 tes Vitest frontend, 23 tes unit backend, dan 2 tes e2e backend lulus. Build Vite dan NestJS berhasil. |

Pengujian browser memakai akun dummy dan nama game unik. Sesudah penghapusan, akun uji sudah tidak ada. Snapshot PostgreSQL sebelum dan sesudah cocok untuk Minecraft, Valorant, Elden Ring, Stardew Valley, Hollow Knight, dan Terraria. Skrip pemeriksaan dapat dijalankan kembali setelah kedua aplikasi dibangun dengan `node docs/screenshots/tugas13/uji.mjs` dari root. Skrip menggunakan port 3001, 5173, dan 3013 serta akses ke PostgreSQL lokal dan Groq. [Skrip Playwright](uji.mjs)

## Risiko OWASP untuk aplikasi LLM

| Risiko | Langkah pada PlayHub |
| --- | --- |
| LLM01 · Prompt Injection | Instruksi sistem dan deskripsi pengguna dikirim sebagai pesan terpisah. Model hanya mendapat tugas ekstraksi. AiService tidak menyediakan alat untuk mengeksekusi perintah atau mengakses Prisma. Pengguna meninjau hasil. |
| LLM05 · Improper Output Handling | Backend mengurai JSON, memeriksa tipe, dan memilih enam properti secara eksplisit. React menampilkan teks sebagai nilai input. Validasi penyimpanan tetap berlangsung di backend. |
| LLM10 · Unbounded Consumption | JWT, batas 500 karakter, 512 token keluaran, timeout 20 detik, dan batas bersama 10 permintaan per 60 detik untuk satu proses backend membantu menjaga kuota. |

Kategori risiko mengikuti [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/).

## Indeks screenshot

Screenshot UI diambil langsung dari aplikasi. Screenshot pengujian menampilkan status dan body hasil eksekusi atau masukan serta keluaran fungsi lokal. Header autentikasi tidak disertakan.

| Bukti | Bukti |
| --- | --- |
| [01 · Diagram arsitektur](01-diagram-arsitektur.png) | [08 · Validasi HTTP 400](08-validation-400.png) |
| [02 · AI Game Composer](02-ai-game-composer.png) | [09 · Kredensial rusak](09-invalid-api-key-error.png) |
| [03 · Respons Groq lewat backend](03-ai-api-success.png) | [10 · Permintaan kolom tambahan](10-prompt-injection-test.png) |
| [04 · Draf di form](04-ai-draft-form.png) | [11 · Normalisasi lokal](11-normalization-test.png) |
| [05 · Perubahan sebelum simpan](05-edit-draft.png) | [12 · Tampilan desktop](12-frontend-desktop.png) |
| [06 · Kartu setelah disimpan](06-save-game-success.png) | [13 · Tampilan seluler](13-frontend-mobile.png) |
| [07 · Tanpa JWT](07-unauthorized-401.png) | |

[Repository PlayHub-React](https://github.com/FaiqPrabaswara/PlayHub-React)
