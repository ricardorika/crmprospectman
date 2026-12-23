import { memo, useEffect, useState } from "react";
import { CalendarClock, Check, History } from "lucide-react";
import { isPet, phones, tipoCls, uf, type Phone } from "../lib/leads";
import { addDays, followUpBucket, ymdLocal } from "../lib/followup";
import { describeEvent } from "../lib/events";
import { useData } from "../data/DataProvider";
import { STATUSES, STATUS_LABEL, type Lead, type LeadEvent, type Status, type Template } from "../lib/types";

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
  /** Dia de retorno (YYYY-MM-DD) ou null para concluir. */
  onFollowUp(lead: Lead, day: string | null): void;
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

const dia = (ymd: string) => ymd.split("-").reverse().slice(0, 2).join("/");

function FollowUp({ l, onFollowUp }: { l: Lead; onFollowUp: LeadCardProps["onFollowUp"] }) {
  const b = followUpBucket(l);
  const today = ymdLocal(new Date());
  const set = (n: number) => onFollowUp(l, addDays(today, n));
  return (
    <div className={`followup ${b ?? ""}`}>
      <span className="fu-label"><CalendarClock size={14} />
        {!l.follow_up_at ? "Retornar em" : b === "atrasado" ? `Atrasado · era ${dia(l.follow_up_at)}` : b === "hoje" ? "Retornar hoje" : `Retornar ${dia(l.follow_up_at)}`}
      </span>
      <span className="fu-actions">
        {[1, 3, 7].map((n) => <button key={n} className="btn-sm" onClick={() => set(n)} title={`Retornar em ${n} dia(s)`}>{n}d</button>)}
        <input type="date" className="fu-date" aria-label="Escolher data de retorno" value={l.follow_up_at ?? ""} min={today}
          onChange={(e) => e.target.value && onFollowUp(l, e.target.value)} />
        {l.follow_up_at && <button className="btn-sm" onClick={() => onFollowUp(l, null)} title="Concluir retorno"><Check size={14} /></button>}
      </span>
    </div>
  );
}

function HistoryPanel({ l }: { l: Lead }) {
  const { fetchEvents } = useData();
  const [items, setItems] = useState<LeadEvent[] | null>(null);
  const [err, setErr] = useState(false);
  // recarrega quando o lead muda (o registro é salvo logo depois da mudança)
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      fetchEvents(l.id).then((es) => { if (alive) { setItems(es); setErr(false); } }).catch(() => alive && setErr(true));
    }, 400);
    return () => { alive = false; clearTimeout(t); };
  }, [fetchEvents, l.id, l.status, l.note, l.follow_up_at, l.template_used]);
  if (err) return <div className="history hint">Não consegui carregar o histórico.</div>;
  if (!items) return <div className="history hint">Carregando…</div>;
  return (
    <ol className="history">
      {items.map((e) => (
        <li key={e.id}><span className="h-when">{fmtD(e.created_at)}{e.vendedor && ` · ${e.vendedor}`}</span>{describeEvent(e)}</li>
      ))}
      {l.contacted_at && <li className="muted"><span className="h-when">{fmtD(l.contacted_at)}{l.contacted_by && ` · ${l.contacted_by}`}</span>Primeiro contato</li>}
      {!items.length && !l.contacted_at && <li className="muted">Nada registrado ainda.</li>}
    </ol>
  );
}

export const LeadCard = memo(function LeadCard({ lead: l, template, hrefFor, onWhatsApp, onStatus, onNote, onFollowUp, companyName }: LeadCardProps) {
  const [showHist, setShowHist] = useState(false);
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
      {l.status !== "novo" && <FollowUp l={l} onFollowUp={onFollowUp} />}
      <button className="btn-sm hist-toggle" onClick={() => setShowHist((v) => !v)} aria-expanded={showHist}>
        <History size={14} /> {showHist ? "Fechar histórico" : "Histórico"}
      </button>
      {showHist && <HistoryPanel l={l} />}
    </div>
  );
});
