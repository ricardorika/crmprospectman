import type { Lead, Status } from "./types";

/** Local calendar day as YYYY-MM-DD. */
export function ymdLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Adds n days to a YYYY-MM-DD day. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return ymdLocal(new Date(y, m - 1, d + n));
}

export type Bucket = "atrasado" | "hoje" | "futuro";

export function followUpBucket(l: Lead, today = new Date()): Bucket | null {
  if (!l.follow_up_at) return null;
  const t = ymdLocal(today);
  return l.follow_up_at < t ? "atrasado" : l.follow_up_at === t ? "hoje" : "futuro";
}

/**
 * aheadDays = 0: overdue + today (oldest first). aheadDays > 0: from tomorrow up to today + aheadDays.
 */
export function dueLeads(leads: Lead[], today = new Date(), aheadDays = 0): Lead[] {
  const t = ymdLocal(today);
  const end = addDays(t, aheadDays);
  return leads
    .filter((l) => l.follow_up_at && (aheadDays ? l.follow_up_at > t && l.follow_up_at <= end : l.follow_up_at <= t))
    .sort((a, b) => a.follow_up_at!.localeCompare(b.follow_up_at!) || a.nome.localeCompare(b.nome, "pt-BR"));
}

export function followUpCounts(leads: Lead[], today = new Date()) {
  return {
    atrasados: leads.filter((l) => followUpBucket(l, today) === "atrasado").length,
    hoje: leads.filter((l) => followUpBucket(l, today) === "hoje").length,
    semana: dueLeads(leads, today, 7).length,
  };
}

export const AUTO_FOLLOW_UP_DAYS = 3;

/** Follow-up change implied by a status change: contatado → +3 days if none; sem interesse → cleared. */
export function followUpPatch(l: Lead, status: Status, today = new Date()): Partial<Lead> {
  if (status === "sem interesse") return l.follow_up_at ? { follow_up_at: null } : {};
  if (status === "contatado" && !l.follow_up_at) return { follow_up_at: addDays(ymdLocal(today), AUTO_FOLLOW_UP_DAYS) };
  return {};
}
