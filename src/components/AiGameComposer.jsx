import { useState } from "react";

export default function AiGameComposer({ api, onDraft, disabled, loading, setLoading }) {
    const [text, setText] = useState("");
    const [error, setError] = useState("");
    const [ready, setReady] = useState(false);

    async function isiForm(event) {
        event.preventDefault();
        setError("");
        setReady(false);
        if (text.trim().length < 3) {
            setError("Isi deskripsi dengan minimal 3 karakter.");
            return;
        }
        setLoading(true);
        try {
            const { data } = await api.post("/ai/parse-game", { text });
            onDraft(data);
            setReady(true);
        } catch (err) {
            const detail = err.response?.data?.message;
            setError(Array.isArray(detail) ? detail.join(" ") : detail || "Backend tidak dapat dihubungi.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="form-game ai-composer" aria-labelledby="composer-title">
            <h2 id="composer-title">AI Game Composer</h2>
            <form onSubmit={isiForm} aria-busy={loading}>
                <label htmlFor="deskripsi-game">Deskripsi game</label>
                <textarea id="deskripsi-game" rows={3} maxLength={500} required
                    placeholder="Contoh: Hades, genre roguelike, platform PC, developer Supergiant Games, rilis 2020, sudah dimainkan."
                    value={text} disabled={loading || disabled}
                    onChange={event => { setText(event.target.value); setReady(false); setError(""); }} />
                <button type="submit" disabled={loading || disabled}>
                    {loading ? "Memproses deskripsi…" : "Isi Form dengan AI"}
                </button>
            </form>
            {error && <p className="pesan-error" role="alert">{error}</p>}
            <p role="status">{ready && "Draf sudah diisi. "}Periksa kembali informasi hasil AI sebelum menyimpan.</p>
        </section>
    );
}
