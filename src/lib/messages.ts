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

export function fill(body: string, l: Lead, demo: string): string {
  const r = (l.racas || "").trim();
  const raca = !r || /v[aá]rias/i.test(r) ? "seus filhotes" : r;
  const t = spin(body, l.key || "x");
  return t
    .replace(/\{nome\}/g, (l.nome || "").trim())
    .replace(/\{tipo\}/g, tipoTxt(l))
    .replace(/\{raca\}/g, raca)
    .replace(/\{cidade\}/g, (l.local || "").trim())
    .replace(/\{instagram\}/g, (l.instagram || "").trim())
    .replace(/\{demo\}/g, demo);
}

const byPos = (a: Template, b: Template) => a.position - b.position;

export function pickTemplate(l: Lead, templates: Template[], s: Settings): Template | undefined {
  if (!templates.length) return undefined;
  const sorted = [...templates].sort(byPos);
  const used = l.template_used && sorted.find((t) => t.name === l.template_used);
  if (used) return used;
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
