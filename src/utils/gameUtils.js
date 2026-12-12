// Mencari potongan nama. Kata kosong menampilkan semua game dalam urutan asal.
export function cariGame(daftarGame, kata) {
    const pencarian = kata.trim().toLowerCase();
    return daftarGame.filter((game) => game.nama.toLowerCase().includes(pencarian));
}

// Pilihan "semua", "sudah", atau "belum" menyaring status boolean dari API.
export function filterStatus(daftarGame, status) {
    if (status === "semua") return daftarGame;
    if (status === "sudah") return daftarGame.filter((game) => game.sudahDimainkan);
    if (status === "belum") return daftarGame.filter((game) => !game.sudahDimainkan);
    return [];
}

// Mengembalikan pesan kesalahan pertama atau string kosong jika form bisa dikirim.
export function validasiGame(game) {
    const teksWajib = [game.nama, game.genre, game.platform, game.developer];
    if (teksWajib.some((teks) => typeof teks !== "string" || teks.trim() === "") ||
        game.tahunRilis == null || String(game.tahunRilis).trim() === "") {
        return "Semua kolom harus diisi!";
    }
    if (Array.from(game.nama).length < 3) return "Nama game minimal 3 karakter!";

    const tahun = Number(game.tahunRilis);
    if (!["string", "number"].includes(typeof game.tahunRilis) ||
        !Number.isInteger(tahun) || tahun < 1950) {
        return "Tahun rilis harus berupa bilangan bulat minimal 1950!";
    }
    if (tahun > 2147483647) return "Tahun rilis melebihi batas penyimpanan.";
    if (typeof game.sudahDimainkan !== "boolean") return "Status dimainkan tidak valid!";
    return "";
}
