# PlayHub — Laporan Tugas 12

**5 Desember 2026.** PlayHub mengelola koleksi game dengan React + Vite, API NestJS, Prisma 7, PostgreSQL, dan autentikasi JWT. Hasil akhir pengujian adalah **18 unit test frontend lulus** dan **median Lighthouse Performance 100/100 pada kedua versi**.

## Kondisi awal

Pemeriksaan dimulai pada branch `master`, commit `8cb60e2`, dengan working tree bersih. PostgreSQL sudah aktif di port 5432. Port 3001 dan 5173 tersedia untuk backend dan Vite preview. Audit awal memakai source Tugas 11 dan selesai sebelum perubahan frontend.

Daftar awal langsung menampilkan seluruh kartu. Form tambah memeriksa kolom kosong dan input tahun memiliki batas bawah 1950. API memvalidasi nama minimal tiga karakter, sedangkan kolom tahun di PostgreSQL berupa integer. Form edit lama hanya mengubah nama melalui dialog. Tugas 12 menambah pencarian dan filter status pada daftar, serta memisahkan validasi form tambah. Tampilan tetap menggunakan Cyan dan Navy.

## Tiga fungsi yang digunakan aplikasi

| Fungsi | Input dan output | Perilaku dan batas |
| --- | --- | --- |
| `cariGame` | Array game dan kata pencarian → array game | Mencocokkan potongan nama setelah mengabaikan kapital dan spasi tepi kata. Kata kosong mengembalikan seluruh daftar. Tidak mengurutkan atau mengubah objek game. |
| `filterStatus` | Array game dengan `sudahDimainkan` boolean dan pilihan status → array game | `semua` mengembalikan seluruh daftar, `sudah` mengambil nilai true, dan `belum` mengambil nilai false. Pilihan asing atau tanpa kecocokan menghasilkan array kosong. Tidak mengubah array asal. |
| `validasiGame` | Objek form tambah → string | Memeriksa nama, genre, platform dan developer berupa teks terisi, nama minimal tiga karakter, tahun bulat ≥ 1950, dan status boolean. Tahun boleh berupa angka atau teks angka dari input. Mengembalikan pesan kesalahan pertama atau string kosong jika valid. Tidak menjalankan alert, mengirim request, atau mengubah objek. |

Komponen daftar memanggil pencarian dan filter secara berurutan. Form tambah memeriksa hasil validasi sebelum mengubah tahun menjadi angka dan memanggil API. Validasi browser, pemeriksaan backend, dan autentikasi tetap berjalan. [Fungsi](../../../src/utils/gameUtils.js) · [Komponen daftar](../../../src/components/DaftarGame.jsx) · [Form tambah](../../../src/components/FormTambahGame.jsx)

## Unit test

Vitest 5.1.2 memakai Vite 8.3.5 yang sudah terpasang. Konfigurasi membatasi unit test frontend pada `src/**/*.test.js` agar pengujian NestJS tetap dijalankan oleh Jest. Setiap kasus memakai komentar Arrange, Act, dan Assert.

| Fungsi | Kasus yang diuji | Hasil |
| --- | --- | ---: |
| Pencarian | Potongan nama cocok, beda kapital dengan spasi tepi, nama tidak ditemukan, kata kosong mempertahankan urutan | 4/4 lulus |
| Filter status | Sudah dimainkan, belum dimainkan, semua, pilihan valid tanpa hasil, pilihan asing | 5/5 lulus |
| Validasi form | Data valid dengan tahun teks, batas 1950 dengan status false, genre spasi, nama pendek, tahun di bawah batas, tahun pecahan, teks nonangka, tahun berupa array, status berupa teks | 9/9 lulus |

Dari root proyek, jalankan `npm ci` untuk memasang dependensi. Gunakan `npm test` untuk sekali jalan atau `npm run test:watch` selama mengedit. Hasil terakhir mencatat satu berkas dan 18 tes lulus. [Berkas test](../../../src/utils/gameUtils.test.js) · [Output terminal aktual](output-vitest.txt)

## Metode audit

1. Build frontend dengan `npm run build`. Jalankan backend di port 3001 serta `npm run preview -- --host localhost --port 5173 --strictPort` di root. Origin ini sesuai konfigurasi CORS Tugas 11.
2. Gunakan Lighthouse 13.7.0 dan executable Chromium Playwright 159.0.8154.6. Setiap percobaan memakai proses browser baru, profil baru, viewport 1440 × 900, DPR 1, preset desktop, dan throttling simulasi yang sama (RTT 40 ms, 10.240 Kbps, CPU 1×).
3. Mulai audit navigasi di `/`, kirim form login asli dengan akun dummy, tunggu respons `GET /games` 200, cocokkan isinya dengan enam baris PostgreSQL, lalu tunggu keenam kartu muncul. Form menutupi email saat pengisian untuk melindungi filmstrip. React menerima JWT melalui alur login biasa. Skrip hanya menyimpan laporan jika halaman akhir `/`, skor tersedia, dan request koleksi tercatat.
4. Jalankan tiga kali per versi tanpa menambah game. Kolom Performance memakai skor Lighthouse. Median dihitung untuk setiap metrik dari angka mentah JSON. Permintaan komunitas ke JSONPlaceholder mendapat 200 pada keenam audit. Pengujian CRUD dilakukan sesudah seluruh audit.

