import { describe, it, expect } from "vitest";
import { spin, fill, needsSender, pickTemplate, templateFits, SEGMENTOS, waUrl, DEFAULT_TEMPLATES, DEFAULT_DEMO } from "./messages";
import type { Lead, Settings, Template } from "./types";

const lead = (p: Partial<Lead> = {}): Lead => ({
  id: "1", key: "@canil_rei_dos_presascanarios", nome: "Canil Rei", instagram: "@canil_rei_dos_presascanarios",
  tipo: "Canil", racas: "Presa Canário", local: "DDD 11", whatsapp: "(11) 94035-5398", seguidores: "110 mil",
  fonte: "", observacoes: "", company_id: "c1", status: "novo", status_at: null, contacted_at: null, template_used: null, note: "",
  created_at: "", ...p,
});
const tpl = (name: string, position: number, active = true, p: Partial<Template> = {}): Template =>
  ({ id: name, name, body: name + " {nome}", active, position, company_id: "c1", tipo: null, ...p });
const settings = (p: Partial<Settings> = {}): Settings => ({
  demo_url: DEFAULT_DEMO, use_web: false, auto_mark: true, auto_rotate: true, current_template: null, ...p,
});

describe("spin", () => {
  it("is identical to the old site for the same seed", () => {
    expect(spin("[Olá|Oi|Opa], {nome}! [Tudo bem?|Tudo certo?]", "@canil_rei_dos_presascanarios"))
      .toBe("Olá, {nome}! Tudo certo?");
  });
});

describe("fill", () => {
  it("replaces all placeholders", () => {
    const out = fill("{nome}|{tipo}|{raca}|{cidade}|{instagram}|{demo}", lead(), "https://d/");
    expect(out).toBe("Canil Rei|canil|Presa Canário|DDD 11|@canil_rei_dos_presascanarios|https://d/");
  });
  it("uses 'seus filhotes' for empty or 'várias' breeds", () => {
    expect(fill("{raca}", lead({ racas: "" }), "")).toBe("seus filhotes");
    expect(fill("{raca}", lead({ racas: "Várias raças" }), "")).toBe("seus filhotes");
  });
});

describe("pickTemplate", () => {
  const ts = [tpl("C", 2), tpl("A", 0), tpl("B", 1)];
  it("keeps the template already used", () => {
    expect(pickTemplate(lead({ template_used: "B" }), ts, settings())?.name).toBe("B");
  });
  it("falls back to rotation when the used template was deleted", () => {
    expect(pickTemplate(lead({ template_used: "Gone" }), ts, settings())?.name).toBe("A");
  });
  it("rotates by hash(key+'|m') among active templates ordered by position", () => {
    expect(pickTemplate(lead(), ts, settings())?.name).toBe("A"); // index 0 of 3
  });
  it("uses current_template when rotation is off", () => {
    expect(pickTemplate(lead(), ts, settings({ auto_rotate: false, current_template: "C" }))?.name).toBe("C");
  });
  it("rotates among all when none active", () => {
    const off = ts.map((t) => ({ ...t, active: false }));
    expect(pickTemplate(lead(), off, settings())?.name).toBe("A");
  });
  it("returns undefined with no templates", () => {
    expect(pickTemplate(lead(), [], settings())).toBeUndefined();
  });
});

describe("pickTemplate — empresas e tipos", () => {
  const ts = [
    tpl("Geral", 0), tpl("Mercado", 1, true, { tipo: "Supermercado/mercado" }),
    tpl("Outra empresa", 2, true, { company_id: "c2" }),
  ];
  it("only uses templates of the lead company", () => {
    expect(pickTemplate(lead({ company_id: "c2" }), ts, settings())?.name).toBe("Outra empresa");
  });
  it("prefers templates made for the lead tipo (case-insensitive)", () => {
    expect(pickTemplate(lead({ tipo: "supermercado/mercado " }), ts, settings())?.name).toBe("Mercado");
  });
  it("falls back to the general templates for other tipos", () => {
    expect(pickTemplate(lead({ tipo: "Mecânica/autoelétrica" }), ts, settings())?.name).toBe("Geral");
  });
  it("falls back to any template of the company when there is no general one", () => {
    expect(pickTemplate(lead({ tipo: "Ótica" }), [tpl("Mercado", 0, true, { tipo: "Supermercado/mercado" })], settings())?.name).toBe("Mercado");
  });
  it("returns undefined when the company has no templates", () => {
    expect(pickTemplate(lead({ company_id: "c9" }), ts, settings())).toBeUndefined();
  });
});

describe("fill — genérico", () => {
  it("{tipo} is the sheet tipo for non-pet leads and {ramo} is the detail column", () => {
    const l = lead({ tipo: "Loja/varejo", racas: "Utilidades domésticas" });
    expect(fill("{tipo}|{ramo}", l, "")).toBe("loja/varejo|Utilidades domésticas");
  });
});

