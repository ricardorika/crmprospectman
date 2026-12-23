import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as api from "./api";
import { pickTemplate } from "../lib/messages";
import type { Company, Lead, Settings, Status, Template } from "../lib/types";

export const ALL = "all";
const LS_KEY = "pm_company";
const LS_SENDER = "pm_sender";

export interface DataCtx {
  leads: Lead[];
  templates: Template[];
  companies: Company[];
  /** Selected company id, or ALL. */
  companyId: string;
  setCompanyId(id: string): void;
  /** Leads of the selected company (all when ALL). */
  scopedLeads: Lead[];
  companyById(id: string | null | undefined): Company | undefined;
  saveCompany(c: Partial<Company> & { name: string }): Promise<Company | null>;
  settings: Settings;
  /** Quem está contatando neste aparelho ({vendedor}); "" se ninguém escolhido. */
  sender: string;
  setSender(name: string): void;
  loading: boolean;
  error: string | null;
  reload(): Promise<void>;
  setStatus(lead: Lead, status: Status): void;
  setNote(lead: Lead, note: string): void;
  markTemplateUsed(lead: Lead, name: string): void;
  updateSettings(p: Partial<Settings>): void;
  saveTemplate(t: Partial<Template> & { name: string }): Promise<Template | null>;
  deleteTemplate(id: string): Promise<void>;
}

const Ctx = createContext<DataCtx | null>(null);
/** Exposed for the dev-only preview (src/dev). */
export const DataContext = Ctx;

export function useData(): DataCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useData fora do DataProvider");
  return c;
}

export function DataProvider({ children, onError }: { children: ReactNode; onError: (msg: string) => void }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [settings, setSettings] = useState<Settings>(api.DEFAULT_SETTINGS);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyIdState] = useState<string>(() => localStorage.getItem(LS_KEY) || ALL);
  const setCompanyId = useCallback((id: string) => { setCompanyIdState(id); localStorage.setItem(LS_KEY, id); }, []);
  const [senderRaw, setSenderRaw] = useState<string>(() => localStorage.getItem(LS_SENDER) || "");
  const setSender = useCallback((n: string) => { setSenderRaw(n); localStorage.setItem(LS_SENDER, n); }, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef({ leads, templates, settings });
  ref.current = { leads, templates, settings };

  const reload = useCallback(async () => {
    try {
      const d = await api.fetchAll();
      setLeads(d.leads); setTemplates(d.templates); setCompanies(d.companies); setSettings(d.settings); setError(null);
      // forget a selection that no longer exists
      setCompanyIdState((cur) => (cur === ALL || d.companies.some((c) => c.id === cur) ? cur : ALL));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  /** Optimistic lead update with revert on failure. */
  const patchLead = useCallback((id: string, patch: Partial<Lead>) => {
    const prev = ref.current.leads.find((l) => l.id === id);
    if (!prev) return;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    api.updateLead(id, patch).catch(() => {
      setLeads((ls) => ls.map((l) => (l.id === id ? prev : l)));
      onError("Erro ao salvar");
    });
  }, [onError]);

  const setStatus = useCallback((lead: Lead, status: Status) => {
    const now = new Date().toISOString();
    const patch: Partial<Lead> = { status, status_at: now };
    if (!lead.contacted_at && status !== "novo") patch.contacted_at = now;
    if (!lead.template_used) {
      const t = pickTemplate(lead, ref.current.templates, ref.current.settings);
      if (t) patch.template_used = t.name;
    }
    patchLead(lead.id, patch);
  }, [patchLead]);

  const setNote = useCallback((lead: Lead, note: string) => patchLead(lead.id, { note }), [patchLead]);
  const markTemplateUsed = useCallback((lead: Lead, name: string) => patchLead(lead.id, { template_used: name }), [patchLead]);

  const updateSettings = useCallback((p: Partial<Settings>) => {
    const prev = ref.current.settings;
    setSettings((s) => ({ ...s, ...p }));
    api.saveSettings(p).catch(() => { setSettings(prev); onError("Erro ao salvar"); });
  }, [onError]);

  const saveTemplate = useCallback(async (t: Partial<Template> & { name: string }) => {
    const prev = ref.current.templates;
    if (t.id) setTemplates((ts) => ts.map((x) => (x.id === t.id ? { ...x, ...t } : x)));
    try {
      const saved = await api.saveTemplate(t);
      setTemplates((ts) => (t.id ? ts.map((x) => (x.id === saved.id ? saved : x)) : [...ts, saved]));
      return saved;
    } catch {
      setTemplates(prev); onError("Erro ao salvar modelo");
      return null;
    }
  }, [onError]);

  const deleteTemplate = useCallback(async (id: string) => {
    const prev = ref.current.templates;
    setTemplates((ts) => ts.filter((x) => x.id !== id));
    try { await api.deleteTemplate(id); } catch { setTemplates(prev); onError("Erro ao excluir modelo"); }
  }, [onError]);

  const saveCompany = useCallback(async (c: Partial<Company> & { name: string }) => {
    try {
      const saved = await api.saveCompany(c);
      setCompanies((cs) => (c.id ? cs.map((x) => (x.id === saved.id ? saved : x)) : [...cs, saved]));
      return saved;
    } catch (e) {
      onError(/duplicate|unique/i.test((e as Error).message) ? "Já existe uma empresa com esse nome" : "Erro ao salvar empresa");
      return null;
    }
  }, [onError]);

  const scopedLeads = useMemo(() => (companyId === ALL ? leads : leads.filter((l) => l.company_id === companyId)), [leads, companyId]);
  const companyById = useCallback((id: string | null | undefined) => companies.find((c) => c.id === id), [companies]);

  // Só vale um nome que está na lista; com um único nome cadastrado, ele já vem escolhido.
  const sender = settings.senders.includes(senderRaw) ? senderRaw : settings.senders.length === 1 ? settings.senders[0] : "";

  const value = useMemo<DataCtx>(() => ({
    sender, setSender,
    companies, companyId, setCompanyId, scopedLeads, companyById, saveCompany,
    leads, templates, settings, loading, error, reload, setStatus, setNote, markTemplateUsed, updateSettings, saveTemplate, deleteTemplate,
  }), [sender, setSender, companies, companyId, setCompanyId, scopedLeads, companyById, saveCompany, leads, templates, settings, loading, error, reload, setStatus, setNote, markTemplateUsed, updateSettings, saveTemplate, deleteTemplate]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
