import { describe, it, expect } from "vitest";
import { addDays, ymdLocal, followUpBucket, dueLeads, followUpPatch, followUpCounts } from "./followup";
import type { Lead, Status } from "./types";

const TODAY = new Date(2026, 11, 23, 15, 0); // 23/12/2026 15h, horário local
let n = 0;
const L = (p: Partial<Lead> = {}): Lead => ({
  id: String(++n), key: "k" + n, nome: "N" + n, instagram: "", tipo: "", racas: "", local: "", whatsapp: "", seguidores: "",
  fonte: "", observacoes: "", company_id: "c1", status: "contatado" as Status, status_at: null, contacted_at: null,
  template_used: null, note: "", created_at: "", follow_up_at: null, contacted_by: null, ...p,
});

describe("datas", () => {
  it("ymdLocal and addDays use the local calendar day", () => {
    expect(ymdLocal(TODAY)).toBe("2026-12-23");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-12-23", 0)).toBe("2026-12-23");
  });
});

describe("followUpBucket / dueLeads / counts", () => {
  const a = L({ nome: "Atrasado", follow_up_at: "2026-12-20" });
  const h = L({ nome: "Hoje", follow_up_at: "2026-12-23" });
  const s = L({ nome: "Semana", follow_up_at: "2026-12-29" });
  const f = L({ nome: "Longe", follow_up_at: "2027-02-01" });
  const x = L({ nome: "Sem", follow_up_at: null });
  it("classifies by day", () => {
    expect([a, h, s, f, x].map((l) => followUpBucket(l, TODAY))).toEqual(["atrasado", "hoje", "futuro", "futuro", null]);
  });
  it("dueLeads = overdue + today, oldest first; upcoming within N days", () => {
    expect(dueLeads([x, h, f, a, s], TODAY).map((l) => l.nome)).toEqual(["Atrasado", "Hoje"]);
    expect(dueLeads([x, h, f, a, s], TODAY, 7).map((l) => l.nome)).toEqual(["Semana"]);
  });
  it("counts", () => {
    expect(followUpCounts([a, h, s, f, x], TODAY)).toEqual({ atrasados: 1, hoje: 1, semana: 1 });
  });
});

describe("followUpPatch (automático ao mudar status)", () => {
  it("contatado without a follow-up → today + 3 days", () => {
    expect(followUpPatch(L({ status: "novo" }), "contatado", TODAY)).toEqual({ follow_up_at: "2026-12-26" });
  });
  it("keeps an existing follow-up", () => {
    expect(followUpPatch(L({ follow_up_at: "2026-12-24" }), "contatado", TODAY)).toEqual({});
    expect(followUpPatch(L({ follow_up_at: "2026-12-24" }), "respondeu", TODAY)).toEqual({});
  });
  it("sem interesse clears it", () => {
    expect(followUpPatch(L({ follow_up_at: "2026-12-24" }), "sem interesse", TODAY)).toEqual({ follow_up_at: null });
  });
  it("other statuses don't invent one", () => {
    expect(followUpPatch(L(), "respondeu", TODAY)).toEqual({});
    expect(followUpPatch(L(), "novo", TODAY)).toEqual({});
  });
});
