import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { useData } from "../data/DataProvider";
import { useToast } from "../components/Toast";
import * as api from "../data/api";
import { DEFAULT_TEMPLATES, fill, pickTemplate } from "../lib/messages";
import { templatePerformance } from "../lib/stats";
import type { Template } from "../lib/types";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Mensagens() {
  const { leads, templates, settings, saveTemplate, deleteTemplate, updateSettings, reload } = useData();
  const toast = useToast();
  const sorted = useMemo(() => [...templates].sort((a, b) => a.position - b.position), [templates]);
  const [selId, setSelId] = useState<string | null>(null);
  const sel = sorted.find((t) => t.id === selId) ?? sorted[0];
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

  const perf = useMemo(() => new Map(templatePerformance(leads, sorted).map((p) => [p.name, p])), [leads, sorted]);

  function onBody(v: string) {
    setBody(v);
    if (!sel) return;
    pending.current = { t: sel, body: v };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 600);
  }

  function select(t: Template) { flush(); setSelId(t.id); }

  async function create() {
    const name = (prompt("Nome do novo modelo:") || "").trim();
    if (!name) return;
    if (templates.some((t) => t.name === name)) return toast("Já existe um modelo com esse nome", "err");
    flush();
    const pos = Math.max(-1, ...templates.map((t) => t.position)) + 1;
    const t = await saveTemplate({ name, body: "[Olá|Oi], {nome}! 🐾\n\n", active: true, position: pos });
    if (t) setSelId(t.id);
  }

  async function remove() {
    if (!sel) return;
    if (templates.length < 2) return toast("Precisa ter pelo menos 1 modelo", "err");
    if (!confirm(`Excluir o modelo “${sel.name}”?`)) return;
    pending.current = null;
    await deleteTemplate(sel.id);
    setSelId(null);
  }

  async function restore() {
    if (!confirm("Restaurar os 3 modelos padrão? Seus modelos extras continuam.")) return;
    flush();
    try {
      const byName = new Map(templates.map((t) => [t.name, t]));
      const existing = DEFAULT_TEMPLATES.filter((d) => byName.has(d.name)).map((d) => ({ name: d.name, body: d.body }));
      let pos = Math.max(-1, ...templates.map((t) => t.position));
      const missing = DEFAULT_TEMPLATES.filter((d) => !byName.has(d.name)).map((d) => ({ name: d.name, body: d.body, active: true, position: ++pos }));
      await api.upsertTemplatesByName(existing);
      await api.upsertTemplatesByName(missing);
      await reload();
      setSelId(null);
      toast("Modelos padrão restaurados");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  const preview = useMemo(() => {
    if (!leads.length) return [];
    const out = [];
    for (let i = 0; i < 3 && i < leads.length; i++) {
      const l = leads[(i * 37 + shift * 11) % leads.length];
      const t = settings.auto_rotate ? pickTemplate({ ...l, template_used: null }, sorted, settings) : sel;
      const useBody = t?.id === sel?.id ? body : t?.body ?? "";
      out.push({ l, name: t?.name ?? "", text: fill(useBody, l, settings.demo_url) });
    }
    return out;
  }, [leads, shift, sorted, settings, sel, body]);

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Mensagens</h1><p>Modelos de WhatsApp com variações automáticas e rodízio entre eles.</p></div>
        <div className="actions">
          <button onClick={restore}><RotateCcw size={16} /> Restaurar padrões</button>
          <button className="btn-brand" onClick={create}><Plus size={16} /> Novo modelo</button>
        </div>
      </div>

      <div className="tpl-layout">
        <div className="panel">
          <h2>Modelos</h2>
          <label className="check" style={{ marginBottom: 12 }}>
            <input type="checkbox" checked={settings.auto_rotate} onChange={(e) => updateSettings({ auto_rotate: e.target.checked })} />
            Rodízio automático entre os modelos marcados
          </label>
          {!settings.auto_rotate && (
            <div className="form-row">
              <label htmlFor="fixo">Modelo usado para todos</label>
              <select id="fixo" value={settings.current_template ?? sorted[0]?.name ?? ""} onChange={(e) => updateSettings({ current_template: e.target.value })}>
                {sorted.map((t) => <option key={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
          <div className="tpl-list">
            {sorted.map((t) => {
              const p = perf.get(t.name);
              return (
                <div key={t.id} className={`tpl-item ${t.id === sel?.id ? "sel" : ""}`} onClick={() => select(t)}>
                  <input type="checkbox" checked={t.active} disabled={!settings.auto_rotate} title="Participa do rodízio"
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      if (!e.target.checked && sorted.filter((x) => x.active).length <= 1) return toast("Deixe pelo menos 1 modelo no rodízio", "err");
                      void saveTemplate({ id: t.id, name: t.name, active: e.target.checked });
                    }} />
                  <span className="nm">{t.name}</span>
                  <span className="r">{p && p.enviados ? `${p.enviados} env · ${pct(p.taxa)} resp` : "sem envios"}</span>
                </div>
              );
            })}
          </div>
          <p className="hint" style={{ marginTop: 12 }}>Um lead já contatado continua recebendo sempre o mesmo modelo.</p>
        </div>

        <div className="panel tpl-editor">
          {sel ? (
            <>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 style={{ margin: 0 }}>{sel.name}</h2>
                <button className="btn-sm btn-danger" onClick={remove}><Trash2 size={14} /> Excluir</button>
              </div>
              <textarea value={body} onChange={(e) => onBody(e.target.value)} onBlur={flush} spellCheck />
              <p className="hint">
                Campos: <code>{"{nome}"}</code> <code>{"{tipo}"}</code> <code>{"{raca}"}</code> <code>{"{cidade}"}</code> <code>{"{instagram}"}</code> <code>{"{demo}"}</code>
                {" · "}Variações: <code>[Oi|Olá|Opa]</code> escolhe uma por lead (sempre a mesma para o mesmo lead).
              </p>
              <div className="row" style={{ marginTop: 16, justifyContent: "space-between" }}>
                <h2 style={{ margin: 0 }}>Pré-visualização</h2>
                <button className="btn-sm" onClick={() => setShift((s) => s + 1)}><Shuffle size={14} /> Sortear outros</button>
              </div>
              {preview.length ? preview.map((p) => (
                <div key={p.l.id}>
                  <div className="preview-name">{p.l.nome} → <b>{p.name}</b></div>
                  <div className="preview">{p.text}</div>
                </div>
              )) : <p className="hint">Importe leads para ver a pré-visualização.</p>}
            </>
          ) : <div className="empty">Nenhum modelo. Clique em “Novo modelo”.</div>}
        </div>
      </div>
    </div>
  );
}
