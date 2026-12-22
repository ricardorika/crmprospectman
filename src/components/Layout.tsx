import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import { Brand, Sidebar } from "./Sidebar";
import { useData } from "../data/DataProvider";

export function Layout({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const { loading, error, reload } = useData();
  return (
    <div className="shell">
      <div className="topbar">
        <button aria-label="Abrir menu" onClick={() => setOpen(true)}><Menu size={22} /></button>
        <Brand />
      </div>
      <Sidebar email={email} open={open} onNavigate={() => setOpen(false)} />
      <div className={`backdrop ${open ? "open" : ""}`} onClick={() => setOpen(false)} />
      <main className="content">
        {loading ? <div className="loading">Carregando…</div>
          : error ? (
            <div className="page"><div className="panel empty">
              <p>Não consegui carregar seus dados: {error}</p>
              <p className="hint">Confira se o <code>schema.sql</code> foi executado no Supabase.</p>
              <button className="btn btn-brand" onClick={() => reload()}>Tentar de novo</button>
            </div></div>
          ) : <Outlet />}
      </main>
    </div>
  );
}
