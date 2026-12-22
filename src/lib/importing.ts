import type { LegacyStatus } from "./legacy";
import type { Lead, LeadInput } from "./types";

/** One row per key (last wins, first-seen order) — Postgres upsert rejects a key twice in one batch. */
export function dedupeByKey(rows: LeadInput[]): LeadInput[] {
  const m = new Map<string, LeadInput>();
  for (const r of rows) if (r.key) m.set(r.key, r);
  return [...m.values()];
}

export type LeadPatch = Pick<Lead, "id"> & Partial<Pick<Lead, "status" | "status_at" | "contacted_at" | "note" | "template_used">>;

/** A lead counts as "worked in the CRM" once it has any status, note or contact date there. */
const workedInCRM = (l: Lead) => l.status !== "novo" || !!l.note || !!l.contacted_at;

/**
 * Turns the old site's statuses into patches. Only untouched CRM leads are patched, so re-sending the
 * backup never overwrites newer progress (`kept` counts those). Dates come only from the backup's `t`
 * (the old site's last status change); without it they stay null instead of pretending "today".
 */
export function legacyToPatches(
  map: Record<string, LegacyStatus>,
  leads: Lead[],
): { patches: LeadPatch[]; unmatched: number; kept: number } {
  const byKey = new Map(leads.map((l) => [l.key, l]));
  const patches: LeadPatch[] = [];
  let unmatched = 0, kept = 0;
  for (const [key, v] of Object.entries(map)) {
    const l = byKey.get(key);
    if (!l) { unmatched++; continue; }
    if (v.s === "novo" && !v.n && !v.m) continue; // nothing to bring over
    if (workedInCRM(l)) { kept++; continue; }
    const at = v.t && v.s !== "novo" ? new Date(v.t).toISOString() : null;
    const p: LeadPatch = { id: l.id, status: v.s, status_at: at, contacted_at: at };
    if (v.n) p.note = v.n;
    if (v.m) p.template_used = v.m;
    patches.push(p);
  }
  return { patches, unmatched, kept };
}
