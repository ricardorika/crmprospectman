// DEV ONLY (http://localhost:5179/?preview): renders the app with fake in-memory data, no Supabase.
import { useMemo, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ALL, DataContext, type DataCtx } from "../data/DataProvider";
import { DEFAULT_SETTINGS } from "../data/api";
import { ToastProvider } from "../components/Toast";
import { Layout } from "../components/Layout";
import { DEFAULT_TEMPLATES } from "../lib/messages";
import { DEFAULT_COMPANIES } from "../lib/companies";
import { STATUSES, type Company, type EventKind, type Lead, type LeadEvent, type Settings, type Template } from "../lib/types";
import { followUpPatch, ymdLocal } from "../lib/followup";

const COMPANIES: Company[] = DEFAULT_COMPANIES.map((c, i) => ({ id: "c" + i, name: c.name, demo_url: c.demo_url, position: i }));
const DIN = [
  ["Supermercado Bonatto", "Supermercado/mercado", "Supermercado", "Viadutos", "(54) 99630-9855", ""],
  ["Pisocenter Erechim", "Loja/varejo", "Pisos/materiais de construção", "Erechim", "(54) 98163-0043", "pisocenter.com"],
  ["Loja Rosa Lua", "Loja de roupa/calçados", "Moda feminina", "Campinas do Sul", "(54) 99676-0203", "@loja.rosalua"],
  ["Mecânica Miotto", "Mecânica/autoelétrica", "Mecânica", "Getúlio Vargas", "(54) 98449-8558", "https://www.instagram.com/mecmiotto"],
  ["LD Distribuidora de Bebidas", "Atacado/distribuidora", "Distribuidora de bebidas", "Gaurama", "(54) 99972-1948", ""],
  ["Ótica Hórus", "Ótica", "Ótica", "Erechim", "(54) 99918-6545", "@horusoticas"],
];
import { Dashboard } from "../pages/Dashboard";
import { Leads } from "../pages/Leads";
import { Retornos } from "../pages/Retornos";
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
      company_id: "c0",
      // retornos variados: atrasado, hoje, próximos dias
      follow_up_at: status === "novo" || status === "sem interesse" ? null : ymdLocal(new Date(Date.now() + ((i % 6) - 2) * 864e5)),
      contacted_by: status === "novo" ? null : ["Ricardo", "Ana", null][i % 3],
    });
  }
  DIN.forEach(([nome, tipo, racas, local, whatsapp, instagram], i) => out.push({
    id: "d" + i, key: nome.toLowerCase(), nome, instagram, tipo, racas, local, whatsapp, seguidores: "WhatsApp/celular",
    fonte: "", observacoes: "", status: i < 3 ? "novo" : "contatado", status_at: null,
    template_used: null, note: "", created_at: "", company_id: "c1",
    contacted_at: i < 3 ? null : new Date(Date.now() - 2 * 864e5).toISOString(), contacted_by: i < 3 ? null : "Ana",
    follow_up_at: i < 3 ? null : ymdLocal(new Date(Date.now() - (i - 4) * 864e5)),
  }));
  return out;
}

export default function Preview() {
  const [leads, setLeads] = useState<Lead[]>(fakeLeads);
  const [templates, setTemplates] = useState<Template[]>(DEFAULT_COMPANIES.flatMap((c, ci) =>
    c.templates.map((t, i) => ({ id: `t${ci}-${i}`, name: t.name, body: t.body, tipo: t.tipo, active: true, position: i, company_id: "c" + ci }))));
  const [companies, setCompanies] = useState<Company[]>(COMPANIES);
  const [companyId, setCompanyId] = useState<string>(() => new URLSearchParams(location.search).get("empresa") || ALL);
  const [settings, setSettings] = useState<Settings>({ ...DEFAULT_SETTINGS, senders: ["Ricardo", "Ana"] });
  const [events, setEvents] = useState<LeadEvent[]>([]);
  const [sender, setSender] = useState<string>(() => new URLSearchParams(location.search).get("vendedor") ?? "");
  const log = (lead_id: string, kind: EventKind, detail: string) =>
    setEvents((es) => [...es, { id: String(Math.random()), lead_id, kind, detail, vendedor: sender, created_at: new Date().toISOString() }]);
  const patch = (id: string, p: Partial<Lead>) => setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const value = useMemo<DataCtx>(() => ({
    sender: settings.senders.includes(sender) ? sender : "", setSender,
    leads, templates, settings, loading: false, error: null, companies, companyId, setCompanyId,
    scopedLeads: companyId === ALL ? leads : leads.filter((l) => l.company_id === companyId),
    companyById: (id) => companies.find((c) => c.id === id),
    saveCompany: async (c) => {
      const saved = { id: c.id ?? "c" + Date.now(), demo_url: "", position: companies.length, ...companies.find((x) => x.id === c.id), ...c } as Company;
      setCompanies((cs) => (c.id ? cs.map((x) => (x.id === c.id ? saved : x)) : [...cs, saved]));
      return saved;
    },
    reload: async () => {},
    setStatus: (l, status) => { patch(l.id, { status, status_at: new Date().toISOString(), contacted_at: l.contacted_at ?? new Date().toISOString(), ...followUpPatch(l, status) }); log(l.id, "status", status); },
    setNote: (l, note) => { patch(l.id, { note }); if (note.trim()) log(l.id, "note", note.trim()); },
    markTemplateUsed: (l, name) => patch(l.id, { template_used: name }),
    updateSettings: (p) => setSettings((s) => ({ ...s, ...p })),
    saveTemplate: async (t) => {
      const saved = { id: t.id ?? "t" + Date.now(), body: "", active: true, position: templates.length, ...templates.find((x) => x.id === t.id), ...t } as Template;
      setTemplates((ts) => (t.id ? ts.map((x) => (x.id === t.id ? saved : x)) : [...ts, saved]));
      return saved;
    },
    deleteTemplate: async (id) => setTemplates((ts) => ts.filter((x) => x.id !== id)),
    setFollowUp: (l, day) => { patch(l.id, { follow_up_at: day }); log(l.id, "followup", day ?? ""); },
    logWhatsApp: (l, name) => log(l.id, "whatsapp", name),
    fetchEvents: async (leadId) => events.filter((e) => e.lead_id === leadId).reverse(),
  }), [leads, templates, settings, companies, companyId, sender, events]);
  return (
    <ToastProvider>
      <DataContext.Provider value={value}>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout email="preview@local" />}>
              <Route index element={<Dashboard />} />
              <Route path="leads" element={<Leads />} />
              <Route path="retornos" element={<Retornos />} />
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
