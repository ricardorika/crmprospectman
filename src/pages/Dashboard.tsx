import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Upload, X } from "lucide-react";
import { ALL, useData } from "../data/DataProvider";
import { kpis, byStatus, byUF, byCidade, bySender, contactsPerDay, filterPlace, templatePerformance } from "../lib/stats";
import { followUpCounts } from "../lib/followup";
import { STATUS_COLOR, STATUS_LABEL } from "../lib/types";
import { HBars } from "../components/charts/HBars";
import { DailyColumns } from "../components/charts/DailyColumns";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const statusName = (s: string) => STATUS_LABEL[s as keyof typeof STATUS_LABEL].replace(/^\S+\s/, "");

export function Dashboard() {
  const { scopedLeads, templates, companyId, companies, companyById } = useData();
  const [ufSel, setUfSel] = useState("");
  const [cidSel, setCidSel] = useState("");
  useEffect(() => { setUfSel(""); setCidSel(""); }, [companyId]);
  const ufOptions = useMemo(() => byUF(scopedLeads).filter((u) => u.uf !== "—"), [scopedLeads]);
  const cidOptions = useMemo(() => byCidade(filterPlace(scopedLeads, ufSel, "")).filter((c) => c.cidade !== "—")
    .sort((a, b) => a.cidade.localeCompare(b.cidade, "pt-BR")), [scopedLeads, ufSel]);
  const leads = useMemo(() => filterPlace(scopedLeads, ufSel, cidSel), [scopedLeads, ufSel, cidSel]);
  const place = [cidSel, ufSel].filter(Boolean).join("/");
  const scopeName = (companyId === ALL ? "todas as empresas" : companyById(companyId)?.name ?? "") + (place ? ` · ${place}` : "");
  const [days, setDays] = useState(30);
  const [showTable, setShowTable] = useState(false);

  const k = useMemo(() => kpis(leads), [leads]);
  const st = useMemo(() => byStatus(leads), [leads]);
  const ufs = useMemo(() => byUF(leads), [leads]);
  const cids = useMemo(() => byCidade(leads), [leads]);
  // Uma só UF (ex.: Dinâmica, tudo RS) ou estado escolhido → o gráfico mostra cidades.
  const showCities = !!ufSel || ufs.filter((u) => u.uf !== "—").length <= 1;
  const daily = useMemo(() => contactsPerDay(leads, days), [leads, days]);
  const perf = useMemo(
    () => {
      const own = templates.filter((t) => companyId === ALL || t.company_id === companyId);
      const order = (t: (typeof templates)[number]) => companies.findIndex((c) => c.id === t.company_id) * 1000 + t.position;
      const sorted = [...own].sort((a, b) => order(a) - order(b));
      return templatePerformance(leads, sorted).map((p, i) => ({
        ...p, name: companyId === ALL ? `${companyById(sorted[i].company_id)?.name ?? ""} · ${p.name}` : p.name,
      }));
    },
    [leads, templates, companyId, companies, companyById],
  );
  const inWindow = daily.reduce((s, d) => s + d.n, 0);
  const fu = useMemo(() => followUpCounts(leads), [leads]);
  const sellers = useMemo(() => bySender(leads, days), [leads, days]);

  if (!scopedLeads.length) {
    return (
      <div className="page">
        <div className="page-head"><div><h1>Dashboard</h1><p>Visão geral da prospecção · {scopeName}.</p></div></div>
        <div className="panel empty">
          <p>Nenhum lead ainda. Importe sua planilha para começar.</p>
          <Link className="btn btn-brand" to="/importar"><Upload size={16} /> Importar leads</Link>
        </div>
      </div>
    );
  }

  const tiles: { label: string; value: string; dot?: string }[] = [
    { label: "Total de leads", value: String(k.total) },
    { label: "A contatar", value: String(k.novo), dot: STATUS_COLOR.novo },
    { label: "Contatados", value: String(k.contatados), dot: STATUS_COLOR.contatado },
    { label: "Responderam", value: String(k.responderam), dot: STATUS_COLOR.respondeu },
    { label: "Interessados", value: String(k.interessados), dot: STATUS_COLOR.interessado },
    { label: "Taxa de resposta", value: pct(k.taxaResposta) },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Dashboard</h1><p>Visão geral da prospecção · {scopeName}.</p></div>
        <div className="actions"><Link className="btn btn-brand" to="/leads">Ir para os leads</Link></div>
      </div>

      <div className="place-filter">
        <MapPin size={16} className="muted" />
        <select value={ufSel} onChange={(e) => { setUfSel(e.target.value); setCidSel(""); }} aria-label="Estado">
          <option value="">Todos os estados</option>
          {ufOptions.map((u) => <option key={u.uf} value={u.uf}>{u.uf} ({u.n})</option>)}
        </select>
        <select value={cidSel} onChange={(e) => setCidSel(e.target.value)} aria-label="Cidade">
          <option value="">Todas as cidades</option>
          {cidOptions.map((c) => <option key={c.cidade} value={c.cidade}>{c.cidade} ({c.n})</option>)}
        </select>
        {(ufSel || cidSel) && <button className="btn-sm" onClick={() => { setUfSel(""); setCidSel(""); }}><X size={14} /> Limpar</button>}
      </div>

      <div className="kpis">
        {tiles.map((t) => (
          <div className="kpi" key={t.label}>
            <div className="label">{t.dot && <span className="dot" style={{ background: t.dot }} />}{t.label}</div>
            <div className="value">{t.value}</div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>Contatos por dia <span className="muted" style={{ fontWeight: 400 }}>· {inWindow} no período</span></h2>
          <div className="row">
            <select value={days} onChange={(e) => setDays(+e.target.value)} aria-label="Período">
              <option value={7}>Últimos 7 dias</option><option value={30}>Últimos 30 dias</option><option value={90}>Últimos 90 dias</option>
            </select>
            <button className="btn-sm" onClick={() => setShowTable((v) => !v)}>{showTable ? "Ver gráfico" : "Ver tabela"}</button>
          </div>
        </div>
        {showTable ? (
          <div style={{ maxHeight: 260, overflow: "auto" }}>
            <table className="tbl">
              <thead><tr><th>Dia</th><th className="num">Contatados</th></tr></thead>
              <tbody>{[...daily].reverse().map((d) => (
                <tr key={d.date}><td>{new Date(d.date + "T12:00:00").toLocaleDateString("pt-BR")}</td><td className="num">{d.n}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <DailyColumns data={daily} />}
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="panel">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>Retornos</h2>
            <Link className="btn-sm btn" to="/retornos">Abrir retornos</Link>
          </div>
          <div className="fu-tiles">
            <div className={`fu-tile ${fu.atrasados ? "late" : ""}`}><span>Atrasados</span><b>{fu.atrasados}</b></div>
            <div className="fu-tile"><span>Para hoje</span><b>{fu.hoje}</b></div>
            <div className="fu-tile"><span>Próximos 7 dias</span><b>{fu.semana}</b></div>
          </div>
          <p className="hint" style={{ marginBottom: 0 }}>Ao marcar um lead como contatado, o retorno é marcado para 3 dias depois.</p>
        </div>
        <div className="panel">
          <h2>Por vendedor <span className="muted" style={{ fontWeight: 400 }}>· últimos {days} dias</span></h2>
          {sellers.length === 0 ? <p className="hint">Nenhum contato no período.</p> : (
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Quem contatou</th><th className="num">Contatos</th><th className="num">Respostas</th><th className="num">Taxa</th></tr></thead>
              <tbody>{sellers.map((v) => (
                <tr key={v.vendedor}><td>{v.vendedor}</td><td className="num">{v.contatos}</td><td className="num">{v.respostas}</td><td className="num"><b>{pct(v.taxa)}</b></td></tr>
              ))}</tbody>
            </table></div>
          )}
          <p className="hint" style={{ marginBottom: 0 }}>Conta o primeiro contato de cada lead. “Sem nome” = contatos de antes de escolher quem contata.</p>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="panel">
          <h2>Funil por status</h2>
          <HBars rows={st.map((s) => ({
            key: s.status,
            label: <><span className="dot" style={{ background: STATUS_COLOR[s.status] }} />{statusName(s.status)}</>,
            value: s.n,
            title: `${statusName(s.status)}: ${s.n} (${pct(k.total ? s.n / k.total : 0)} do total)`,
          }))} />
        </div>
        <div className="panel">
          {showCities ? <>
            <h2>Leads por cidade <span className="muted" style={{ fontWeight: 400 }}>· top 10</span></h2>
            <HBars rows={cids.slice(0, 10).map((c) => ({
              key: c.cidade, label: c.cidade === "—" ? "Sem cidade" : c.cidade, value: c.n, title: `${c.cidade}: ${c.n} leads`,
            }))} />
          </> : <>
            <h2>Leads por estado <span className="muted" style={{ fontWeight: 400 }}>· top 10</span></h2>
            <HBars rows={ufs.slice(0, 10).map((u) => ({
              key: u.uf, label: u.uf === "—" ? "Sem estado" : u.uf, value: u.n, title: `${u.uf}: ${u.n} leads`,
            }))} />
          </>}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <h2>Desempenho por modelo de mensagem</h2>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Modelo</th><th className="num">Enviados</th><th className="num">Respostas</th><th className="num">Taxa</th><th className="barcol" style={{ width: "30%" }} /></tr></thead>
          <tbody>
            {perf.map((p) => (
              <tr key={p.name}>
                <td>{p.name}</td>
                <td className="num">{p.enviados}</td>
                <td className="num">{p.respostas}</td>
                <td className="num"><b>{p.enviados ? pct(p.taxa) : "—"}</b></td>
                <td className="barcol"><div className="bar" title={`${pct(p.taxa)} de resposta`}><i style={{ width: pct(p.taxa) }} /></div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        <p className="hint" style={{ marginTop: 10 }}>Resposta = leads em “Respondeu” ou “Interessado”. Leads ainda não contatados não entram na conta.</p>
      </div>
    </div>
  );
}
