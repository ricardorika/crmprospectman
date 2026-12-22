import { describe, it, expect } from "vitest";
import { cidade } from "./leads";
import { byCidade, filterPlace } from "./stats";
import type { Lead } from "./types";

const L = (local: string, whatsapp = ""): Lead => ({
  id: local, key: local, nome: local, instagram: "", tipo: "", racas: "", local, whatsapp, seguidores: "", fonte: "",
  observacoes: "", company_id: "c1", status: "novo", status_at: null, contacted_at: null, template_used: null, note: "", created_at: "",
});

describe("cidade", () => {
  it("extracts the city from the formats in the spreadsheets", () => {
    expect(cidade({ local: "Erechim" })).toBe("Erechim");
    expect(cidade({ local: " Getúlio Vargas " })).toBe("Getúlio Vargas");
    expect(cidade({ local: "Recife/PE" })).toBe("Recife");
    expect(cidade({ local: "Curitiba/PR - DDD 41" })).toBe("Curitiba");
    expect(cidade({ local: "Erechim - RS" })).toBe("Erechim");
  });
  it("is empty when there is only a DDD or a state", () => {
    expect(cidade({ local: "DDD 11/SP" })).toBe("");
    expect(cidade({ local: "RS - DDD 51" })).toBe("");
    expect(cidade({ local: "SC" })).toBe("");
    expect(cidade({ local: "" })).toBe("");
  });
});

describe("byCidade / filterPlace", () => {
  const leads = [L("Erechim", "(54) 99999-0000"), L("erechim "), L("Aratiba"), L("DDD 11/SP"), L("Recife/PE")];
  it("counts by city case-insensitively, keeping the first spelling, — for unknown", () => {
    expect(byCidade(leads)).toEqual([
      { cidade: "Erechim", n: 2 }, { cidade: "Aratiba", n: 1 }, { cidade: "Recife", n: 1 }, { cidade: "—", n: 1 },
    ]);
  });
  it("filters by state and city; empty filter keeps all", () => {
    expect(filterPlace(leads, "", "")).toHaveLength(5);
    expect(filterPlace(leads, "PE", "").map((l) => l.local)).toEqual(["Recife/PE"]);
    expect(filterPlace(leads, "", "ERECHIM").map((l) => l.local)).toEqual(["Erechim", "erechim "]);
    expect(filterPlace(leads, "RS", "Erechim").map((l) => l.local)).toEqual(["Erechim"]);
  });
});
