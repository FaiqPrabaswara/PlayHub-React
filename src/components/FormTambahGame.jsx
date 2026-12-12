import { useState } from "react";
import AiGameComposer from "./AiGameComposer";
import { validasiGame } from "../utils/gameUtils";

const kosong = { nama: "", genre: "", platform: "", developer: "", tahunRilis: "", sudahDimainkan: false };
const kolomTeks = { nama: "Nama Game", genre: "Genre", platform: "Platform", developer: "Developer" };

function FormTambahGame({ api, onTambah }) {
    const [game, setGame] = useState(kosong);
    const [memproses, setMemproses] = useState(false);
    const [menyimpan, setMenyimpan] = useState(false);
    const [versiComposer, setVersiComposer] = useState(0);

    function ubah(kolom, nilai) {
        setGame(data => ({ ...data, [kolom]: nilai }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const pesan = validasiGame(game);
        if (pesan) {
            alert(pesan);
            return;
        }

        setMenyimpan(true);
        try {
            const berhasil = await onTambah({ ...game, tahunRilis: Number(game.tahunRilis) });
            if (berhasil) {
                setGame(kosong);
                setVersiComposer(versi => versi + 1);
            }
        } finally {
            setMenyimpan(false);
        }
    }

    return (
        <>
            <AiGameComposer key={versiComposer} api={api} onDraft={setGame} disabled={menyimpan}
                loading={memproses} setLoading={setMemproses} />
            <section className="form-game" aria-labelledby="tambah-title">
                <h2 id="tambah-title">Tambah Game</h2>
                <form onSubmit={handleSubmit}>
                    <fieldset className="kolom-game" disabled={memproses || menyimpan}>
                        {Object.entries(kolomTeks).map(([kolom, label]) => (
                            <label key={kolom}>{label}
                                <input type="text" value={game[kolom]} required
                                    onChange={event => ubah(kolom, event.target.value)} />
                            </label>
                        ))}
                        <label>Tahun Rilis
                            <input type="number" min="1950" max="2147483647" required
                                value={game.tahunRilis ?? ""} onChange={event => ubah("tahunRilis", event.target.value)} />
                        </label>
                        <label>Sudah Dimainkan
                            <input type="checkbox" checked={game.sudahDimainkan}
                                onChange={event => ubah("sudahDimainkan", event.target.checked)} />
                        </label>
                        <button type="submit">Tambah Game</button>
                    </fieldset>
                </form>
            </section>
        </>
    );
}

export default FormTambahGame;
