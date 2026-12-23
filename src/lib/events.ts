import { STATUS_LABEL, type LeadEvent, type Status } from "./types";

const dia = (ymd: string) => ymd.split("-").reverse().join("/");
const statusName = (s: string) => (STATUS_LABEL[s as Status] ?? s).replace(/^\S+\s/, "");

/** One line of a lead's history. */
export function describeEvent(e: LeadEvent): string {
  switch (e.kind) {
    case "whatsapp": return e.detail ? `Abriu o WhatsApp · modelo: ${e.detail}` : "Abriu o WhatsApp";
    case "status": return `Status: ${statusName(e.detail)}`;
    case "note": return `Anotação: “${e.detail}”`;
    case "followup":
      if (!e.detail) return "Retorno concluído";
      if (e.detail.startsWith("auto:")) return `Retorno automático para ${dia(e.detail.slice(5))}`;
      return `Retorno marcado para ${dia(e.detail)}`;
  }
}
