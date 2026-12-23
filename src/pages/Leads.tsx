import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { ALL, useData } from "../data/DataProvider";
import { useToast } from "../components/Toast";
import { LeadCard } from "../components/LeadCard";
import { seguidoresNum, uf, type Phone } from "../lib/leads";
import { fill, needsSender, pickTemplate, waUrl } from "../lib/messages";
import { SenderSelect } from "../components/SenderSelect";
import { leadsToCSV } from "../lib/csv";
import { STATUSES, STATUS_LABEL, type Lead, type Status } from "../lib/types";

type Ord = "nome" | "seg" | "uf";

export function Leads() {
  const { scopedLeads: leads, companyId, companyById, templates, settings, setStatus, setNote, markTemplateUsed, updateSettings, sender } = useData();
  const showCompany = companyId === ALL;
  const toast = useToast();
  const [q, setQ] = useState("");
  const [fTipo, setFTipo] = useState("");
  const [fUF, setFUF] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [ord, setOrd] = useState<Ord>("nome");

  const ufs = useMemo(() => [...new Set(leads.map(uf).filter(Boolean))].sort(), [leads]);
  const tipos = useMemo(() => [...new Set(leads.map((l) => l.tipo.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR")), [leads]);

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const r = leads.filter((l) => {
      if (fTipo && l.tipo !== fTipo) return false;
      if (fUF && uf(l) !== fUF) return false;
      if (fStatus && l.status !== fStatus) return false;
      if (qq && ![l.nome, l.instagram, l.tipo, l.racas, l.local, l.whatsapp, l.observacoes, l.note].join(" ").toLowerCase().includes(qq)) return false;
      return true;
    });
    const byNome = (a: Lead, b: Lead) => a.nome.localeCompare(b.nome, "pt-BR");
    r.sort(ord === "seg" ? (a, b) => seguidoresNum(b) - seguidoresNum(a)
      : ord === "uf" ? (a, b) => uf(a).localeCompare(uf(b)) || byNome(a, b) : byNome);
    return r;
  }, [leads, q, fTipo, fUF, fStatus, ord]);

  const hrefFor = useCallback((l: Lead, p: Phone) => {
    const t = pickTemplate(l, templates, settings);
    const demo = companyById(l.company_id)?.demo_url || settings.demo_url;
    return waUrl(p.full, t ? fill(t.body, l, demo, sender) : "", settings.use_web);
  }, [templates, settings, companyById, sender]);

  // Algum modelo desta lista usa {vendedor}? Então precisa escolher quem está contatando.
  const usesSender = useMemo(() => templates.some((t) => (companyId === ALL || t.company_id === companyId) && needsSender(t.body)), [templates, companyId]);

  const onWhatsApp = useCallback((l: Lead) => {
    const tpl = pickTemplate(l, templates, settings);
    if (tpl && needsSender(tpl.body) && !sender) {
      toast("Escolha quem está contatando (no topo da lista ou no menu)", "err");
      return false;
    }
    if (settings.auto_mark && l.status === "novo") {
      setStatus(l, "contatado"); // also records template_used
      toast("Marcado como contatado");
    } else if (!l.template_used) {
      const t = pickTemplate(l, templates, settings);
      if (t) markTemplateUsed(l, t.name);
    }
  }, [settings, templates, setStatus, markTemplateUsed, toast, sender]);

  const onNote = useCallback((l: Lead, n: string) => { setNote(l, n); toast("Anotação salva"); }, [setNote, toast]);

  function exportCSV() {
    const blob = new Blob([leadsToCSV(list)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Leads ProspectMan ${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Leads</h1><p>{showCompany ? "Contatos de todas as empresas" : `Lista da ${companyById(companyId)?.name ?? "empresa"}`} para prospectar pelo WhatsApp.</p></div>
        <div className="actions"><button onClick={exportCSV} disabled={!list.length}><Download size={16} /> Exportar CSV</button></div>
      </div>

      {usesSender && !sender && (
        <div className="panel sender-alert">
          <b>Quem está contatando?</b>
          <span className="hint">O nome escolhido entra nas mensagens no lugar de <code>{"{vendedor}"}</code>. Fica salvo neste aparelho.</span>
          <SenderSelect id="vendedor-leads" />
        </div>
      )}

      <div className="panel">
        <div className="toolbar">
          <input type="search" placeholder="Buscar por nome, @, cidade, anotação…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={fTipo} onChange={(e) => setFTipo(e.target.value)} aria-label="Tipo">
            <option value="">Todos os tipos</option>{tipos.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select value={fUF} onChange={(e) => setFUF(e.target.value)} aria-label="Estado">
            <option value="">Todos os estados</option>{ufs.map((u) => <option key={u}>{u}</option>)}
          </select>
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label="Status">
            <option value="">Todos os status</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s as Status]}</option>)}
          </select>
          <select value={ord} onChange={(e) => setOrd(e.target.value as Ord)} aria-label="Ordenar">
            <option value="nome">Ordenar: nome</option><option value="seg">Ordenar: seguidores</option><option value="uf">Ordenar: estado</option>
          </select>
        </div>
        <div className="toolbar-2">
          <label className="check"><input type="checkbox" checked={settings.use_web} onChange={(e) => updateSettings({ use_web: e.target.checked })} /> Abrir no WhatsApp Web</label>
          <label className="check"><input type="checkbox" checked={settings.auto_mark} onChange={(e) => updateSettings({ auto_mark: e.target.checked })} /> Marcar como contatado ao abrir</label>
          <span className="count">{list.length} de {leads.length} leads</span>
        </div>
      </div>

      {leads.length === 0 ? (
        <div className="panel empty" style={{ marginTop: 16 }}>
          <p>Você ainda não tem leads.</p>
          <Link className="btn btn-brand" to="/importar">Importar CSV</Link>
        </div>
      ) : list.length === 0 ? (
        <div className="empty">Nenhum lead com esses filtros.</div>
      ) : (
        <div className="cards">
          {list.map((l) => (
            <LeadCard key={l.id} lead={l} template={pickTemplate(l, templates, settings)}
              hrefFor={hrefFor} onWhatsApp={onWhatsApp} onStatus={setStatus} onNote={onNote}
              companyName={showCompany ? companyById(l.company_id)?.name : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
