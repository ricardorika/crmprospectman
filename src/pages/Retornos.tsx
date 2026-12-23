import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ALL, useData } from "../data/DataProvider";
import { LeadCard } from "../components/LeadCard";
import { useLeadActions } from "../components/useLeadActions";
import { dueLeads, followUpCounts } from "../lib/followup";

/** Leads para retornar: atrasados e de hoje (padrão) ou os próximos 7 dias. */
export function Retornos() {
  const { scopedLeads: leads, companyId, companyById } = useData();
  const { templateFor, hrefFor, onWhatsApp, onStatus, onNote, onFollowUp } = useLeadActions();
  const [tab, setTab] = useState<"agora" | "semana">("agora");
  const c = useMemo(() => followUpCounts(leads), [leads]);
  const list = useMemo(() => dueLeads(leads, new Date(), tab === "agora" ? 0 : 7), [leads, tab]);
  const showCompany = companyId === ALL;

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Retornos</h1><p>Leads para falar de novo. Depois de falar, marque o próximo retorno ou conclua (✓).</p></div>
      </div>
      <div className="tabs">
        <button className={tab === "agora" ? "on" : ""} onClick={() => setTab("agora")}>
          Atrasados e hoje <b>{c.atrasados + c.hoje}</b>
        </button>
        <button className={tab === "semana" ? "on" : ""} onClick={() => setTab("semana")}>
          Próximos 7 dias <b>{c.semana}</b>
        </button>
      </div>
      {list.length === 0 ? (
        <div className="panel empty">
          {tab === "agora" ? <p>Nenhum retorno para hoje. 🎉</p> : <p>Nenhum retorno marcado para os próximos 7 dias.</p>}
          <Link className="btn" to="/leads">Ir para os leads</Link>
        </div>
      ) : (
        <div className="cards">
          {list.map((l) => (
            <LeadCard key={l.id} lead={l} template={templateFor(l)}
              hrefFor={hrefFor} onWhatsApp={onWhatsApp} onStatus={onStatus} onNote={onNote} onFollowUp={onFollowUp}
              companyName={showCompany ? companyById(l.company_id)?.name : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
