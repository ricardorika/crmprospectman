# CRM ProspectMan — Dinâmica Sistemas

CRM de prospecção da Dinâmica Sistemas para todos os ramos que a empresa contata (ex.: Criapet para canis e gatis).

App web (React + Vite) com dados no **Supabase** e hospedagem na **Vercel**.
Menus: Dashboard, Leads, Mensagens, Importar e Configurações.

## Colocar no ar (uma vez só)

### 1. Supabase (banco de dados + login)
1. Crie um projeto em <https://supabase.com> (região São Paulo, se possível).
2. Abra **SQL Editor → New query**, cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
3. (Opcional, para uso pessoal) Em **Authentication → Sign In / Providers → Email**, desligue **Confirm email**, para entrar sem confirmar o e-mail.
4. Em **Project Settings → API** (ou **Data API / API Keys**), copie:
   - **Project URL** → `VITE_SUPABASE_URL`
   - chave **anon public** (ou *publishable*) → `VITE_SUPABASE_ANON_KEY`

> A chave anon é pública por natureza: quem protege os dados são as regras de acesso (RLS) criadas pelo `schema.sql`. **Nunca** use a chave `service_role` no app.

### 2. Vercel (hospedagem)
1. Em <https://vercel.com>, **Add New → Project** e importe o repositório do GitHub.
2. Framework: **Vite** (detectado sozinho). Build: `npm run build`. Output: `dist`.
3. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. **Deploy**. Se adicionar as variáveis depois, faça **Redeploy**.
5. No Supabase, em **Authentication → URL Configuration**, coloque a URL da Vercel em **Site URL**.

### 3. Primeiro uso
1. Abra o site, clique em **Criar conta** e entre.
2. **Importar → Importar leads (CSV)**: envie `Leads CriaPet 238.csv`.
3. **Importar → Migrar do site antigo**: siga os passos para trazer status, anotações e modelos.

## Segurança
- **RLS em todas as tabelas**: cada usuário logado só lê e altera as próprias linhas. Visitantes sem login não acessam nada (`revoke ... from anon` no `schema.sql`).
- **Só a chave publishable/anon vai para o app.** A `service_role` / *secret* nunca deve ir para o `.env` nem para a Vercel.
- **Feche o cadastro depois de criar sua conta**: Supabase → **Authentication → Sign In / Providers** → desligue **Allow new users to sign up**. Sem isso, qualquer pessoa com o link consegue criar uma conta (vazia, sem ver seus dados, mas usando seu banco).
- Senha forte: em **Authentication → Policies/Providers → Email**, aumente o tamanho mínimo da senha (ex.: 10).
- O `vercel.json` envia cabeçalhos de segurança (CSP, anti-iframe, `noindex`).
- `.env.local` não vai para o Git (`.gitignore`).

## Rodar no computador
```bash
npm install
cp .env.example .env.local   # preencha as duas variáveis
npm run dev                  # http://localhost:5173
npm test                     # testes das regras (mensagens, CSV, backup, métricas)
```
Sem o Supabase configurado, dá para ver as telas com dados de exemplo em `http://localhost:5173/?preview` (só no `npm run dev`; não existe no site publicado).

## Estrutura
- `src/lib/`: regras puras e testadas (telefones/UF, mensagens com variações e rodízio, CSV, backup antigo, métricas)
- `src/data/`: Supabase (cliente, consultas, `DataProvider`)
- `src/pages/`: Dashboard, Leads, Mensagens, Importar, Configurações, Login
- `supabase/schema.sql`: tabelas `leads`, `templates`, `settings` com RLS por usuário
- `docs/superpowers/`: desenho e plano de cada etapa