Skor ini mengukur navigasi dari awal sampai halaman koleksi terautentikasi. FCP juga mencakup tampilan sebelum login selesai. Elemen LCP pada keenam laporan adalah judul **PlayHub**, yang ada di kedua tampilan. Waktu enam kartu siap dan latensi saat mengetik tidak dapat dibaca dari angka LCP. [Dokumentasi mode Lighthouse](https://github.com/GoogleChrome/lighthouse/blob/main/docs/user-flows.md)

### Semua pengukuran

| Versi dan percobaan | Performance | FCP (ms) | LCP (ms) | TBT (ms) | CLS | Speed Index (ms) | Laporan asli |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Sebelum 1 | 100 | 331,35 | 331,35 | 0 | 0 | 331,35 | [HTML](lighthouse/before-1.html) · [JSON](lighthouse/before-1.json) |
| Sebelum 2 | 100 | 331,41 | 331,41 | 0 | 0 | 331,41 | [HTML](lighthouse/before-2.html) · [JSON](lighthouse/before-2.json) |
| Sebelum 3 | 100 | 329,43 | 329,43 | 0 | 0 | 329,43 | [HTML](lighthouse/before-3.html) · [JSON](lighthouse/before-3.json) |
| Sesudah 1 | 100 | 330,48 | 330,48 | 0 | 0 | 330,48 | [HTML](lighthouse/after-1.html) · [JSON](lighthouse/after-1.json) |
| Sesudah 2 | 100 | 330,19 | 330,19 | 0 | 0 | 330,19 | [HTML](lighthouse/after-2.html) · [JSON](lighthouse/after-2.json) |
| Sesudah 3 | 100 | 329,49 | 329,49 | 0 | 0 | 329,49 | [HTML](lighthouse/after-3.html) · [JSON](lighthouse/after-3.json) |

Sebelum enam audit tersebut, cara pengisian form dicoba dengan event keyboard. Satu laporan percobaan yang lolos pemeriksaan tersimpan sebagai [HTML](lighthouse/pilot/before-1.html) dan [JSON](lighthouse/pilot/before-1.json). Percobaan lain terhenti saat pemeriksaan mendeteksi email dummy dalam detail interaksi. Median di atas hanya memakai enam audit dengan metode pengiriman form yang sama.

### Rekomendasi Lighthouse sebelum optimisasi

| Temuan pada laporan Sebelum 1 | Rekomendasi |
| --- | --- |
| **Reduce unused JavaScript** | Tunda kode yang belum dibutuhkan pada jalur yang diukur. Lighthouse memperkirakan 44 KiB dalam bundel JavaScript (44.672 byte). |
| **Network dependency tree** | Persingkat rantai request kritis atau tunda resource yang belum diperlukan. Rantai terpanjang pada percobaan ini mencapai 275 ms. |
| **Render-blocking requests** | Lighthouse menandai CSS hasil build yang menahan render awal. Pertimbangkan menunda CSS nonkritis atau menyisipkan bagian kritis. Estimasi penghematan FCP dan LCP pada laporan ini 0 ms. |

### Perubahan dan dampak

- **Debounce 300 ms.** Nilai input mengikuti ketikan. `useEffect` membuat timer untuk kata terbaru dan `clearTimeout` membatalkan timer sebelumnya. Playwright memeriksa hasil saat pengguna mengganti kata di tengah jeda. Pada 299 ms enam kartu masih tampil, dan pada 300 ms hanya Minecraft yang cocok.
- **useMemo untuk daftar.** React menghitung pencarian dan filter dari tiga dependency, yaitu array game, kata setelah debounce, dan status yang dipilih. Ketikan mentah tidak mengulang perhitungan. Pilihan status serta tambah, edit, atau hapus yang mengubah array langsung memakai hasil terbaru. Penggunaan `useMemo` untuk klien Axios sudah ada sejak Tugas 11.
- Kartu game dan komunitas memakai teks. Aset publik berupa SVG dan elemen LCP berupa judul, sehingga tidak ada gambar kartu untuk dikompresi atau diberi lazy loading.

| Median | Sebelum | Sesudah |
| --- | ---: | ---: |
| Performance | 100/100 | 100/100 |
| FCP / LCP / Speed Index (masing-masing) | 331,35 ms | 330,19 ms |
| TBT | 0 ms | 0 ms |
| CLS | 0 | 0 |

Selisih sekitar 1,16 ms berada dalam variasi pengukuran lokal. Koleksi hanya berisi enam game dan skor awal sudah maksimum. Debounce dan memo mengurangi perhitungan saat pengguna mengetik, sedangkan audit navigasi berakhir sebelum pencarian digunakan. Ukuran bundel JavaScript gzip yang dilaporkan Vite bertambah dari 92,00 menjadi 92,42 kB setelah kontrol dan validasi ditambahkan.

## Pengujian akhir

| Pemeriksaan | Hasil aktual |
| --- | --- |
| Frontend | 18/18 Vitest lulus. Build produksi Vite berhasil. |
| Backend | Build NestJS berhasil. Jest mencatat 3/3 unit test serta 1/1 e2e lulus. |
| Akun dan keamanan | Register 201, email duplikat 409, login valid 200, password salah 401. JWT valid selama 900 detik. Request tanpa token, token salah, dan token kedaluwarsa mendapat 401. Logout, sesi setelah refresh, CORS, dan header Helmet diperiksa. |
| CRUD via UI | Satu game sementara ditambah (201), dibaca (200), diedit (200), lalu dihapus (200). GET setelah penghapusan mendapat 404. |
| Daftar dan layout | Pencarian, kombinasi filter tanpa hasil, kedua status, serta reset semua cocok dengan data database. Desktop 1440 × 900 dan mobile 390 × 844 bebas overflow horizontal. Sepuluh anggota komunitas tampil. Nol exception JavaScript yang tidak tertangani pada kedua ukuran layar. |
| Integritas data | Akun audit dan akun uji dibersihkan berdasarkan ID dan email unik. Enam baris game sesudah CRUD identik dengan seluruh nilai sebelum pengujian. SHA-256 sebelum dan sesudah sama, `bcfcf147cb550d087c14273ba83ab5f8dd2b2387ed46e78d00cd85f079fb2c1a`. |

Alur browser memakai salinan lokal pengujian Tugas 11 dengan tambahan pemeriksaan pencarian, debounce dan filter. Hasil lint frontend memuat dua peringatan lama pada `KomunitasGame.jsx` (parameter catch dan pemanggilan setState di effect). [Hasil uji browser](hasil-uji-ui.json)

## Indeks screenshot

| Berkas | Isi |
| --- | --- |
| [01 — Unit test](01-unit-test-passed.png) | Arsip output terminal aktual `npm test`, 18 passed. |
| [02 — Lighthouse awal](02-lighthouse-before.png) | Laporan asli Sebelum 1 dengan skor, metrik, dan pratinjau halaman. |
| [03 — Rekomendasi awal](03-lighthouse-recommendations-before.png) | Bagian Insights dan Diagnostics dari Sebelum 1. |
| [04 — useMemo](04-optimization-usememo.png) | Cuplikan kode aktual dan dependency perhitungan. |
| [05 — Debounce](05-optimization-debounce.png) | Cuplikan kode aktual timer 300 ms dan cleanup. |
| [06 — Lighthouse akhir](06-lighthouse-after.png) | Laporan asli Sesudah 2 dengan skor, metrik, dan pratinjau halaman. |
| [07 — Perbandingan](07-lighthouse-comparison.png) | Tabel median yang dihitung dari enam JSON Lighthouse. |
| [08 — Desktop](08-frontend-desktop.png) | Bagian daftar game setelah login pada 1440 × 900. |
| [09 — Mobile](09-frontend-mobile.png) | Bagian daftar game setelah login pada 390 × 844. |

Pada gambar 02 dan 06, baris di atas laporan menampilkan nama HTML serta waktu audit dari field `fetchTime`. Area di bawahnya menampilkan HTML asli Lighthouse.

### Mengulang audit

Siapkan backend dan preview produksi sesuai langkah di atas serta Chromium Playwright (`npx playwright install chromium`). Pasang Lighthouse terpisah dari dependensi frontend pada PowerShell. Skrip memakai database lokal proyek dan membuat akun dummy unik untuk tiga kali navigasi.

```powershell
npm install --prefix "$env:TEMP/playhub-t12-audit" --no-save --no-package-lock lighthouse@13.7.0
node docs/screenshots/tugas12/audit.mjs after
```

Argumen `before` dipakai ketika preview menyajikan build Tugas 11. Argumen `after` dipakai untuk build Tugas 12. Jalankan ulang dengan mempertimbangkan bahwa nama berkas laporan per tahap akan ditulis kembali. [Skrip audit](audit.mjs)
