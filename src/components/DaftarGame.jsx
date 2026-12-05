import { useEffect, useMemo, useState } from "react";
import KartuGame from "./KartuGame";
import { cariGame, filterStatus } from "../utils/gameUtils";

function DaftarGame({ daftarGame, onHapus, onEdit }) {
    const [kata, setKata] = useState("");
    const [kataDebounce, setKataDebounce] = useState("");
    const [status, setStatus] = useState("semua");

    useEffect(() => {
        const timer = setTimeout(() => setKataDebounce(kata), 300);
        return () => clearTimeout(timer);
    }, [kata]);

    const hasil = useMemo(() => {
        const cocokNama = cariGame(daftarGame, kataDebounce);
        return filterStatus(cocokNama, status);
    }, [daftarGame, kataDebounce, status]);

    if (daftarGame.length === 0) {
        return <p>Belum ada data game.</p>;
    }

    return (
        <div className="daftar-game">
            <h2>Daftar Game</h2>
            <div className="kontrol-daftar">
                <label>
                    Cari nama game
                    <input type="search" value={kata} onChange={(event) => setKata(event.target.value)} />
                </label>
                <label>
                    Status dimainkan
                    <select value={status} onChange={(event) => setStatus(event.target.value)}>
                        <option value="semua">Semua game</option>
                        <option value="sudah">Sudah dimainkan</option>
                        <option value="belum">Belum dimainkan</option>
                    </select>
                </label>
            </div>
            {hasil.length === 0 && <p role="status">Tidak ada game yang cocok.</p>}

            <div className="daftar-kartu">
                {hasil.map((game) => (
                    <KartuGame
                        key={game.id}
                        game={game}
                        onHapus={onHapus}
                        onEdit={onEdit}
                    />
                ))}
            </div>
        </div>
    );
}

export default DaftarGame;
