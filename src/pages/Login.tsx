import { useState, type FormEvent } from "react";
import { db } from "../data/supabase";

const PT: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha incorretos.",
  "User already registered": "Este e-mail já tem conta. Entre com sua senha.",
  "Email not confirmed": "Confirme seu e-mail pelo link que enviamos e tente de novo.",
  "Password should be at least 6 characters.": "A senha precisa ter pelo menos 6 caracteres.",
};
const tr = (m: string) => PT[m] ?? m;

export function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const auth = db().auth;
    const { data, error } = mode === "in"
      ? await auth.signInWithPassword({ email, password: pw })
      : await auth.signUp({ email, password: pw });
    setBusy(false);
    if (error) return setMsg({ text: tr(error.message), err: true });
    if (mode === "up" && !data.session) setMsg({ text: "Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.", err: false });
  }

  return (
    <div className="center-screen">
      <div className="auth-card">
        <div className="brand"><img src="/favicon.svg" alt="" /><div>Prospecção <span>Criapet</span><small>CRM de canis e gatis</small></div></div>
        <form onSubmit={submit}>
          <input type="email" placeholder="E-mail" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          <input type="password" placeholder="Senha" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} />
          <div className="err" style={msg && !msg.err ? { color: "var(--s-resp)" } : undefined}>{msg?.text}</div>
          <button className="btn-brand" disabled={busy}>{busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Criar conta"}</button>
        </form>
        <div className="switch">
          {mode === "in" ? "Primeira vez? " : "Já tem conta? "}
          <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
            {mode === "in" ? "Criar conta" : "Entrar"}
          </button>
        </div>
      </div>
    </div>
  );
}
