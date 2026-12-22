import { db } from "./supabase";
import { DEFAULT_TEMPLATES, DEFAULT_DEMO } from "../lib/messages";
import { dedupeByKey, type LeadPatch } from "../lib/importing";
import type { Lead, LeadInput, Settings, Template } from "../lib/types";

const LEAD_INPUT_COLS: (keyof LeadInput)[] = [
  "key", "nome", "instagram", "tipo", "racas", "local", "whatsapp", "seguidores", "fonte", "observacoes",
];
const LEAD_COLS =
  "id,key,nome,instagram,tipo,racas,local,whatsapp,seguidores,fonte,observacoes,status,status_at,contacted_at,template_used,note,created_at";
const TPL_COLS = "id,name,body,active,position";
const SETTINGS_COLS = "demo_url,use_web,auto_mark,auto_rotate,current_template";

export const DEFAULT_SETTINGS: Settings = {
  demo_url: DEFAULT_DEMO, use_web: false, auto_mark: true, auto_rotate: true, current_template: null,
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

export async function fetchAll(): Promise<{ leads: Lead[]; templates: Template[]; settings: Settings }> {
  const leads: Lead[] = [];
  for (let from = 0; ; from += 1000) {
    const page = check(await db().from("leads").select(LEAD_COLS).order("nome").range(from, from + 999)) as Lead[];
    leads.push(...page);
    if (page.length < 1000) break;
  }
  const templates = check(await db().from("templates").select(TPL_COLS).order("position")) as Template[];
  const s = check(await db().from("settings").select(SETTINGS_COLS).maybeSingle()) as Settings | null;
  return { leads, templates, settings: s ?? DEFAULT_SETTINGS };
}

/** Upsert on (owner_id,key) sending only CSV columns, so status/note/history are never overwritten. */
export async function upsertLeads(rows: LeadInput[], existingKeys: Set<string>): Promise<{ inserted: number; updated: number }> {
  const owner_id = await uid();
  const clean = dedupeByKey(rows);
  for (let i = 0; i < clean.length; i += 500) {
    const chunk = clean.slice(i, i + 500).map((r) => ({
      owner_id, ...Object.fromEntries(LEAD_INPUT_COLS.map((c) => [c, r[c] ?? ""])),
    }));
    check(await db().from("leads").upsert(chunk, { onConflict: "owner_id,key" }));
  }
  const updated = clean.filter((r) => existingKeys.has(r.key)).length;
  return { inserted: clean.length - updated, updated };
}

export async function updateLead(id: string, patch: Partial<Lead>): Promise<void> {
  const { id: _ignore, ...rest } = patch as Partial<Lead> & { id?: string };
  void _ignore;
  check(await db().from("leads").update(rest).eq("id", id));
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

/** Insert or update by name (used by "Restaurar padrões" and legacy import). */
export async function upsertTemplatesByName(ts: { name: string; body: string; active?: boolean; position?: number }[]): Promise<void> {
  if (!ts.length) return;
  const owner_id = await uid();
  check(await db().from("templates").upsert(ts.map((t) => ({ owner_id, ...t })), { onConflict: "owner_id,name" }));
}

export async function deleteTemplate(id: string): Promise<void> {
  check(await db().from("templates").delete().eq("id", id));
}

export async function saveSettings(p: Partial<Settings>): Promise<void> {
  const owner_id = await uid();
  check(await db().from("settings").upsert({ owner_id, ...p }, { onConflict: "owner_id" }));
}

/** First login only: create settings row and default templates. Safe to call repeatedly / concurrently. */
export async function ensureDefaults(): Promise<void> {
  const owner_id = await uid();
  const s = check(await db().from("settings").select("owner_id").maybeSingle());
  if (s) return;
  check(await db().from("settings").upsert({ owner_id }, { onConflict: "owner_id", ignoreDuplicates: true }));
  const { count } = await db().from("templates").select("id", { count: "exact", head: true });
  if (!count) {
    check(await db().from("templates").upsert(
      DEFAULT_TEMPLATES.map((t, i) => ({ owner_id, name: t.name, body: t.body, active: true, position: i })),
      { onConflict: "owner_id,name", ignoreDuplicates: true },
    ));
  }
}
