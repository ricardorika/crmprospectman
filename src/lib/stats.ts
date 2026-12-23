import { cidade, uf } from "./leads";
import { STATUSES, type Lead, type Status, type Template } from "./types";

const answered = (s: Status) => s === "respondeu" || s === "interessado";

export function kpis(leads: Lead[]) {
  let novo = 0, responderam = 0, interessados = 0;
  for (const l of leads) {
    if (l.status === "novo") novo++;
    if (answered(l.status)) responderam++;
    if (l.status === "interessado") interessados++;
  }
  const contatados = leads.length - novo;
  return { total: leads.length, novo, contatados, responderam, interessados, taxaResposta: contatados ? responderam / contatados : 0 };
}

export function byStatus(leads: Lead[]): { status: Status; n: number }[] {
  return STATUSES.map((status) => ({ status, n: leads.filter((l) => l.status === status).length }));
}

export function byUF(leads: Lead[]): { uf: string; n: number }[] {
  const m = new Map<string, number>();
  for (const l of leads) {
    const u = uf(l) || "—";
    m.set(u, (m.get(u) || 0) + 1);
  }
  return [...m].map(([uf, n]) => ({ uf, n })).sort((a, b) => b.n - a.n);
}

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function contactsPerDay(leads: Lead[], days = 30, today = new Date()): { date: string; n: number }[] {
  const out: { date: string; n: number }[] = [];
  const idx = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    idx.set(ymd(d), out.length);
    out.push({ date: ymd(d), n: 0 });
  }
  for (const l of leads) {
    if (!l.contacted_at) continue;
    const i = idx.get(ymd(new Date(l.contacted_at)));
    if (i !== undefined) out[i].n++;
  }
  return out;
}

export function templatePerformance(leads: Lead[], templates: Template[]) {
  return templates.map((t) => {
    let enviados = 0, respostas = 0;
    for (const l of leads) {
      if (l.template_used === t.name && l.company_id === t.company_id && l.status !== "novo") {
        enviados++;
        if (answered(l.status)) respostas++;
      }
    }
    return { name: t.name, enviados, respostas, taxa: enviados ? respostas / enviados : 0 };
  });
}

export function byCidade(leads: Lead[]): { cidade: string; n: number }[] {
  const m = new Map<string, { cidade: string; n: number }>();
  for (const l of leads) {
    const c = cidade(l) || "—";
    const k = c.toLowerCase();
    const e = m.get(k);
    if (e) e.n++; else m.set(k, { cidade: c, n: 1 });
  }
  return [...m.values()].sort((a, b) => (a.cidade === "—" ? 1 : b.cidade === "—" ? -1 : b.n - a.n || a.cidade.localeCompare(b.cidade, "pt-BR")));
}

/** Optional state/city filter; empty strings mean "all". City compares case-insensitively. */
export function filterPlace(leads: Lead[], ufSel: string, cidadeSel: string): Lead[] {
  const c = cidadeSel.trim().toLowerCase();
  return leads.filter((l) => (!ufSel || uf(l) === ufSel) && (!c || cidade(l).toLowerCase() === c));
}

/** First contacts per sender (contacted_by) in the last `days` days, with responses (respondeu/interessado). */
export function bySender(leads: Lead[], days = 30, today = new Date()): { vendedor: string; contatos: number; respostas: number; taxa: number }[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1)).getTime();
  const m = new Map<string, { vendedor: string; contatos: number; respostas: number; taxa: number }>();
  for (const l of leads) {
    if (!l.contacted_at || new Date(l.contacted_at).getTime() < start) continue;
    const v = (l.contacted_by || "").trim() || "Sem nome";
    const e = m.get(v) ?? { vendedor: v, contatos: 0, respostas: 0, taxa: 0 };
    e.contatos++;
    if (answered(l.status)) e.respostas++;
    m.set(v, e);
  }
  return [...m.values()]
    .map((e) => ({ ...e, taxa: e.contatos ? e.respostas / e.contatos : 0 }))
    .sort((a, b) => (a.vendedor === "Sem nome" ? 1 : b.vendedor === "Sem nome" ? -1 : b.contatos - a.contatos || a.vendedor.localeCompare(b.vendedor, "pt-BR")));
}
