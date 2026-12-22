import { STATUSES, type Settings, type Status } from "./types";

/** Paste in the old site's DevTools console: downloads criapet-backup.json (never the saved password). */
export const LEGACY_CONSOLE_SNIPPET =
  '(()=>{const o={};for(const k of Object.keys(localStorage))if(k.startsWith("criapet_")&&k!=="criapet_pw")o[k]=localStorage.getItem(k);' +
  'const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:"application/json"}));' +
  'a.download="criapet-backup.json";a.click()})()';

export interface LegacyStatus { s: Status; t?: number; n?: string; m?: string }
export interface LegacyBackup {
  statuses: Record<string, LegacyStatus>;
  templates: { name: string; body: string; active: boolean }[];
  settings: Partial<Settings>;
}

const invalid = () => new Error("Backup inválido");

function val<T>(raw: Record<string, unknown>, k: string): T | undefined {
  const v = raw[k];
  if (v == null) return undefined;
  if (typeof v !== "string") return v as T;
  try { return JSON.parse(v) as T; } catch { return undefined; }
}

export function parseLegacyBackup(json: string): LegacyBackup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw invalid(); }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw invalid();
  const obj = raw as Record<string, unknown>;
  if (!Object.keys(obj).some((k) => k.startsWith("criapet_") && k !== "criapet_pw")) throw invalid();

  const statuses: Record<string, LegacyStatus> = {};
  for (const [k, v] of Object.entries(val<Record<string, LegacyStatus>>(obj, "criapet_status") || {})) {
    if (!v || !STATUSES.includes(v.s)) continue;
    const s: LegacyStatus = { s: v.s };
    if (typeof v.t === "number") s.t = v.t;
    if (typeof v.n === "string") s.n = v.n;
    if (typeof v.m === "string") s.m = v.m;
    statuses[k] = s;
  }

  const tpls = val<Record<string, string>>(obj, "criapet_tpls") || {};
  const active = val<string[]>(obj, "criapet_active");
  const templates = Object.entries(tpls)
    .filter(([, b]) => typeof b === "string")
    .map(([name, body]) => ({ name, body, active: Array.isArray(active) ? active.includes(name) : true }));

  const settings: Partial<Settings> = {};
  const cur = val<string>(obj, "criapet_curtpl");
  if (typeof cur === "string") settings.current_template = cur;
  const auto = val<boolean>(obj, "criapet_auto");
  if (typeof auto === "boolean") settings.auto_rotate = auto;
  const web = val<boolean>(obj, "criapet_web");
  if (typeof web === "boolean") settings.use_web = web;

  return { statuses, templates, settings };
}
