import { describe, it, expect } from "vitest";
import { hash, leadKey, phones, uf, tipoCls, tipoTxt, seguidoresNum } from "./leads";

describe("leads utils", () => {
  it("hash matches the old site's FNV-1a", () => {
    expect(hash("abc")).toBe(440920331);
  });

  it("leadKey prefers instagram, lowercased and trimmed", () => {
    expect(leadKey({ instagram: " @Foo ", nome: "X" })).toBe("@foo");
    expect(leadKey({ instagram: "", nome: "Canil A" })).toBe("canil a");
    // a site/whatsapp link is not an identity: two shops with "api.whatsapp.com" must not merge
    expect(leadKey({ instagram: "api.whatsapp.com", nome: "Flores de Mariana" })).toBe("flores de mariana");
    expect(leadKey({ instagram: "pisocenter.com", nome: "Pisocenter Erechim" })).toBe("pisocenter erechim");
  });

  it("phones splits on / ; , ou and strips country code", () => {
    const p = phones({ whatsapp: "(11) 94035-5398 / 5511 98888-7777 ou 123" });
    expect(p.map((x) => x.full)).toEqual(["5511940355398", "5511988887777"]);
    expect(phones({ whatsapp: "" })).toEqual([]);
    expect(phones({ whatsapp: "(11) 1111-2222; (21) 3333-4444, (31) 5555-6666" })).toHaveLength(3);
  });

  it("uf from local, else from DDD", () => {
    expect(uf({ local: "São Leopoldo/RS", whatsapp: "" })).toBe("RS");
    expect(uf({ local: "DDD 11", whatsapp: "(11) 94035-5398" })).toBe("SP");
    expect(uf({ local: "", whatsapp: "" })).toBe("");
  });

  it("tipo classification and text", () => {
    expect(tipoCls({ tipo: "Canil e Gatil" })).toBe("ambos");
    expect(tipoTxt({ tipo: "Gatil" })).toBe("gatil");
    expect(tipoTxt({ tipo: "Canil e Gatil" })).toBe("criatório");
    expect(tipoTxt({ tipo: "Canil" })).toBe("canil");
    expect(tipoTxt({ tipo: "Loja/varejo" })).toBe("loja/varejo");
  });

  it("seguidoresNum parses mil / mi", () => {
    expect(seguidoresNum({ seguidores: "4,4 mil" })).toBe(4400);
    expect(seguidoresNum({ seguidores: "1,2 mi" })).toBe(1200000);
    expect(seguidoresNum({ seguidores: "850" })).toBe(850);
  });
});
