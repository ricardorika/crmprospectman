import { useState, type FormEvent } from "react";
import { db } from "../data/supabase";

const PT: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha incorretos.",
  "Email not confirmed": "Este usuário ainda não foi confirmado no Supabase.",
};
const tr = (m: string) => PT[m] ?? m;

// Só entrar: as contas são criadas pelo administrador no painel do Supabase (uso interno da Dinâmica).
export function Login() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const { error } = await db().auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    if (error) setErr(tr(error.message));
  }

  return (
    <div className="center-screen">
      <div className="auth-card">
        <div className="brand"><img src="/favicon.svg" alt="" /><div>CRM <span>ProspectMan</span><small>Dinâmica Sistemas</small></div></div>
        <form onSubmit={submit}>
          <input type="email" placeholder="E-mail" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          <input type="password" placeholder="Senha" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
          <div className="err">{err}</div>
          <button className="btn-brand" disabled={busy}>{busy ? "Aguarde…" : "Entrar"}</button>
        </form>
        <div className="switch">Acesso restrito à equipe da Dinâmica Sistemas.</div>
      </div>
    </div>
  );
}
