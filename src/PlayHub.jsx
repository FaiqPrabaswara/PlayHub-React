import { useState, useEffect } from "react";

import Header from "./components/Header";
import RingkasanGame from "./components/RingkasanGame";
import FormTambahGame from "./components/FormTambahGame";
import DaftarGame from "./components/DaftarGame";
import KomunitasGame from "./components/KomunitasGame";

function PlayHub({ api, onLogout }) {
  const [daftarGame, setDaftarGame] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function ambilGame() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/games");

        setDaftarGame(response.data);
      } catch {
        setError("Gagal mengambil data game");
      } finally {
        setLoading(false);
      }
    }

    ambilGame();
  }, [api]);

  async function tambahGame(gameBaru) {
    try {
      const response = await api.post("/games", gameBaru);

      setDaftarGame((dataLama) => [
        ...dataLama,
        response.data
      ]);

      alert("Game berhasil ditambahkan!");
      return true;
    } catch (error) {
      if (error.response?.status !== 401) alert("Gagal menambahkan game!");
      return false;
    }
  }

  async function editGame(id, dataBaru) {
    try {
      const response = await api.patch(`/games/${id}`, dataBaru);

      setDaftarGame((dataLama) =>
        dataLama.map((game) =>
          game.id === id ? response.data : game
        )
      );

      alert("Game berhasil diubah!");
      return true;
    } catch (error) {
      if (error.response?.status !== 401) alert("Gagal mengubah game!");
      return false;
    }
  }

  async function hapusGame(id) {
    const yakin = window.confirm("Yakin ingin menghapus game ini?");

    if (!yakin) {
      return;
    }

    try {
      await api.delete(`/games/${id}`);

      setDaftarGame((dataLama) =>
        dataLama.filter((game) => game.id !== id)
      );

      alert("Game berhasil dihapus!");
    } catch (error) {
      if (error.response?.status !== 401) alert("Gagal menghapus game!");
    }
  }

  return (
    <div>
      <Header onLogout={onLogout} />

      <main className="container">
        <RingkasanGame jumlah={daftarGame.length} />

        <FormTambahGame api={api} onTambah={tambahGame} />

        {loading ? (
          <p>Memuat data game...</p>
        ) : error ? (
          <p>{error}</p>
        ) : (
          <DaftarGame
            daftarGame={daftarGame}
            onHapus={hapusGame}
            onEdit={editGame}
          />
        )}

        <KomunitasGame />
      </main>

      <footer className="footer">
        <p>&copy; 2026 PlayHub</p>
      </footer>
    </div>
  );
}

export default PlayHub;
