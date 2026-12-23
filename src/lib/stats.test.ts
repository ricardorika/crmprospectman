import { describe, it, expect } from "vitest";
import { kpis, byStatus, byUF, bySender, contactsPerDay, templatePerformance } from "./stats";
import type { Lead, Status, Template } from "./types";

let n = 0;
const L = (status: Status, p: Partial<Lead> = {}): Lead => ({
  id: String(++n), key: "k" + n, nome: "N" + n, instagram: "", tipo: "Canil", racas: "", local: "Cidade/SP",
  whatsapp: "", seguidores: "", fonte: "", observacoes: "", company_id: "c1", status, status_at: null, contacted_at: null,
  template_used: null, note: "", created_at: "", ...p,
});
const leads = [
  L("novo"),
  L("contatado", { template_used: "A", contacted_at: "2026-12-20T12:00:00", local: "X/RS" }),
  L("contatado", { template_used: "A", contacted_at: "2026-12-20T15:00:00" }),
  L("respondeu", { template_used: "A", contacted_at: "2026-12-21T10:00:00" }),
  L("interessado", { template_used: "B", contacted_at: "2026-12-22T09:00:00" }),
  L("sem interesse", { template_used: "B", local: "", whatsapp: "" }),
];
const T = (name: string, company_id = "c1"): Template => ({ id: name + company_id, name, body: "", active: true, position: 0, company_id, tipo: null });

describe("stats", () => {
  it("kpis", () => {
    expect(kpis(leads)).toEqual({ total: 6, novo: 1, contatados: 5, responderam: 2, interessados: 1, taxaResposta: 0.4 });
    expect(kpis([]).taxaResposta).toBe(0);
  });
  it("byStatus lists all 5 in order", () => {
    expect(byStatus(leads).map((x) => [x.status, x.n])).toEqual([
      ["novo", 1], ["contatado", 2], ["respondeu", 1], ["interessado", 1], ["sem interesse", 1],
    ]);
  });
  it("byUF desc with — for unknown", () => {
    expect(byUF(leads)).toEqual([{ uf: "SP", n: 4 }, { uf: "RS", n: 1 }, { uf: "—", n: 1 }]);
  });
  it("contactsPerDay zero-fills the window", () => {
    const d = contactsPerDay(leads, 3, new Date(2026, 11, 22, 18));
    expect(d).toEqual([
      { date: "2026-12-20", n: 2 }, { date: "2026-12-21", n: 1 }, { date: "2026-12-22", n: 1 },
    ]);
  });
  it("templatePerformance", () => {
    expect(templatePerformance(leads, [T("A"), T("B"), T("C")])).toEqual([
      { name: "A", enviados: 3, respostas: 1, taxa: 1 / 3 },
      { name: "B", enviados: 2, respostas: 1, taxa: 0.5 },
      { name: "C", enviados: 0, respostas: 0, taxa: 0 },
    ]);
  });
  it("templatePerformance counts only leads of the template company", () => {
    expect(templatePerformance(leads, [T("A", "c2")])).toEqual([{ name: "A", enviados: 0, respostas: 0, taxa: 0 }]);
  });
});

describe("bySender", () => {
  const today = new Date(2026, 11, 23, 12);
  const S = (status: Status, contacted_at: string | null, contacted_by: string | null) => L(status, { contacted_at, contacted_by });
  const ls = [
    S("respondeu", "2026-12-22T10:00:00", "Ana"),
    S("contatado", "2026-12-21T10:00:00", "Ana"),
    S("interessado", "2026-12-20T10:00:00", "Ricardo"),
    S("contatado", "2026-12-01T10:00:00", "Ricardo"), // fora de 7 dias
    S("sem interesse", "2026-12-22T10:00:00", null),
    S("novo", null, null),
  ];
  it("counts first contacts per sender in the window, responses and rate; no name → Sem nome", () => {
    expect(bySender(ls, 7, today)).toEqual([
      { vendedor: "Ana", contatos: 2, respostas: 1, taxa: 0.5 },
      { vendedor: "Ricardo", contatos: 1, respostas: 1, taxa: 1 },
      { vendedor: "Sem nome", contatos: 1, respostas: 0, taxa: 0 },
    ]);
    expect(bySender(ls, 30, today).find((r) => r.vendedor === "Ricardo")).toEqual({ vendedor: "Ricardo", contatos: 2, respostas: 1, taxa: 0.5 });
  });
});
