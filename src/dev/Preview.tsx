// DEV ONLY (http://localhost:5179/?preview): renders the app with fake in-memory data, no Supabase.
import { useMemo, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { DataContext, type DataCtx } from "../data/DataProvider";
import { DEFAULT_SETTINGS } from "../data/api";
import { ToastProvider } from "../components/Toast";
import { Layout } from "../components/Layout";
import { DEFAULT_TEMPLATES } from "../lib/messages";
import { STATUSES, type Lead, type Settings, type Template } from "../lib/types";
import { Dashboard } from "../pages/Dashboard";
import { Leads } from "../pages/Leads";
import { Mensagens } from "../pages/Mensagens";
import { Importar } from "../pages/Importar";
import { Configuracoes } from "../pages/Configuracoes";

const NAMES = ["Canil Rei dos Presas", "Gatil Lua Azul", "Sul Canil Labrador", "Perla de Oro Kennel", "Gatil Maine Coon BH", "Canil Vale Verde", "Criatório Pet Sol", "Canil Golden Hills", "Gatil Persa Real", "Canil Shih Tzu Mimos"];
const LOCS = ["São Paulo/SP", "Porto Alegre/RS", "Curitiba/PR", "Belo Horizonte/MG", "DDD 21", "Florianópolis/SC", "Goiânia/GO", ""];
const DDD = ["11", "51", "41", "31", "21", "48", "62", "71"];

function fakeLeads(): Lead[] {
  const out: Lead[] = [];
  for (let i = 0; i < 48; i++) {
    const nome = NAMES[i % NAMES.length] + (i >= NAMES.length ? " " + (i + 1) : "");
    const tipo = /Gatil/.test(nome) ? "Gatil" : i % 7 === 0 ? "Canil e Gatil" : "Canil";
    const status = i < 20 ? "novo" : STATUSES[1 + (i % 4)];
    const day = new Date(); day.setDate(day.getDate() - (i % 18));
    const ig = "@" + nome.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    out.push({
      id: String(i), key: ig, nome, instagram: ig, tipo, racas: tipo === "Gatil" ? "Maine Coon" : i % 3 ? "Golden Retriever" : "Várias raças",
      local: LOCS[i % LOCS.length], whatsapp: `(${DDD[i % DDD.length]}) 9${String(80000000 + i * 1371).slice(0, 4)}-${String(1000 + i * 7).slice(0, 4)}` + (i % 9 === 0 ? " / (11) 98888-7777" : ""),
      seguidores: `${(i * 1.7 + 0.4).toFixed(1).replace(".", ",")} mil`, fonte: "", observacoes: "",
      status, status_at: status === "novo" ? null : day.toISOString(), contacted_at: status === "novo" ? null : day.toISOString(),
      template_used: status === "novo" ? null : DEFAULT_TEMPLATES[i % 3].name, note: i === 21 ? "Pediu vídeo" : "", created_at: "",
    });
  }
  return out;
}

export default function Preview() {
  const [leads, setLeads] = useState<Lead[]>(fakeLeads);
  const [templates, setTemplates] = useState<Template[]>(DEFAULT_TEMPLATES.map((t, i) => ({ id: "t" + i, name: t.name, body: t.body, active: true, position: i })));
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const patch = (id: string, p: Partial<Lead>) => setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const value = useMemo<DataCtx>(() => ({
    leads, templates, settings, loading: false, error: null,
    reload: async () => {},
    setStatus: (l, status) => patch(l.id, { status, status_at: new Date().toISOString(), contacted_at: l.contacted_at ?? new Date().toISOString() }),
    setNote: (l, note) => patch(l.id, { note }),
    markTemplateUsed: (l, name) => patch(l.id, { template_used: name }),
    updateSettings: (p) => setSettings((s) => ({ ...s, ...p })),
    saveTemplate: async (t) => {
      const saved = { id: t.id ?? "t" + Date.now(), body: "", active: true, position: templates.length, ...templates.find((x) => x.id === t.id), ...t } as Template;
      setTemplates((ts) => (t.id ? ts.map((x) => (x.id === t.id ? saved : x)) : [...ts, saved]));
      return saved;
    },
    deleteTemplate: async (id) => setTemplates((ts) => ts.filter((x) => x.id !== id)),
  }), [leads, templates, settings]);
  return (
    <ToastProvider>
      <DataContext.Provider value={value}>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout email="preview@local" />}>
              <Route index element={<Dashboard />} />
              <Route path="leads" element={<Leads />} />
              <Route path="mensagens" element={<Mensagens />} />
              <Route path="importar" element={<Importar />} />
              <Route path="configuracoes" element={<Configuracoes />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </DataContext.Provider>
    </ToastProvider>
  );
}
