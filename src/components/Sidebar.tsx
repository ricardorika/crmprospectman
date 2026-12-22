import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, MessageSquare, Upload, Settings, LogOut } from "lucide-react";
import { db } from "../data/supabase";
import { ALL, useData } from "../data/DataProvider";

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

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/mensagens", label: "Mensagens", icon: MessageSquare },
  { to: "/importar", label: "Importar", icon: Upload },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
];

export function Brand() {
  return <div className="brand"><img src="/favicon.svg" alt="" /><div>CRM <span>ProspectMan</span><small>Dinâmica Sistemas</small></div></div>;
}

export function Sidebar({ email, open, onNavigate }: { email: string; open: boolean; onNavigate(): void }) {
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <Brand />
      <CompanySelect />
      <nav className="nav">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="side-foot">
        <div className="email" title={email}>{email}</div>
        <button onClick={() => db().auth.signOut()}><LogOut size={15} /> Sair</button>
      </div>
    </aside>
  );
}
