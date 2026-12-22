import { describe, it, expect } from "vitest";
import { dedupeByKey, legacyToPatches } from "./importing";
import type { Lead, LeadInput } from "./types";

const I = (key: string, nome: string): LeadInput => ({
  key, nome, instagram: key, tipo: "", racas: "", local: "", whatsapp: "", seguidores: "", fonte: "", observacoes: "",
});
const L = (id: string, key: string): Lead => ({
  ...I(key, "N" + id), id, status: "novo", status_at: null, contacted_at: null, template_used: null, note: "", created_at: "",
});

describe("dedupeByKey", () => {
  it("keeps the last row per key, preserving first-seen order", () => {
    expect(dedupeByKey([I("@a", "1"), I("@b", "2"), I("@a", "3")])).toEqual([I("@a", "3"), I("@b", "2")]);
  });
  it("drops rows with empty key", () => {
    expect(dedupeByKey([I("", "x")])).toEqual([]);
  });
});

describe("legacyToPatches", () => {
  const leads = [L("1", "@a"), L("2", "@b")];
  it("builds patches for matching keys and counts unmatched", () => {
    const r = legacyToPatches(
      { "@a": { s: "respondeu", t: Date.UTC(2026, 11, 1), n: "ok", m: "Curta" }, "@zz": { s: "contatado" } },
      leads,
    );
    expect(r.unmatched).toBe(1);
    expect(r.patches).toEqual([{
      id: "1", status: "respondeu", status_at: "2026-12-01T00:00:00.000Z", contacted_at: "2026-12-01T00:00:00.000Z",
      note: "ok", template_used: "Curta",
    }]);
  });
  it("novo without time leaves contacted_at null and omits empty fields", () => {
    const r = legacyToPatches({ "@b": { s: "novo", n: "anotação" } }, leads);
    expect(r.patches).toEqual([{ id: "2", status: "novo", status_at: null, contacted_at: null, note: "anotação" }]);
  });
  it("contacted without time does not invent a date (no fake 'contacted today')", () => {
    const r = legacyToPatches({ "@b": { s: "contatado" } }, leads);
    expect(r.patches).toEqual([{ id: "2", status: "contatado", status_at: null, contacted_at: null }]);
  });
  it("never overwrites leads already worked in the CRM (re-sending the backup is safe)", () => {
    const worked = [
      { ...L("1", "@a"), status: "interessado" as const, note: "fechar dia 10", contacted_at: "2026-12-20T00:00:00.000Z" },
      { ...L("2", "@b"), note: "anotação nova" },
      L("3", "@c"),
    ];
    const r = legacyToPatches(
      { "@a": { s: "contatado", t: 1, n: "velha" }, "@b": { s: "contatado", t: 1 }, "@c": { s: "novo" } },
      worked,
    );
    expect(r.patches).toEqual([]);
    expect(r.kept).toBe(2);
    expect(r.unmatched).toBe(0);
  });
});
