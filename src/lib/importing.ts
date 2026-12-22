import type { LegacyStatus } from "./legacy";
import type { Lead, LeadInput } from "./types";

/** One row per key (last wins, first-seen order) — Postgres upsert rejects a key twice in one batch. */
export function dedupeByKey(rows: LeadInput[]): LeadInput[] {
  const m = new Map<string, LeadInput>();
  for (const r of rows) if (r.key) m.set(r.key, r);
  return [...m.values()];
}

export type LeadPatch = Pick<Lead, "id"> & Partial<Pick<Lead, "status" | "status_at" | "contacted_at" | "note" | "template_used">>;

export function legacyToPatches(
  map: Record<string, LegacyStatus>,
  leads: Lead[],
  now = new Date(),
): { patches: LeadPatch[]; unmatched: number } {
  const byKey = new Map(leads.map((l) => [l.key, l]));
  const patches: LeadPatch[] = [];
  let unmatched = 0;
  for (const [key, v] of Object.entries(map)) {
    const l = byKey.get(key);
    if (!l) { unmatched++; continue; }
    const at = v.t ? new Date(v.t).toISOString() : v.s === "novo" ? null : now.toISOString();
    const p: LeadPatch = { id: l.id, status: v.s, status_at: at, contacted_at: v.s === "novo" ? null : at };
    if (v.n) p.note = v.n;
    if (v.m) p.template_used = v.m;
    patches.push(p);
  }
  return { patches, unmatched };
}
