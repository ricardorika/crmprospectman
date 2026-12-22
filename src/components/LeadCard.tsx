import { memo, useEffect, useState } from "react";
import { phones, tipoCls, uf, type Phone } from "../lib/leads";
import { STATUSES, STATUS_LABEL, type Lead, type Status, type Template } from "../lib/types";

const fmtD = (t: string | null) =>
  t ? new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

export interface LeadCardProps {
  lead: Lead;
  /** Resolves the template for this lead now (used for the label and the link). */
  template: Template | undefined;
  hrefFor(lead: Lead, phone: Phone): string;
  onWhatsApp(lead: Lead, phone: Phone): void;
  onStatus(lead: Lead, s: Status): void;
  onNote(lead: Lead, note: string): void;
}

export const LeadCard = memo(function LeadCard({ lead: l, template, hrefFor, onWhatsApp, onStatus, onNote }: LeadCardProps) {
  const [note, setNote] = useState(l.note);
  useEffect(() => setNote(l.note), [l.note]);
  const tc = tipoCls(l);
  const u = uf(l);
  const handle = (l.instagram || "").replace(/^@/, "");
  const igUrl = handle ? `https://www.instagram.com/${encodeURIComponent(handle)}/` : l.fonte;
  const ps = phones(l);

  return (
    <div className="card" data-s={l.status}>
      <div className="row">
        <span className={`tag ${tc}`}>{l.tipo || "—"}</span>
        {u && <span className="tag">{u}</span>}
      </div>
      <h3>{l.nome}</h3>
      <div className="meta">
        {igUrl && <a className="ig" href={igUrl} target="_blank" rel="noopener">{l.instagram || "Instagram"}</a>}
        {l.seguidores && <span>👥 {l.seguidores}</span>}
      </div>
      <div className="meta">
        {l.racas && <span>{tc === "gatil" ? "🐱" : "🐶"} {l.racas}</span>}
        {l.local && <span>📍 {l.local}</span>}
      </div>
      {ps.length > 0 ? (
        <div className="phones">
          {ps.map((p) => (
            <a key={p.full} className="btn btn-wa" href={hrefFor(l, p)} target="_blank" rel="noopener"
              onClick={(e) => { e.currentTarget.href = hrefFor(l, p); onWhatsApp(l, p); }}>
              💬 {p.label}
            </a>
          ))}
        </div>
      ) : <div className="hint">Sem WhatsApp público</div>}
      <div className="row">
        <select value={l.status} onChange={(e) => onStatus(l, e.target.value as Status)} aria-label="Status">
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>
      <div className="when">
        {l.status_at && `desde ${fmtD(l.status_at)}`}
        {template && <> {l.status_at ? "· " : ""}{l.template_used ? "" : "receberá: "}{template.name}</>}
      </div>
      <input className="note" placeholder="Anotação…" value={note} onChange={(e) => setNote(e.target.value)}
        onBlur={() => { if (note !== l.note) onNote(l, note); }}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
    </div>
  );
});
