import { memo, useEffect, useState } from "react";
import { isPet, phones, tipoCls, uf, type Phone } from "../lib/leads";
import { STATUSES, STATUS_LABEL, type Lead, type Status, type Template } from "../lib/types";

const fmtD = (t: string | null) =>
  t ? new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

export interface LeadCardProps {
  lead: Lead;
  /** Resolves the template for this lead now (used for the label and the link). */
  template: Template | undefined;
  hrefFor(lead: Lead, phone: Phone): string;
  /** Return false to cancel opening WhatsApp (e.g. nobody chosen as sender). */
  onWhatsApp(lead: Lead, phone: Phone): boolean | void;
  onStatus(lead: Lead, s: Status): void;
  onNote(lead: Lead, note: string): void;
  /** Shown as a tag when listing several companies. */
  companyName?: string;
}

/** Profile link: @handle → Instagram; a site/URL → that site; else the source link. */
export function profileLink(l: Pick<Lead, "instagram" | "fonte">): { href: string; label: string } | null {
  const v = (l.instagram || "").trim();
  if (v.startsWith("@")) return { href: `https://www.instagram.com/${encodeURIComponent(v.slice(1))}/`, label: v };
  if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(v)) {
    const href = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    return { href, label: v.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") };
  }
  if (/^https?:\/\//i.test(l.fonte || "")) return { href: l.fonte, label: "Fonte" };
  return null;
}

export const LeadCard = memo(function LeadCard({ lead: l, template, hrefFor, onWhatsApp, onStatus, onNote, companyName }: LeadCardProps) {
  const [note, setNote] = useState(l.note);
  useEffect(() => setNote(l.note), [l.note]);
  const tc = tipoCls(l);
  const u = uf(l);
  const link = profileLink(l);
  const pet = isPet(l);
  const ps = phones(l);

  return (
    <div className="card" data-s={l.status}>
      <div className="row">
        {companyName && <span className="tag company">{companyName}</span>}
        <span className={`tag ${pet ? tc : ""}`}>{l.tipo || "—"}</span>
        {u && <span className="tag">{u}</span>}
      </div>
      <h3>{l.nome}</h3>
      <div className="meta">
        {link && <a className="ig" href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>}
        {/\d/.test(l.seguidores) && <span>👥 {l.seguidores}</span>}
      </div>
      <div className="meta">
        {l.racas && <span>{pet ? (tc === "gatil" ? "🐱" : "🐶") : "🏷️"} {l.racas}</span>}
        {l.local && <span>📍 {l.local}</span>}
      </div>
      {ps.length > 0 ? (
        <div className="phones">
          {ps.map((p, i) => (
            <a key={p.full + i} className="btn btn-wa" href={hrefFor(l, p)} target="_blank" rel="noopener"
              onClick={(e) => { if (onWhatsApp(l, p) === false) { e.preventDefault(); return; } e.currentTarget.href = hrefFor(l, p); }}>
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
