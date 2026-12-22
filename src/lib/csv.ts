import { leadKey } from "./leads";
import { STATUSES, type Lead, type LeadInput, type Status } from "./types";

// Ported from the old site's parseCSV.
export function parseCSV(text: string): Record<string, string>[] {
  text = text.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/)[0];
  const sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = (rows.shift() || []).map((s) => s.trim());
  return rows
    .filter((r) => r.some((x) => x.trim()))
    .map((r) => Object.fromEntries(h.map((k, i) => [k, (r[i] || "").trim()])));
}

// CSV header ↔ lead field
export const CSV_COLUMNS: [string, keyof LeadInput][] = [
  ["Nome", "nome"],
  ["Instagram", "instagram"],
  ["Tipo", "tipo"],
  ["Raças", "racas"],
  ["Local/DDD", "local"],
  ["WhatsApp público", "whatsapp"],
  ["Seguidores aprox.", "seguidores"],
  ["Fonte no Instagram", "fonte"],
  ["Observações", "observacoes"],
];

export function rowToLead(r: Record<string, string>): LeadInput | null {
  const nome = (r["Nome"] || "").trim();
  if (!nome) return null;
  const l = Object.fromEntries(CSV_COLUMNS.map(([h, k]) => [k, (r[h] || "").trim()])) as unknown as LeadInput;
  l.key = leadKey(l);
  return l;
}

export function csvStatus(r: Record<string, string>): Status | null {
  const v = (r["Status do contato"] || "").trim().toLowerCase() as Status;
  return STATUSES.includes(v) ? v : null;
}

const fmtD = (t: string | null) =>
  t ? new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
const q = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function leadsToCSV(leads: Lead[]): string {
  const head = [...CSV_COLUMNS.map(([h]) => h), "Status do contato", "Data do status", "Modelo usado", "Anotação"];
  const lines = [head.join(";")].concat(
    leads.map((l) =>
      [
        ...CSV_COLUMNS.map(([, k]) => q(String(l[k] ?? ""))),
        q(l.status === "novo" ? "" : l.status),
        q(fmtD(l.status_at)),
        q(l.template_used || ""),
        q(l.note || ""),
      ].join(";"),
    ),
  );
  return "\uFEFF" + lines.join("\r\n");
}
