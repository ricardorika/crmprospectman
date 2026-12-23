import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { ALL, useData } from "../data/DataProvider";
import { useToast } from "../components/Toast";
import * as api from "../data/api";
import { fill, pickTemplate, templateFits, SEGMENTOS } from "../lib/messages";
import { defaultFor } from "../lib/companies";
import { templatePerformance } from "../lib/stats";
import type { Template } from "../lib/types";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Mensagens() {
  const { leads, templates, settings, companies, companyId, setCompanyId, companyById, saveTemplate, deleteTemplate, updateSettings, reload, saveCompany, sender } = useData();
  const toast = useToast();
  // Templates belong to one company: with "Todas" selected, edit the first one.
  const cid = companyId === ALL ? companies[0]?.id ?? "" : companyId;
  const company = companyById(cid);
  const own = useMemo(() => templates.filter((t) => t.company_id === cid).sort((a, b) => a.position - b.position), [templates, cid]);
  const companyLeads = useMemo(() => leads.filter((l) => l.company_id === cid), [leads, cid]);
  const tipos = useMemo(() => {
    const set = new Set(companyLeads.map((l) => l.tipo.trim()).filter(Boolean));
    own.forEach((t) => t.tipo && set.add(t.tipo));
    // Segmentos (ex.: material de construção/elétrico) aparecem quando algum lead da empresa se encaixa
    for (const g of SEGMENTOS) if (companyLeads.some((l) => g.re.test(`${l.racas} ${l.tipo}`))) set.add(g.nome);
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [companyLeads, own]);

  const [selId, setSelId] = useState<string | null>(null);
  const sel = own.find((t) => t.id === selId) ?? own[0];
  const [body, setBody] = useState(sel?.body ?? "");
  const [shift, setShift] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<{ t: Template; body: string } | null>(null);

  const flush = () => {
    window.clearTimeout(timer.current);
    const p = pending.current;
    pending.current = null;
    if (p && p.body !== p.t.body) void saveTemplate({ id: p.t.id, name: p.t.name, body: p.body });
  };
  useEffect(() => { setBody(sel?.body ?? ""); }, [sel?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => flush, []); // eslint-disable-line react-hooks/exhaustive-deps

  const perf = useMemo(() => new Map(templatePerformance(companyLeads, own).map((p) => [p.name, p])), [companyLeads, own]);

  function onBody(v: string) {
    setBody(v);
    if (!sel) return;
    pending.current = { t: sel, body: v };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 600);
  }

  function select(t: Template) { flush(); setSelId(t.id); }
  function switchCompany(id: string) { flush(); setSelId(null); setCompanyId(id); }

  async function create() {
    if (!cid) return;
    const name = (prompt(`Nome do novo modelo (${company?.name}):`) || "").trim();
    if (!name) return;
    if (own.some((t) => t.name === name)) return toast("Já existe um modelo com esse nome nessa empresa", "err");
    flush();
    const pos = Math.max(-1, ...own.map((t) => t.position)) + 1;
    const t = await saveTemplate({ name, body: "[Olá|Oi], {nome}! \n\n", active: true, position: pos, company_id: cid, tipo: null });
    if (t) setSelId(t.id);
  }

  async function remove() {
    if (!sel) return;
    if (own.length < 2) return toast("Precisa ter pelo menos 1 modelo na empresa", "err");
    if (!confirm(`Excluir o modelo “${sel.name}”?`)) return;
    pending.current = null;
    await deleteTemplate(sel.id);
    setSelId(null);
  }

  const defaults = defaultFor(company?.name);
  async function restore() {
    if (!defaults || !company) return;
    if (own.length && !confirm(`Restaurar os modelos padrão da ${company.name}? Seus modelos extras continuam.`)) return;
    flush();
    try {
      const byName = new Set(own.map((t) => t.name));
      let pos = Math.max(-1, ...own.map((t) => t.position));
      await api.upsertTemplatesByName(cid, defaults.templates.filter((d) => byName.has(d.name)).map((d) => ({ name: d.name, body: d.body, tipo: d.tipo, active: true })));
      await api.upsertTemplatesByName(cid, defaults.templates.filter((d) => !byName.has(d.name)).map((d) => ({ name: d.name, body: d.body, tipo: d.tipo, active: true, position: ++pos })));
      // Empresa criada à mão, sem link: usa o site padrão no {demo}
      if (!company.demo_url.trim()) await saveCompany({ id: company.id, name: company.name, demo_url: defaults.demo_url });
      await reload();
      setSelId(null);
      toast("Modelos padrão restaurados");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  const preview = useMemo(() => {
    const pool = sel?.tipo ? companyLeads.filter((l) => templateFits(sel, l)) : companyLeads;
    const src = pool.length ? pool : companyLeads;
    if (!src.length) return [];
    const out = [];
    for (let i = 0; i < 3 && i < src.length; i++) {
      const l = src[(i * 37 + shift * 11) % src.length];
      const t = settings.auto_rotate ? pickTemplate({ ...l, template_used: null }, own, settings) : sel;
      const useBody = t?.id === sel?.id ? body : t?.body ?? "";
      out.push({ l, name: t?.name ?? "", text: fill(useBody, l, company?.demo_url || settings.demo_url, sender) });
    }
    return out;
  }, [companyLeads, shift, own, settings, sel, body, company, sender]);

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Mensagens</h1><p>Modelos de WhatsApp por empresa, com variações automáticas e rodízio.</p></div>
        <div className="actions">
          <select value={cid} onChange={(e) => switchCompany(e.target.value)} aria-label="Empresa">
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {defaults && <button onClick={restore}><RotateCcw size={16} /> {own.length ? "Restaurar padrões" : "Carregar modelos prontos"}</button>}
          <button className="btn-brand" onClick={create}><Plus size={16} /> Novo modelo</button>
        </div>
      </div>

      <div className="tpl-layout">
        <div className="panel">
          <h2>Modelos · {company?.name}</h2>
          <label className="check" style={{ marginBottom: 12 }}>
            <input type="checkbox" checked={settings.auto_rotate} onChange={(e) => updateSettings({ auto_rotate: e.target.checked })} />
            Rodízio automático entre os modelos marcados
          </label>
          <div className="tpl-list">
            {own.map((t) => {
              const p = perf.get(t.name);
              return (
                <div key={t.id} className={`tpl-item ${t.id === sel?.id ? "sel" : ""}`} onClick={() => select(t)}>
                  <input type="checkbox" checked={t.active} disabled={!settings.auto_rotate} title="Participa do rodízio"
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => void saveTemplate({ id: t.id, name: t.name, active: e.target.checked })} />
                  <span className="nm">{t.name}<small className="tpl-tipo">{t.tipo ?? "Todos os tipos"}</small></span>
                  <span className="r">{p && p.enviados ? `${p.enviados} env · ${pct(p.taxa)} resp` : "sem envios"}</span>
                </div>
              );
            })}
          </div>
          <p className="hint" style={{ marginTop: 12 }}>
            Cada lead recebe um modelo feito para o segmento dele (ex.: material de construção/elétrico, reconhecido pelo ramo), senão para o tipo dele, senão um de “Todos os tipos”. Um lead já contatado continua sempre com o mesmo modelo.
          </p>
        </div>

        <div className="panel tpl-editor">
          {sel ? (
            <>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 style={{ margin: 0 }}>{sel.name}</h2>
                <button className="btn-sm btn-danger" onClick={remove}><Trash2 size={14} /> Excluir</button>
              </div>
              <div className="row" style={{ marginTop: 10 }}>
                <label htmlFor="tipo" className="hint">Vale para:</label>
                <select id="tipo" value={sel.tipo ?? ""} onChange={(e) => void saveTemplate({ id: sel.id, name: sel.name, tipo: e.target.value || null })}>
                  <option value="">Todos os tipos</option>
                  {tipos.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <textarea value={body} onChange={(e) => onBody(e.target.value)} onBlur={flush} spellCheck />
              <p className="hint">
                Campos: <code>{"{nome}"}</code> <code>{"{tipo}"}</code> <code>{"{ramo}"}</code> <code>{"{raca}"}</code> <code>{"{cidade}"}</code> <code>{"{instagram}"}</code> <code>{"{demo}"}</code> <code>{"{vendedor}"}</code>
                {" · "}<code>{"{demo}"}</code> = link da empresa ({company?.demo_url || "—"}) · <code>{"{vendedor}"}</code> = quem está contatando ({sender || "ninguém escolhido"}) · Variações: <code>[Oi|Olá|Opa]</code> escolhe uma por lead.
              </p>
              <div className="row" style={{ marginTop: 16, justifyContent: "space-between" }}>
                <h2 style={{ margin: 0 }}>Pré-visualização</h2>
                <button className="btn-sm" onClick={() => setShift((s) => s + 1)}><Shuffle size={14} /> Sortear outros</button>
              </div>
              {preview.length ? preview.map((p) => (
                <div key={p.l.id}>
                  <div className="preview-name">{p.l.nome} <span className="muted">({p.l.tipo})</span> → <b>{p.name}</b></div>
                  <div className="preview">{p.text}</div>
                </div>
              )) : <p className="hint">Importe leads dessa empresa para ver a pré-visualização.</p>}
            </>
          ) : <div className="empty">Nenhum modelo. Clique em “Novo modelo”.</div>}
        </div>
      </div>
    </div>
  );
}
