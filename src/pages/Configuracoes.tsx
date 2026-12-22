import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { useData } from "../data/DataProvider";
import { useToast } from "../components/Toast";
import { supabase } from "../data/supabase";
import { DEFAULT_DEMO } from "../lib/messages";

export function Configuracoes() {
  const { settings, updateSettings } = useData();
  const toast = useToast();
  const [demo, setDemo] = useState(settings.demo_url);
  const [email, setEmail] = useState("");
  useEffect(() => setDemo(settings.demo_url), [settings.demo_url]);
  useEffect(() => { supabase?.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, []);

  function saveDemo() {
    const v = demo.trim() || DEFAULT_DEMO;
    if (v === settings.demo_url) return;
    updateSettings({ demo_url: v });
    setDemo(v);
    toast("Link salvo");
  }

  return (
    <div className="page">
      <div className="page-head"><div><h1>Configurações</h1><p>Preferências da prospecção e da sua conta.</p></div></div>

      <div className="panel">
        <h2>Mensagens</h2>
        <div className="form-row">
          <label htmlFor="demo">Link da demonstração (<code>{"{demo}"}</code>)</label>
          <input id="demo" type="url" value={demo} onChange={(e) => setDemo(e.target.value)} onBlur={saveDemo}
            onKeyDown={(e) => { if (e.key === "Enter") saveDemo(); }} />
        </div>
        <div className="form-row">
          <label className="check"><input type="checkbox" checked={settings.use_web} onChange={(e) => updateSettings({ use_web: e.target.checked })} /> Abrir conversas no WhatsApp Web (em vez do app)</label>
          <label className="check"><input type="checkbox" checked={settings.auto_mark} onChange={(e) => updateSettings({ auto_mark: e.target.checked })} /> Marcar lead como “Contatado” ao clicar no WhatsApp</label>
          <label className="check"><input type="checkbox" checked={settings.auto_rotate} onChange={(e) => updateSettings({ auto_rotate: e.target.checked })} /> Rodízio automático de modelos</label>
        </div>
      </div>

      <div className="panel">
        <h2>Conta</h2>
        <p className="muted" style={{ marginTop: 0 }}>Conectado como <b style={{ color: "var(--ink)" }}>{email || "—"}</b>. Seus dados ficam salvos no Supabase e só você tem acesso.</p>
        <button onClick={() => supabase?.auth.signOut()}><LogOut size={16} /> Sair</button>
      </div>
    </div>
  );
}
