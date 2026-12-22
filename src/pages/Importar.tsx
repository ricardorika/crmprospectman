import { useState, type ChangeEvent } from "react";
import { Copy, FileSpreadsheet, History } from "lucide-react";
import { ALL, useData } from "../data/DataProvider";
import { useToast } from "../components/Toast";
import * as api from "../data/api";
import { csvStatus, parseCSV, rowToLead } from "../lib/csv";
import { LEGACY_CONSOLE_SNIPPET, parseLegacyBackup } from "../lib/legacy";
import { DEFAULT_TEMPLATES } from "../lib/messages";
import { legacyToPatches, type LeadPatch } from "../lib/importing";
import type { LeadInput, Status } from "../lib/types";

type Result = { text: string; err?: boolean } | null;

export function Importar() {
  const { leads: allLeads, templates: allTemplates, companies, companyId, companyById, reload } = useData();
  const [target, setTarget] = useState(() => (companyId !== ALL ? companyId : companies[0]?.id ?? ""));
  const company = companyById(target);
  const leads = allLeads.filter((l) => l.company_id === target);
  const templates = allTemplates.filter((t) => t.company_id === target);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [csvRes, setCsvRes] = useState<Result>(null);
  const [legRes, setLegRes] = useState<Result>(null);

  async function onCSV(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || !target) return;
    setBusy(true); setCsvRes(null);
    try {
      const rows = parseCSV(await f.text());
      if (!rows.length || !("Nome" in rows[0])) throw new Error("csv");
      const items: { lead: LeadInput; status: Status | null }[] = [];
      for (const r of rows) { const lead = rowToLead(r); if (lead) items.push({ lead, status: csvStatus(r) }); }
      const { inserted, updated } = await api.upsertLeads(items.map((i) => i.lead), target, new Set(leads.map((l) => l.key)));
      // Status column from the CSV only fills leads that are still "novo".
      const withStatus = new Map(items.filter((i) => i.status && i.status !== "novo").map((i) => [i.lead.key, i.status!]));
      let statusApplied = 0;
      if (withStatus.size) {
        const fresh = (await api.fetchAll()).leads.filter((l) => l.company_id === target);
        const patches: LeadPatch[] = fresh
          .filter((l) => l.status === "novo" && withStatus.has(l.key))
          .map((l) => ({ id: l.id, status: withStatus.get(l.key)! })); // no real date in the CSV: dates stay empty
        await api.applyPatches(patches);
        statusApplied = patches.length;
      }
      await reload();
      setCsvRes({ text: `${company?.name}: ${inserted} leads novos, ${updated} já existiam (dados atualizados, status mantido)${statusApplied ? `, ${statusApplied} status vindos do CSV` : ""}.` });
      toast("Importação concluída");
    } catch (err) {
      setCsvRes({ text: (err as Error).message === "csv" ? "Não consegui ler esse CSV (precisa ter a coluna Nome)." : (err as Error).message, err: true });
    } finally {
      setBusy(false);
    }
  }

  async function onBackup(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || !target) return;
    setBusy(true); setLegRes(null);
    try {
      const b = parseLegacyBackup(await f.text());
      const fresh = (await api.fetchAll()).leads.filter((l) => l.company_id === target);
      const { patches, unmatched, kept } = legacyToPatches(b.statuses, fresh);
      await api.applyPatches(patches);

      const byName = new Map(templates.map((t) => [t.name, t]));
      const defaults = new Map(DEFAULT_TEMPLATES.map((d) => [d.name, d.body]));
      let pos = Math.max(-1, ...templates.map((t) => t.position));
      // Existing templates are only replaced while still untouched (= default body), so edits made in the CRM survive a re-send.
      await api.upsertTemplatesByName(target, b.templates.filter((t) => byName.has(t.name) && byName.get(t.name)!.body === defaults.get(t.name)));
      await api.upsertTemplatesByName(target, b.templates.filter((t) => !byName.has(t.name)).map((t) => ({ ...t, position: ++pos })));
      if (Object.keys(b.settings).length) await api.saveSettings(b.settings);

      await reload();
      setLegRes({
        text: `${patches.length} status/anotações aplicados, ${kept} já trabalhados no CRM (mantidos), ${unmatched} sem lead correspondente${unmatched ? " (importe o CSV desses leads e envie o backup de novo)" : ""}, ${b.templates.length} modelos.`,
      });
      toast("Backup importado");
    } catch (err) {
      setLegRes({ text: (err as Error).message, err: true });
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(LEGACY_CONSOLE_SNIPPET); toast("Comando copiado"); }
    catch { toast("Não consegui copiar; selecione o texto manualmente", "err"); }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Importar</h1><p>Traga leads de planilhas e o histórico do site antigo. Cada lista vai para uma empresa.</p></div>
        <div className="actions">
          <label className="hint" htmlFor="alvo" style={{ alignSelf: "center" }}>Importar para a empresa:</label>
          <select id="alvo" value={target} onChange={(e) => { setTarget(e.target.value); setCsvRes(null); setLegRes(null); }}>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h2>1. Importar leads (CSV) <span className="muted" style={{ fontWeight: 400 }}>→ {company?.name}</span></h2>
          <p className="hint">Mesmo formato da planilha de leads (ex.: <code>Leads CriaPet 238.csv</code>), separado por <code>;</code> ou <code>,</code>, com a coluna <b>Nome</b>. Leads repetidos na mesma empresa são reconhecidos pelo @ do Instagram (ou pelo nome): os dados são atualizados e o status e as anotações ficam como estão.</p>
          <label className="file-drop" style={{ marginTop: 12 }}>
            <FileSpreadsheet size={28} />
            <span>{busy ? "Importando…" : "Clique para escolher o arquivo .csv"}</span>
            <input type="file" accept=".csv,text/csv" onChange={onCSV} disabled={busy} />
          </label>
          {csvRes && <div className={`result ${csvRes.err ? "err" : ""}`}>{csvRes.text}</div>}
        </div>

        <div className="panel">
          <h2>2. Migrar do site antigo <span className="muted" style={{ fontWeight: 400 }}>→ {company?.name}</span></h2>
          <p className="hint">Traz os status, anotações e modelos que estão salvos no navegador onde você usava o site antigo. Importe o CSV antes. Pode enviar de novo sem medo: leads que você já mexeu no CRM não são alterados.</p>
          <ol className="steps">
            <li>Abra o site antigo nesse navegador e desbloqueie com a senha.</li>
            <li>Aperte <b>F12</b> e vá na aba <b>Console</b>.</li>
            <li>Cole o comando abaixo e aperte Enter. Um arquivo <code>criapet-backup.json</code> será baixado.</li>
            <li>Envie esse arquivo aqui.</li>
          </ol>
          <div className="code-box">
            <pre>{LEGACY_CONSOLE_SNIPPET}</pre>
            <button onClick={copy} title="Copiar"><Copy size={16} /></button>
          </div>
          <p className="hint">Se o Chrome pedir, digite <code>allow pasting</code> no console antes de colar. A senha antiga nunca entra no backup.</p>
          <label className="file-drop" style={{ marginTop: 12 }}>
            <History size={28} />
            <span>{busy ? "Importando…" : "Clique para enviar o criapet-backup.json"}</span>
            <input type="file" accept=".json,application/json" onChange={onBackup} disabled={busy} />
          </label>
          {legRes && <div className={`result ${legRes.err ? "err" : ""}`}>{legRes.text}</div>}
        </div>
      </div>
    </div>
  );
}
