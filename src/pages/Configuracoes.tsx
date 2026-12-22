import { useEffect, useState } from "react";
import { Building2, LogOut, Plus } from "lucide-react";
import { useData } from "../data/DataProvider";
import { useToast } from "../components/Toast";
import { supabase } from "../data/supabase";
import type { Company } from "../lib/types";

function CompanyRow({ c, onSave }: { c: Company; onSave(p: Partial<Company> & { name: string }): Promise<unknown> }) {
  const [name, setName] = useState(c.name);
  const [demo, setDemo] = useState(c.demo_url);
  useEffect(() => { setName(c.name); setDemo(c.demo_url); }, [c.name, c.demo_url]);
  const dirty = name.trim() !== c.name || demo.trim() !== c.demo_url;
  return (
    <div className="company-row">
      <Building2 size={18} className="muted" />
      <input type="text" value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome da empresa" />
      <input type="url" value={demo} onChange={(e) => setDemo(e.target.value)} placeholder="Link da demonstração ({demo})" aria-label="Link da demonstração" />
      <button className="btn-sm btn-brand" disabled={!dirty || !name.trim()}
        onClick={() => onSave({ id: c.id, name: name.trim(), demo_url: demo.trim() })}>Salvar</button>
    </div>
  );
}

export function Configuracoes() {
  const { settings, updateSettings, companies, leads, saveCompany } = useData();
  const toast = useToast();
  const [email, setEmail] = useState("");
  useEffect(() => { supabase?.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, []);

  async function save(p: Partial<Company> & { name: string }) {
    if (await saveCompany(p)) toast("Empresa salva");
  }
  async function add() {
    const name = (prompt("Nome da nova empresa / lista:") || "").trim();
    if (!name) return;
    const pos = Math.max(-1, ...companies.map((c) => c.position)) + 1;
    if (await saveCompany({ name, demo_url: "", position: pos })) toast("Empresa criada. Crie os modelos dela em Mensagens.");
  }

  return (
    <div className="page">
      <div className="page-head"><div><h1>Configurações</h1><p>Empresas, preferências e conta.</p></div></div>

      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Empresas</h2>
          <button className="btn-sm" onClick={add}><Plus size={14} /> Nova empresa</button>
        </div>
        <p className="hint" style={{ marginTop: 0 }}>Cada empresa tem a própria lista de leads, os próprios modelos e o link usado em <code>{"{demo}"}</code>.</p>
        <div className="company-list">
          {companies.map((c) => (
            <div key={c.id}>
              <CompanyRow c={c} onSave={save} />
              <div className="hint company-count">{leads.filter((l) => l.company_id === c.id).length} leads</div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Preferências</h2>
        <div className="form-row">
          <label className="check"><input type="checkbox" checked={settings.use_web} onChange={(e) => updateSettings({ use_web: e.target.checked })} /> Abrir conversas no WhatsApp Web (em vez do app)</label>
          <label className="check"><input type="checkbox" checked={settings.auto_mark} onChange={(e) => updateSettings({ auto_mark: e.target.checked })} /> Marcar lead como “Contatado” ao clicar no WhatsApp</label>
          <label className="check"><input type="checkbox" checked={settings.auto_rotate} onChange={(e) => updateSettings({ auto_rotate: e.target.checked })} /> Rodízio automático de modelos</label>
        </div>
      </div>

      <div className="panel">
        <h2>Conta</h2>
        <p className="muted" style={{ marginTop: 0 }}>Conectado como <b style={{ color: "var(--ink)" }}>{email || "—"}</b>. Os dados ficam salvos no Supabase e só essa conta tem acesso.</p>
        <button onClick={() => supabase?.auth.signOut()}><LogOut size={16} /> Sair</button>
      </div>
    </div>
  );
}
