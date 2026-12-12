# Rancangan AI Game Composer

Pengguna menulis deskripsi singkat di atas form Tambah Game. Misalnya, “Hades, genre roguelike, platform PC, developer Supergiant Games, rilis 2020, sudah dimainkan.” React meminta draf enam kolom agar pengguna bisa memeriksa hasilnya sebelum menyimpan.

```mermaid
sequenceDiagram
    participant R as React (browser)
    participant N as NestJS (backend)
    participant G as Groq API
    participant P as PostgreSQL
    R->>N: POST /ai/parse-game (JWT dan deskripsi)
    N->>N: AuthGuard, ParseGameDto, batas permintaan
    N->>G: Chat Completions (instruksi dan deskripsi)
    G-->>N: Balasan JSON
    N->>N: normalize() menyaring enam kolom
    N-->>R: Draf game
    R->>R: Pengguna memeriksa dan mengedit form
    R->>N: Klik Tambah Game, POST /games
    N->>P: Simpan setelah AuthGuard dan CreateGameDto
```

## Batas kepercayaan

Browser mengirim JWT ke backend. AuthGuard memverifikasi sesi sebelum backend memvalidasi teks sepanjang 3–500 karakter. AiService membaca AI_API_KEY, AI_API_URL, dan AI_MODEL melalui ConfigService. API key hanya disimpan di .env backend dan digunakan untuk autentikasi ke endpoint resmi Groq. Deskripsi yang dimasukkan pengguna menjadi pesan tersendiri. Model hanya diminta mengekstrak informasi yang disebutkan.

## Draf dan persetujuan pengguna

Backend memperlakukan jawaban Groq sebagai data eksternal. Fungsi normalize() memeriksa tipe dan batas nilai untuk nama, genre, platform, developer, tahunRilis, dan sudahDimainkan. Informasi teks yang belum diketahui menjadi kosong, tahun yang belum diketahui menjadi null, dan status awal dimainkan adalah false. Pengguna melengkapi kolom kosong di form. AiService tidak memiliki akses ke Prisma. Hanya tombol Tambah Game yang mengirim form ke alur penyimpanan PostgreSQL yang sudah ada.
