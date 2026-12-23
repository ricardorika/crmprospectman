// Ported from the old site (../site/index.html): spin, fill, tplFor, waLink.
import { hash, tipoTxt } from "./leads";
import type { Lead, Settings, Template } from "./types";

export { DEFAULT_TEMPLATES } from "./defaultTemplates";
export const DEFAULT_DEMO = "https://demonstracao.criapet.app/";

export function spin(t: string, seed: string): string {
  let i = 0;
  return t.replace(/\[([^[\]]*\|[^[\]]*)\]/g, (_, g: string) => {
    const o = g.split("|");
    return o[hash(seed + "#" + i++) % o.length];
  });
}

/** Whether a template needs the sender's name ({vendedor}). */
export const needsSender = (body: string) => body.includes("{vendedor}");

/** vendedor: who is contacting (chosen per device). Empty → "{vendedor}" stays visible so it's never sent blank. */
export function fill(body: string, l: Lead, demo: string, vendedor = ""): string {
  const v = vendedor.trim();
  const r = (l.racas || "").trim();
  const raca = !r || /v[aá]rias/i.test(r) ? "seus filhotes" : r;
  const t = spin(body, l.key || "x");
  return t
    .replace(/\{nome\}/g, (l.nome || "").trim())
    .replace(/\{tipo\}/g, tipoTxt(l))
    .replace(/\{raca\}/g, raca)
    .replace(/\{ramo\}/g, r || (l.tipo || "").trim())
    .replace(/\{cidade\}/g, (l.local || "").trim())
    .replace(/\{instagram\}/g, (l.instagram || "").trim())
    .replace(/\{demo\}/g, demo)
    .replace(/\{vendedor\}/g, v || "{vendedor}");
}

const byPos = (a: Template, b: Template) => a.position - b.position;

const norm = (s: string | null) => (s || "").trim().toLowerCase();

/**
 * Segmentos: grupos de ramos que atravessam a coluna Tipo da planilha. Um modelo com "Vale para" igual ao nome
 * do segmento vale para os leads cujo ramo (coluna Raças/Ramo) ou tipo bate com a regra, e tem prioridade
 * sobre o modelo do tipo. Ex.: lojas de materiais de construção estão em "Loja/varejo".
 */
export const SEGMENTOS: { nome: string; re: RegExp }[] = [
  { nome: "Material de construção/elétrico", re: /constru|ferrag|(?<!auto)el[eé]tric|hidr[aá]ulic|madeireir|\bpisos?\b|tintas(?!\s*automot)/i },
];

const segmentoDe = (tipo: string | null) => SEGMENTOS.find((g) => norm(g.nome) === norm(tipo));
const segmentFits = (t: Template, l: Lead) => {
  const g = segmentoDe(t.tipo);
  return !!g && g.re.test(`${l.racas || ""} ${l.tipo || ""}`);
};

/** Whether a template is meant for this lead (its tipo, or a segment the lead belongs to). */
export function templateFits(t: Template, l: Lead): boolean {
  return !!t.tipo && (norm(t.tipo) === norm(l.tipo) || segmentFits(t, l));
}

/**
 * Template for a lead: only templates of the lead's company; among them those of a segment the lead belongs to,
 * else those made for the lead's tipo, else the general ones (empty tipo), else any.
 * A pool of general templates rotates exactly like the old site.
 */
export function pickTemplate(l: Lead, templates: Template[], s: Settings): Template | undefined {
  const own = templates.filter((t) => t.company_id === l.company_id);
  if (!own.length) return undefined;
  const used = l.template_used && own.find((t) => t.name === l.template_used);
  if (used) return used;
  const forSeg = own.filter((t) => segmentFits(t, l));
  const forTipo = own.filter((t) => t.tipo && norm(t.tipo) === norm(l.tipo));
  const general = own.filter((t) => !t.tipo);
  const sorted = [...(forSeg.length ? forSeg : forTipo.length ? forTipo : general.length ? general : own)].sort(byPos);
  if (!s.auto_rotate) return sorted.find((t) => t.name === s.current_template) ?? sorted[0];
  const act = sorted.filter((t) => t.active);
  const pool = act.length ? act : sorted;
  return pool[hash(l.key + "|m") % pool.length];
}

export function waUrl(phoneFull: string, text: string, useWeb: boolean): string {
  const txt = encodeURIComponent(text);
  return useWeb
    ? `https://web.whatsapp.com/send?phone=${phoneFull}&text=${txt}`
    : `https://wa.me/${phoneFull}?text=${txt}`;
}
