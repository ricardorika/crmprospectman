import { describe, it, expect } from "vitest";
import { DEFAULT_COMPANIES } from "./companies";
import { fill, spin } from "./messages";
import type { Lead } from "./types";

const dinamica = DEFAULT_COMPANIES.find((c) => c.name === "Dinâmica Sistemas")!;
const criapet = DEFAULT_COMPANIES.find((c) => c.name === "Criapet")!;

describe("default companies", () => {
  it("ships Criapet (old templates, general) and Dinâmica Sistemas", () => {
    expect(criapet.templates.map((t) => t.name)).toEqual(["Apresentação + teste", "Curta (pergunta)", "Foco no comprador"]);
    expect(criapet.templates.every((t) => t.tipo === null)).toBe(true);
    expect(dinamica.demo_url).toBe("https://www.sistemasdinamica.com.br/");
  });

  it("Dinâmica has one template per tipo of its sheet plus a general one", () => {
    const tipos = dinamica.templates.map((t) => t.tipo);
    for (const t of ["Supermercado/mercado", "Loja/varejo", "Loja de roupa/calçados", "Atacado/distribuidora", "Mecânica/autoelétrica", null]) {
      expect(tipos).toContain(t);
    }
  });

  it("Dinâmica templates fill cleanly (no leftover placeholders or brackets) and are signed", () => {
    const lead = { key: "x", nome: "Mercado Teste", tipo: "Supermercado/mercado", racas: "Mercado", local: "Erechim", instagram: "" } as Lead;
    for (const t of dinamica.templates) {
      const out = fill(t.body, lead, dinamica.demo_url);
      expect(out, t.name).not.toMatch(/[{}[\]|]/);
      expect(out, t.name).toContain("Dinâmica Sistemas");
      expect(spin(t.body, "y"), t.name).not.toMatch(/\[|\]/);
    }
  });

  it("supermarket template mentions TEF and fiscal/financial management; mechanic mentions ordem de serviço", () => {
    const mercado = dinamica.templates.find((t) => t.tipo === "Supermercado/mercado")!.body;
    expect(mercado).toMatch(/TEF/);
    expect(mercado).toMatch(/fiscal/i);
    expect(mercado).toMatch(/financeir/i);
    expect(dinamica.templates.find((t) => t.tipo === "Mecânica/autoelétrica")!.body).toMatch(/ordem de serviço/i);
  });

  it("store templates (loja, roupas, peças) always mention condicional, pedidos and orçamento", () => {
    for (const tipo of ["Loja/varejo", "Loja de roupa/calçados", "Mecânica/autoelétrica"]) {
      const body = dinamica.templates.find((t) => t.tipo === tipo)!.body;
      expect(body, tipo).toMatch(/condicional/i);
      expect(body, tipo).toMatch(/pedido/i);
      expect(body, tipo).toMatch(/orçamento/i);
    }
    const atacado = dinamica.templates.find((t) => t.tipo === "Atacado/distribuidora")!.body;
    expect(atacado).toMatch(/pedido/i);
    expect(atacado).toMatch(/orçamento/i);
  });
});
