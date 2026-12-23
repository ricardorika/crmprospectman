import { Link } from "react-router-dom";
import { useData } from "../data/DataProvider";

/** "Contatando como": who sends the messages on this device ({vendedor} in the templates). */
export function SenderSelect({ id = "vendedor", onNavigate }: { id?: string; onNavigate?(): void }) {
  const { settings, sender, setSender } = useData();
  if (!settings.senders.length) {
    return <Link to="/configuracoes" onClick={onNavigate} className="sender-empty">Cadastrar quem contata</Link>;
  }
  return (
    <select id={id} value={sender} onChange={(e) => setSender(e.target.value)} aria-label="Quem está contatando">
      {!sender && <option value="">— escolha —</option>}
      {settings.senders.map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );
}
