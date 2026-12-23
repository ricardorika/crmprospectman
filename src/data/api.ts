import { db } from "./supabase";
import { DEFAULT_DEMO } from "../lib/messages";
import { DEFAULT_COMPANIES } from "../lib/companies";
import { dedupeByKey, type LeadPatch } from "../lib/importing";
import type { Company, Lead, LeadEvent, LeadInput, Settings, Template } from "../lib/types";

const LEAD_INPUT_COLS: (keyof LeadInput)[] = [
  "key", "nome", "instagram", "tipo", "racas", "local", "whatsapp", "seguidores", "fonte", "observacoes",
];
const LEAD_COLS =
  "id,key,nome,instagram,tipo,racas,local,whatsapp,seguidores,fonte,observacoes,company_id,status,status_at,contacted_at,template_used,note,created_at,follow_up_at,contacted_by";
const TPL_COLS = "id,name,body,active,position,company_id,tipo";
const COMPANY_COLS = "id,name,demo_url,position";
// "*": se a coluna senders ainda não existir (schema.sql antigo), o app continua abrindo, só sem nomes.
const SETTINGS_COLS = "*";

export const DEFAULT_SETTINGS: Settings = {
  demo_url: DEFAULT_DEMO, use_web: false, auto_mark: true, auto_rotate: true, current_template: null, senders: [],
};

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

async function uid(): Promise<string> {
  const { data } = await db().auth.getUser();
  if (!data.user) throw new Error("Sessão expirada, entre novamente");
  return data.user.id;
}

export interface AllData { leads: Lead[]; templates: Template[]; companies: Company[]; settings: Settings }

export async function fetchAll(): Promise<AllData> {
  const leads: Lead[] = [];
  for (let from = 0; ; from += 1000) {
    const page = check(await db().from("leads").select(LEAD_COLS).order("nome").order("id").range(from, from + 999)) as Lead[];
    leads.push(...page);
    if (page.length < 1000) break;
  }
  const templates = check(await db().from("templates").select(TPL_COLS).order("position")) as Template[];
  const companies = check(await db().from("companies").select(COMPANY_COLS).order("position").order("name")) as Company[];
  const s = check(await db().from("settings").select(SETTINGS_COLS).maybeSingle()) as Settings | null;
  return { leads, templates, companies, settings: s ? { ...s, senders: s.senders ?? [] } : DEFAULT_SETTINGS };
}

/** Upsert on (owner_id,company_id,key) sending only CSV columns, so status/note/history are never overwritten. */
export async function upsertLeads(rows: LeadInput[], companyId: string, existingKeys: Set<string>): Promise<{ inserted: number; updated: number }> {
  const owner_id = await uid();
  const clean = dedupeByKey(rows);
  for (let i = 0; i < clean.length; i += 500) {
    const chunk = clean.slice(i, i + 500).map((r) => ({
      owner_id, company_id: companyId, ...Object.fromEntries(LEAD_INPUT_COLS.map((c) => [c, r[c] ?? ""])),
    }));
    check(await db().from("leads").upsert(chunk, { onConflict: "owner_id,company_id,key" }));
  }
  const updated = clean.filter((r) => existingKeys.has(r.key)).length;
  return { inserted: clean.length - updated, updated };
}

export async function updateLead(id: string, patch: Partial<Lead>): Promise<void> {
  const { id: _ignore, ...rest } = patch as Partial<Lead> & { id?: string };
  void _ignore;
  check(await db().from("leads").update(rest).eq("id", id));
}

/** Histórico: registra um evento do lead (quem fez = "Contatando como"). */
export async function addEvent(e: Omit<LeadEvent, "id" | "created_at">): Promise<void> {
  check(await db().from("lead_events").insert(e));
}

/** Histórico de um lead, mais recente primeiro (carregado só ao abrir o painel). */
export async function fetchEvents(leadId: string): Promise<LeadEvent[]> {
  return check(await db().from("lead_events").select("id,lead_id,kind,detail,vendedor,created_at")
    .eq("lead_id", leadId).order("created_at", { ascending: false }).limit(200)) as LeadEvent[];
}

export async function applyPatches(patches: LeadPatch[]): Promise<void> {
  for (let i = 0; i < patches.length; i += 20) {
    await Promise.all(patches.slice(i, i + 20).map(({ id, ...p }) => updateLead(id, p)));
  }
}

export async function saveTemplate(t: Partial<Template> & { name: string }): Promise<Template> {
  if (t.id) {
    const { id, ...rest } = t;
    return check(await db().from("templates").update(rest).eq("id", id).select(TPL_COLS).single()) as Template;
  }
  return check(await db().from("templates").insert(t).select(TPL_COLS).single()) as Template;
}

/** Insert or update by name within a company (used by "Restaurar padrões" and legacy import). */
export async function upsertTemplatesByName(
  companyId: string,
  ts: { name: string; body: string; active?: boolean; position?: number; tipo?: string | null }[],
): Promise<void> {
  if (!ts.length) return;
  const owner_id = await uid();
  check(await db().from("templates").upsert(ts.map((t) => ({ owner_id, company_id: companyId, ...t })), { onConflict: "owner_id,company_id,name" }));
}

export async function deleteTemplate(id: string): Promise<void> {
  check(await db().from("templates").delete().eq("id", id));
}

export async function saveCompany(c: Partial<Company> & { name: string }): Promise<Company> {
  if (c.id) {
    const { id, ...rest } = c;
    return check(await db().from("companies").update(rest).eq("id", id).select(COMPANY_COLS).single()) as Company;
  }
  return check(await db().from("companies").insert(c).select(COMPANY_COLS).single()) as Company;
}

export async function saveSettings(p: Partial<Settings>): Promise<void> {
  const owner_id = await uid();
  check(await db().from("settings").upsert({ owner_id, ...p }, { onConflict: "owner_id" }));
}

/**
 * Creates the settings row and, once per user, the default companies (Criapet, Dinâmica Sistemas).
 * A company only gets default templates while it has none. Safe to call on every login / concurrently.
 */
export async function ensureDefaults(): Promise<void> {
  const owner_id = await uid();
  check(await db().from("settings").upsert({ owner_id }, { onConflict: "owner_id", ignoreDuplicates: true }));
  const s = check(await db().from("settings").select("companies_seeded").maybeSingle()) as { companies_seeded: boolean } | null;
  if (s?.companies_seeded) return;

  check(await db().from("companies").upsert(
    DEFAULT_COMPANIES.map((c, i) => ({ owner_id, name: c.name, demo_url: c.demo_url, position: i })),
    { onConflict: "owner_id,name", ignoreDuplicates: true },
  ));
  const companies = check(await db().from("companies").select("id,name")) as { id: string; name: string }[];
  const tpls = check(await db().from("templates").select("company_id")) as { company_id: string }[];
  const withTemplates = new Set(tpls.map((t) => t.company_id));
  for (const def of DEFAULT_COMPANIES) {
    const c = companies.find((x) => x.name === def.name);
    if (!c || withTemplates.has(c.id)) continue;
    check(await db().from("templates").upsert(
      def.templates.map((t, i) => ({ owner_id, company_id: c.id, name: t.name, body: t.body, tipo: t.tipo, active: true, position: i })),
      { onConflict: "owner_id,company_id,name", ignoreDuplicates: true },
    ));
  }
  check(await db().from("settings").update({ companies_seeded: true }).eq("owner_id", owner_id));
}
