import { useState } from "react";
import Header from "./Header";

export default function AuthPage({ api, onLogin, pesanAwal }) {
  const [register, setRegister] = useState(window.location.pathname === "/register");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pesan, setPesan] = useState(pesanAwal);
  const [error, setError] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function kirim(event) {
    event.preventDefault();
    setError("");
    setPesan("");
    setSibuk(true);
    try {
      if (register) {
        await api.post("/auth/register", { nama, email, password });
        setPassword("");
        setRegister(false);
        window.history.replaceState(null, "", "/login");
        setPesan("Registrasi berhasil. Silakan login dengan akun Anda.");
      } else {
        const { data } = await api.post("/auth/login", { email, password });
        onLogin(data.accessToken);
      }
    } catch (err) {
      const detail = err.response?.data?.message;
      setError(Array.isArray(detail) ? detail.join(" ") : detail || "Gagal menghubungi server.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <>
      <Header />
      <main className="auth-container">
        <form className="form-game auth-form" onSubmit={kirim}>
          <h2>{register ? "Register" : "Login"}</h2>
          {pesan && <p className="pesan-sukses" role="status">{pesan}</p>}
          {error && <p className="pesan-error" role="alert">{error}</p>}
          {register && <>
            <label htmlFor="nama">Nama</label>
            <input id="nama" autoComplete="name" required value={nama} onChange={e => setNama(e.target.value)} />
          </>}
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete={register ? "new-password" : "current-password"}
            required aria-describedby={register ? "batas-password" : undefined}
            value={password} onChange={e => setPassword(e.target.value)} />
          {register && <small id="batas-password">Minimal 8 karakter dan maksimal 72 byte.</small>}
          <button type="submit" disabled={sibuk}>{register ? "Daftar" : "Login"}</button>
          <p>{register ? "Sudah punya akun? " : "Belum punya akun? "}
            <a href={register ? "/login" : "/register"}>{register ? "Login" : "Daftar akun"}</a>
          </p>
        </form>
      </main>
    </>
  );
}
