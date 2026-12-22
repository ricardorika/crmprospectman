import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as api from "./api";
import { pickTemplate } from "../lib/messages";
import type { Lead, Settings, Status, Template } from "../lib/types";

export interface DataCtx {
  leads: Lead[];
  templates: Template[];
  settings: Settings;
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef({ leads, templates, settings });
  ref.current = { leads, templates, settings };

  const reload = useCallback(async () => {
    try {
      const d = await api.fetchAll();
      setLeads(d.leads); setTemplates(d.templates); setSettings(d.settings); setError(null);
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

  const value = useMemo<DataCtx>(() => ({
    leads, templates, settings, loading, error, reload, setStatus, setNote, markTemplateUsed, updateSettings, saveTemplate, deleteTemplate,
  }), [leads, templates, settings, loading, error, reload, setStatus, setNote, markTemplateUsed, updateSettings, saveTemplate, deleteTemplate]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
