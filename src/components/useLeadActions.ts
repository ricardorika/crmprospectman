import { useCallback } from "react";
import { useData } from "../data/DataProvider";
import { useToast } from "./Toast";
import { fill, needsSender, pickTemplate, waUrl } from "../lib/messages";
import type { Phone } from "../lib/leads";
import type { Lead } from "../lib/types";

/** Ações dos cartões de lead (WhatsApp, status, anotação, retorno), usadas em Leads e Retornos. */
export function useLeadActions() {
  const { templates, settings, companyById, sender, setStatus, setNote, setFollowUp, markTemplateUsed, logWhatsApp } = useData();
  const toast = useToast();

  const templateFor = useCallback((l: Lead) => pickTemplate(l, templates, settings), [templates, settings]);

  const hrefFor = useCallback((l: Lead, p: Phone) => {
    const t = pickTemplate(l, templates, settings);
    const demo = companyById(l.company_id)?.demo_url || settings.demo_url;
    return waUrl(p.full, t ? fill(t.body, l, demo, sender) : "", settings.use_web);
  }, [templates, settings, companyById, sender]);

  const onWhatsApp = useCallback((l: Lead) => {
    const tpl = pickTemplate(l, templates, settings);
    if (tpl && needsSender(tpl.body) && !sender) {
      toast("Escolha quem está contatando (no topo da lista ou no menu)", "err");
      return false;
    }
    logWhatsApp(l, tpl?.name ?? "");
    if (settings.auto_mark && l.status === "novo") {
      setStatus(l, "contatado"); // também grava o modelo usado e o retorno automático
      toast("Marcado como contatado · retorno em 3 dias");
    } else if (!l.template_used && tpl) {
      markTemplateUsed(l, tpl.name);
    }
  }, [settings, templates, setStatus, markTemplateUsed, logWhatsApp, toast, sender]);

  const onNote = useCallback((l: Lead, n: string) => { setNote(l, n); toast("Anotação salva"); }, [setNote, toast]);

  const onFollowUp = useCallback((l: Lead, day: string | null) => {
    setFollowUp(l, day);
    toast(day ? `Retorno marcado para ${day.split("-").reverse().slice(0, 2).join("/")}` : "Retorno concluído");
  }, [setFollowUp, toast]);

  return { templateFor, hrefFor, onWhatsApp, onStatus: setStatus, onNote, onFollowUp };
}
