import { describe, expect, it } from "vitest";
import { cariGame, filterStatus, validasiGame } from "./gameUtils";

const minecraft = {
    nama: "Minecraft", genre: "Sandbox", platform: "PC", developer: "Mojang",
    tahunRilis: "2011", sudahDimainkan: true,
};
const portal = { ...minecraft, nama: "Portal", sudahDimainkan: false };
const daftar = [minecraft, portal];

describe("cariGame", () => {
    it("menemukan potongan nama game", () => {
        // Arrange
        const kata = "craft";
        // Act
        const hasil = cariGame(daftar, kata);
        // Assert
        expect(hasil).toEqual([minecraft]);
    });

    it("mengabaikan kapital dan spasi di tepi kata", () => {
        // Arrange
        const kata = "  PoRT  ";
        // Act
        const hasil = cariGame(daftar, kata);
        // Assert
        expect(hasil).toEqual([portal]);
    });

    it("menghasilkan daftar kosong jika nama tidak cocok", () => {
        // Arrange
        const kata = "zelda";
        // Act
        const hasil = cariGame(daftar, kata);
        // Assert
        expect(hasil).toEqual([]);
    });

    it("menjaga semua game dan urutannya untuk kata kosong", () => {
        // Arrange
        const kata = "   ";
        // Act
        const hasil = cariGame(daftar, kata);
        // Assert
        expect(hasil).toEqual([minecraft, portal]);
    });
});

describe("filterStatus", () => {
    it("mengambil game yang sudah dimainkan", () => {
        // Arrange
        const status = "sudah";
        // Act
        const hasil = filterStatus(daftar, status);
        // Assert
        expect(hasil).toEqual([minecraft]);
    });

    it("mengambil game yang belum dimainkan", () => {
        // Arrange
        const status = "belum";
        // Act
        const hasil = filterStatus(daftar, status);
        // Assert
        expect(hasil).toEqual([portal]);
    });

    it("menampilkan semua game untuk pilihan semua", () => {
        // Arrange
        const status = "semua";
        // Act
        const hasil = filterStatus(daftar, status);
        // Assert
        expect(hasil).toEqual([minecraft, portal]);
    });

    it("menghasilkan daftar kosong jika tidak ada yang cocok", () => {
        // Arrange
        const koleksi = [minecraft];
        // Act
        const hasil = filterStatus(koleksi, "belum");
        // Assert
        expect(hasil).toEqual([]);
    });

    it("menolak pilihan status yang tidak dikenal", () => {
        // Arrange
        const status = "lainnya";
        // Act
        const hasil = filterStatus(daftar, status);
        // Assert
        expect(hasil).toEqual([]);
    });
});

describe("validasiGame", () => {
    it("menerima data dari form dengan tahun berupa teks angka", () => {
        // Arrange
        const game = { ...minecraft };
        // Act
        const pesan = validasiGame(game);
        // Assert
        expect(pesan).toBe("");
    });

    it("menerima tahun batas bawah 1950 dan status false", () => {
        // Arrange
        const game = { ...portal, tahunRilis: 1950 };
        // Act
        const pesan = validasiGame(game);
        // Assert
        expect(pesan).toBe("");
    });

    it("menolak kolom wajib berisi spasi", () => {
        // Arrange
        const game = { ...minecraft, genre: "   " };
        // Act
        const pesan = validasiGame(game);
        // Assert
        expect(pesan).toBe("Semua kolom harus diisi!");
    });

    it("menolak nama kurang dari tiga karakter", () => {
        // Arrange
        const game = { ...minecraft, nama: "AB" };
        // Act
        const pesan = validasiGame(game);
        // Assert
        expect(pesan).toBe("Nama game minimal 3 karakter!");
    });

    it.each([1949, "2010.5", "abc", [2011]])("menolak nilai tahun %j", (tahunRilis) => {
        // Arrange
        const game = { ...minecraft, tahunRilis };
        // Act
        const pesan = validasiGame(game);
        // Assert
        expect(pesan).toBe("Tahun rilis harus berupa bilangan bulat minimal 1950!");
    });

    it("menolak tahun di luar kapasitas kolom PostgreSQL", () => {
        expect(validasiGame({ ...minecraft, tahunRilis: 2147483648 })).toBe("Tahun rilis melebihi batas penyimpanan.");
    });

    it("menolak status berupa teks", () => {
        // Arrange
        const game = { ...minecraft, sudahDimainkan: "false" };
        // Act
        const pesan = validasiGame(game);
        // Assert
        expect(pesan).toBe("Status dimainkan tidak valid!");
    });
});
