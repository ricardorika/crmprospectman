import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, MessageSquare, Upload, Settings, LogOut, Download, CalendarClock } from "lucide-react";
import { followUpCounts } from "../lib/followup";
import { db } from "../data/supabase";
import { ALL, useData } from "../data/DataProvider";
import { SenderSelect } from "./SenderSelect";

function CompanySelect() {
  const { companies, companyId, setCompanyId, leads } = useData();
  const count = (id: string) => leads.filter((l) => l.company_id === id).length;
  return (
    <div className="company-select">
      <label htmlFor="empresa">Empresa</label>
      <select id="empresa" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
        <option value={ALL}>Todas as empresas ({leads.length})</option>
        {companies.map((c) => <option key={c.id} value={c.id}>{c.name} ({count(c.id)})</option>)}
      </select>
    </div>
  );
}

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Instalar app": aparece quando o navegador (Chrome/Android/Edge) oferece instalar o PWA. */
function InstallButton() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    const done = () => setEvt(null);
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", on); window.removeEventListener("appinstalled", done); };
  }, []);
  if (!evt) return null;
  return (
    <button className="install" onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null); }}>
      <Download size={15} /> Instalar app
    </button>
  );
}

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/retornos", label: "Retornos", icon: CalendarClock },
  { to: "/mensagens", label: "Mensagens", icon: MessageSquare },
  { to: "/importar", label: "Importar", icon: Upload },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
];

export function Brand() {
  return <div className="brand"><img src="/favicon.svg" alt="" /><div>CRM <span>ProspectMan</span><small>Dinâmica Sistemas</small></div></div>;
}

export function Sidebar({ email, open, onNavigate }: { email: string; open: boolean; onNavigate(): void }) {
  const { scopedLeads } = useData();
  const due = useMemo(() => { const c = followUpCounts(scopedLeads); return c.atrasados + c.hoje; }, [scopedLeads]);
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <Brand />
      <CompanySelect />
      <div className="company-select">
        <label htmlFor="vendedor">Contatando como</label>
        <SenderSelect onNavigate={onNavigate} />
      </div>
      <nav className="nav">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}>
            <Icon size={18} /> {label}
            {to === "/retornos" && due > 0 && <span className="badge" aria-label={`${due} para retornar`}>{due}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="side-foot">
        <InstallButton />
        <div className="email" title={email}>{email}</div>
        <button onClick={() => db().auth.signOut()}><LogOut size={15} /> Sair</button>
      </div>
    </aside>
  );
}
