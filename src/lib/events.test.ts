import { describe, it, expect } from "vitest";
import { describeEvent } from "./events";
import type { LeadEvent } from "./types";

const E = (kind: LeadEvent["kind"], detail: string): LeadEvent => ({ id: "1", lead_id: "l", kind, detail, vendedor: "Ana", created_at: "" });

describe("describeEvent", () => {
  it("writes each kind of history line in Portuguese", () => {
    expect(describeEvent(E("whatsapp", "Supermercado e mercado"))).toBe("Abriu o WhatsApp · modelo: Supermercado e mercado");
    expect(describeEvent(E("whatsapp", ""))).toBe("Abriu o WhatsApp");
    expect(describeEvent(E("status", "respondeu"))).toBe("Status: Respondeu");
    expect(describeEvent(E("status", "sem interesse"))).toBe("Status: Sem interesse");
    expect(describeEvent(E("note", "ligar depois do Natal"))).toBe("Anotação: “ligar depois do Natal”");
    expect(describeEvent(E("followup", "2026-12-26"))).toBe("Retorno marcado para 26/12/2026");
    expect(describeEvent(E("followup", "auto:2026-12-26"))).toBe("Retorno automático para 26/12/2026");
    expect(describeEvent(E("followup", ""))).toBe("Retorno concluído");
  });
});
