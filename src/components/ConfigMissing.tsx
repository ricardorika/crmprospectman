export function ConfigMissing() {
  return (
    <div className="center-screen">
      <div className="auth-card config-card">
        <div className="brand"><img src="/favicon.svg" alt="" /><div>Configure o Supabase<small>Falta conectar o banco de dados</small></div></div>
        <ol>
          <li>Crie um projeto em <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a> e rode <code>supabase/schema.sql</code> no SQL Editor.</li>
          <li>Em <b>Project Settings → API</b>, copie a <i>Project URL</i> e a chave <i>anon public</i>.</li>
          <li>Local: crie <code>.env.local</code> com <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> e reinicie <code>npm run dev</code>.</li>
          <li>Vercel: adicione as mesmas variáveis em <b>Settings → Environment Variables</b> e faça um novo deploy.</li>
        </ol>
        <p className="hint">Passo a passo completo no README do projeto.</p>
      </div>
    </div>
  );
}
