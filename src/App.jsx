import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import axios from "axios";
import AuthPage from "./components/AuthPage";
import PlayHub from "./PlayHub";
import "./App.css";

const baseURL = import.meta.env.VITE_API_URL?.trim() || "http://localhost:3001";
const authApi = axios.create({ baseURL });

export default function App() {
  const [token, setToken] = useState("");
  const [pesan, setPesan] = useState("");

  const keluar = useCallback((pesanBaru) => {
    setToken("");
    setPesan(pesanBaru);
    window.history.replaceState(null, "", "/login");
  }, []);

  function masuk(accessToken) {
    window.history.replaceState(null, "", "/");
    setPesan("");
    setToken(accessToken);
  }

  const gamesApi = useMemo(() => axios.create({
    baseURL,
    headers: { Authorization: `Bearer ${token}` },
  }), [token]);

  useLayoutEffect(() => {
    if (!token) {
      if (window.location.pathname !== "/register") {
        window.history.replaceState(null, "", "/login");
      }
      return;
    }
    let aktif = true;
    const sesiBerakhir = () => {
      if (aktif) keluar("Sesi berakhir. Silakan login kembali.");
    };
    const interceptor = gamesApi.interceptors.response.use(undefined, (error) => {
      if (error.response?.status === 401) sesiBerakhir();
      return Promise.reject(error);
    });
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    const timer = window.setTimeout(sesiBerakhir, exp * 1000 - Date.now());
    return () => {
      aktif = false;
      window.clearTimeout(timer);
      gamesApi.interceptors.response.eject(interceptor);
    };
  }, [token, gamesApi, keluar]);

  if (!token) {
    return <AuthPage api={authApi} onLogin={masuk} pesanAwal={pesan} />;
  }
  return <PlayHub api={gamesApi} onLogout={() => keluar("Anda sudah logout.")} />;
}
