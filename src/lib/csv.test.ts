import { describe, it, expect } from "vitest";
import { parseCSV, rowToLead, csvStatus, leadsToCSV } from "./csv";
import type { Lead } from "./types";

const FIXTURE =
  "\uFEFFNome;Instagram;Tipo;Raças;Local/DDD;WhatsApp público;Seguidores aprox.;Fonte no Instagram;Status do contato;Observações\r\n" +
  'Canil Rei dos Presas Canários;@canil_rei_dos_presascanarios;Canil;Presa Canário;DDD 11;(11) 94035-5398;110 mil;https://www.instagram.com/reel/Dd_JQmepYRe/;;"Número divulgado publicamente pelo próprio perfil para contato comercial; conferir antes de abordar"\r\n';

describe("parseCSV", () => {
  it("parses the real CSV format", () => {
    const rows = parseCSV(FIXTURE);
    expect(rows).toHaveLength(1);
    expect(rows[0]["Observações"]).toContain("; conferir");
  });
  it("handles escaped quotes and comma separator", () => {
    const rows = parseCSV('Nome,Instagram\n"A ""B""",@x\n');
    expect(rows[0]).toEqual({ Nome: 'A "B"', Instagram: "@x" });
  });
  it("skips blank lines", () => {
    expect(parseCSV("Nome;Tipo\nA;Canil\n\n;\n")).toHaveLength(1);
  });
});

describe("rowToLead", () => {
  it("maps CSV columns to lead fields with key", () => {
    const l = rowToLead(parseCSV(FIXTURE)[0])!;
    expect(l.instagram).toBe("@canil_rei_dos_presascanarios");
    expect(l.whatsapp).toBe("(11) 94035-5398");
    expect(l.local).toBe("DDD 11");
    expect(l.racas).toBe("Presa Canário");
    expect(l.key).toBe("@canil_rei_dos_presascanarios");
  });
  it("returns null without Nome", () => {
    expect(rowToLead({ Nome: "", Instagram: "@a" })).toBeNull();
  });
});

describe("csvStatus", () => {
  it("accepts only valid statuses", () => {
    expect(csvStatus({ "Status do contato": "Respondeu" })).toBe("respondeu");
    expect(csvStatus({ "Status do contato": "" })).toBeNull();
    expect(csvStatus({ "Status do contato": "xyz" })).toBeNull();
  });
});

describe("leadsToCSV", () => {
  it("round-trips through parseCSV", () => {
    const base = rowToLead(parseCSV(FIXTURE)[0])!;
    const lead: Lead = { ...base, id: "1", status: "contatado", status_at: "2026-12-01T10:00:00Z",
      contacted_at: null, template_used: "Curta (pergunta)", note: 'disse "talvez"; ligar', created_at: "" };
    const out = leadsToCSV([lead]);
    expect(out.startsWith("\uFEFF")).toBe(true);
    const back = parseCSV(out)[0];
    expect(back["Nome"]).toBe(lead.nome);
    expect(back["Status do contato"]).toBe("contatado");
    expect(back["Modelo usado"]).toBe("Curta (pergunta)");
    expect(back["Anotação"]).toBe('disse "talvez"; ligar');
    expect(back["Observações"]).toBe(lead.observacoes);
  });
});