describe("waUrl", () => {
  it("builds wa.me and web links", () => {
    expect(waUrl("5511999", "a b", false)).toBe("https://wa.me/5511999?text=a%20b");
    expect(waUrl("5511999", "a b", true)).toBe("https://web.whatsapp.com/send?phone=5511999&text=a%20b");
  });
});

describe("golden: same output as the old site", () => {
  it("fills 'Foco no comprador' identically", async () => {
    const golden = (await import("./__golden__.json")).default as { text: string };
    const body = DEFAULT_TEMPLATES.find((t) => t.name === "Foco no comprador")!.body;
    const l = lead({ key: "@canilfilhotespet", nome: "Canil Filhotes Pet RS", instagram: "@canilfilhotespet",
      racas: "Várias raças", local: "São Leopoldo/RS" });
    expect(fill(body, l, DEFAULT_DEMO)).toBe(golden.text);
  });
});

describe("defaults", () => {
  it("ships the 3 old templates in order", () => {
    expect(DEFAULT_TEMPLATES.map((t) => t.name)).toEqual(["Apresentação + teste", "Curta (pergunta)", "Foco no comprador"]);
  });
});

describe("pickTemplate — segmento material de construção/elétrico", () => {
  const SEG = "Material de construção/elétrico";
  const ts = [
    tpl("Loja", 0, true, { tipo: "Loja/varejo" }),
    tpl("Construção", 1, true, { tipo: SEG }),
    tpl("Atacado", 2, true, { tipo: "Atacado/distribuidora" }),
    tpl("Geral", 3),
  ];
  it("building/electrical stores get the segment template even though their tipo is Loja/varejo", () => {
    for (const racas of ["Materiais de construção", "Pisos/materiais de construção", "Ferragens", "Materiais elétricos e hidráulicos", "Madeireira/loja"]) {
      expect(pickTemplate(lead({ tipo: "Loja/varejo", racas }), ts, settings())?.name, racas).toBe("Construção");
    }
  });
  it("other stores keep their tipo template", () => {
    for (const racas of ["Ótica", "Eletrodomésticos", "Informática e eletrônica", "Móveis e eletro", "Farmácia local"]) {
      expect(pickTemplate(lead({ tipo: "Loja/varejo", racas }), ts, settings())?.name, racas).toBe("Loja");
    }
  });
  it("autoelétrica is a mechanic, not an electrical store", () => {
    const withMec = [...ts, tpl("Mecânica", 4, true, { tipo: "Mecânica/autoelétrica" })];
    expect(pickTemplate(lead({ tipo: "Mecânica/autoelétrica", racas: "Mecânica" }), withMec, settings())?.name).toBe("Mecânica");
    expect(pickTemplate(lead({ tipo: "Mecânica/autoelétrica", racas: "Autoelétrica" }), withMec, settings())?.name).toBe("Mecânica");
    expect(pickTemplate(lead({ tipo: "Mecânica/autoelétrica", racas: "Autopeças/tintas automotivas" }), withMec, settings())?.name).toBe("Mecânica");
    expect(pickTemplate(lead({ tipo: "Loja/varejo", racas: "Tintas" }), ts, settings())?.name).toBe("Construção");
  });
  it("without a segment template, building stores fall back to their tipo", () => {
    expect(pickTemplate(lead({ tipo: "Loja/varejo", racas: "Ferragens" }), ts.filter((t) => t.name !== "Construção"), settings())?.name).toBe("Loja");
  });
  it("templateFits tells whether a template is meant for a lead", () => {
    expect(templateFits(tpl("x", 0, true, { tipo: SEG }), lead({ tipo: "Loja/varejo", racas: "Ferragens" }))).toBe(true);
    expect(templateFits(tpl("x", 0, true, { tipo: "loja/varejo" }), lead({ tipo: "Loja/varejo" }))).toBe(true);
    expect(templateFits(tpl("x", 0, true, { tipo: SEG }), lead({ tipo: "Loja/varejo", racas: "Ótica" }))).toBe(false);
    expect(SEGMENTOS.map((s) => s.nome)).toContain(SEG);
  });
});

describe("fill — {vendedor}", () => {
  it("puts the selected sender's name", () => {
    expect(fill("Meu nome é {vendedor}, da X.", lead(), "", "Ana")).toBe("Meu nome é Ana, da X.");
  });
  it("leaves the placeholder visible when nobody is selected", () => {
    expect(fill("Meu nome é {vendedor}.", lead(), "")).toBe("Meu nome é {vendedor}.");
    expect(fill("Meu nome é {vendedor}.", lead(), "", "  ")).toBe("Meu nome é {vendedor}.");
  });
  it("needsSender tells whether a template uses {vendedor}", () => {
    expect(needsSender("Oi {vendedor}")).toBe(true);
    expect(needsSender("Oi {nome}")).toBe(false);
  });
});
