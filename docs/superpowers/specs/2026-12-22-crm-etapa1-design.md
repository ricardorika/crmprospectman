# CRM de Prospecção Criapet — Etapa 1: dados na nuvem + menus + dashboard

## Intenção
O site atual (`../site/index.html`) é um HTML único: leads criptografados embutidos, status/anotações/modelos
no `localStorage`. Risco: limpar o navegador ou trocar de máquina perde todo o histórico. A etapa 1 leva tudo
para Supabase, com login, deploy na Vercel, e reorganiza o app em menus com um dashboard, para ficar
profissional e servir de base às próximas etapas (histórico, follow-up, kanban, métricas).

## Objetivos
- Login (e-mail + senha, Supabase Auth); cada usuário só vê os próprios dados (RLS por `owner_id`).
- Dados no Supabase: leads, status por lead, modelos de mensagem.
- Menu lateral com áreas separadas:
  - **Dashboard** (tela inicial): KPIs (total, a contatar, contatados, responderam, interessados, taxa de
    resposta), leads por status, por UF, contatos por dia, desempenho por modelo de mensagem
    (contatados × respostas por modelo — o dado `m` já existe).
  - **Leads**: os cards de hoje — busca, filtros (tipo, UF, status), ordenação, botões WhatsApp com spintax
    e rodízio de modelos, wa.me / WhatsApp Web, marcação automática "contatado", anotação, status.
  - **Mensagens**: editar/criar/excluir modelos, ativar no rodízio, pré-visualização, estatísticas por modelo.
  - **Importar**: CSV (mesmo formato `;` do `Leads CriaPet 238.csv`), deduplicando por @Instagram (ou nome);
    importar backup JSON do site antigo.
  - **Configurações**: link da demonstração, preferências (WhatsApp Web, marcação automática), sair.
- Migração: comando de uma linha para o console do site antigo que baixa o `localStorage` em JSON; o app
  novo importa status, anotações e modelos personalizados.
- `supabase/schema.sql` pronto para colar no SQL Editor; `README` com passo a passo GitHub → Supabase → Vercel.

## Fora de escopo (próximas etapas)
Linha do tempo por lead, follow-up/lembretes, kanban, equipe/atribuição, múltiplos produtos.

## Anti-objetivos
- Perder qualquer status/anotação já feito no site antigo.
- Ficar mais lento ou com mais cliques para disparar uma mensagem do que hoje.
- Dados de leads expostos publicamente (sem RLS, ou embutidos no bundle).

## Abordagens consideradas
- **Vite + React + TypeScript, SPA estática na Vercel, supabase-js direto do browser com RLS** — escolhida:
  sem servidor para manter, deploy trivial, cresce bem para páginas e kanban.
- Next.js: SSR/API routes desnecessários agora; mais complexidade.
- Manter HTML puro + supabase-js por CDN: menor salto, mas trava nas etapas 2–3.

## Decisões (chamadas minhas, corrigíveis)
- App em `crm/` (separado dos arquivos pessoais da pasta), repositório git próprio.
- Tabelas: `leads` (campos do CSV + `owner_id`, `key` único por dono, e o estado atual do contato: status,
  `status_at`, `contacted_at`, modelo usado, anotação — numa tabela só; o histórico da etapa 2 será uma tabela
  de eventos à parte), `templates` (nome, corpo, ativo, ordem), `settings` (demo, preferências).
- Mensagens geradas precisam sair idênticas às do site antigo (mesmo hash/spintax/rodízio), para o lead já
  contatado continuar vendo o mesmo texto.
- `owner_id` em tudo já prepara equipe futura.
- Visual: sidebar escura, conteúdo claro, laranja Criapet (`#e8743b`) como cor de marca, mobile com menu
  recolhível. Gráficos simples em SVG/biblioteca leve.
- Seed: o CSV atual é importado pelo menu Importar (não embutido no código).

## Deixado para quem constrói
Estrutura de componentes, biblioteca de gráficos, roteamento (react-router), detalhes de layout.
