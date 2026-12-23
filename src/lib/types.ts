export type Status = "novo" | "contatado" | "respondeu" | "interessado" | "sem interesse";

export const STATUSES: Status[] = ["novo", "contatado", "respondeu", "interessado", "sem interesse"];

export const STATUS_LABEL: Record<Status, string> = {
  novo: "⚪ Não contatado",
  contatado: "🔵 Contatado",
  respondeu: "🟢 Respondeu",
  interessado: "🟠 Interessado",
  "sem interesse": "🔴 Sem interesse",
};

export const STATUS_COLOR: Record<Status, string> = {
  novo: "#9ca3af",
  contatado: "#3b82f6",
  respondeu: "#16a34a",
  interessado: "#e8743b",
  "sem interesse": "#dc2626",
};

export interface Lead {
  id: string;
  key: string;
  nome: string;
  instagram: string;
  tipo: string;
  racas: string;
  local: string;
  whatsapp: string;
  seguidores: string;
  fonte: string;
  observacoes: string;
  company_id: string;
  status: Status;
  status_at: string | null;
  contacted_at: string | null;
  template_used: string | null;
  note: string;
  created_at: string;
  /** Dia de retornar (YYYY-MM-DD), ou null. */
  follow_up_at?: string | null;
  /** Quem fez o primeiro contato ("Contatando como"). */
  contacted_by?: string | null;
}

export type EventKind = "whatsapp" | "status" | "note" | "followup";

export interface LeadEvent {
  id: string;
  lead_id: string;
  kind: EventKind;
  detail: string;
  vendedor: string;
  created_at: string;
}

export type LeadInput = Omit<
  Lead,
  "id" | "company_id" | "status" | "status_at" | "contacted_at" | "template_used" | "note" | "created_at" | "follow_up_at" | "contacted_by"
>;

export interface Template {
  id: string;
  name: string;
  body: string;
  active: boolean;
  position: number;
  company_id: string;
  /** Only for leads of this tipo; null = every tipo of the company. */
  tipo: string | null;
}

export interface Company {
  id: string;
  name: string;
  demo_url: string;
  position: number;
}

export interface Settings {
  demo_url: string;
  use_web: boolean;
  auto_mark: boolean;
  auto_rotate: boolean;
  current_template: string | null;
  /** Nomes de quem contata ({vendedor}); cada aparelho escolhe um. */
  senders: string[];
}
