-- CRM Criapet — cole este arquivo inteiro no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem problema (idempotente).

create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users on delete cascade,
  key           text not null,
  nome          text not null,
  instagram     text not null default '',
  tipo          text not null default '',
  racas         text not null default '',
  local         text not null default '',
  whatsapp      text not null default '',
  seguidores    text not null default '',
  fonte         text not null default '',
  observacoes   text not null default '',
  status        text not null default 'novo'
                check (status in ('novo','contatado','respondeu','interessado','sem interesse')),
  status_at     timestamptz,
  contacted_at  timestamptz,
  template_used text,
  note          text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (owner_id, key)
);

create table if not exists public.templates (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  body       text not null default '',
  active     boolean not null default true,
  position   int not null default 0,
  created_at timestamptz not null default now(),
  unique (owner_id, name)
);

create table if not exists public.settings (
  owner_id         uuid primary key default auth.uid() references auth.users on delete cascade,
  demo_url         text not null default 'https://demonstracao.criapet.app/',
  use_web          boolean not null default false,
  auto_mark        boolean not null default true,
  auto_rotate      boolean not null default true,
  current_template text
);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists leads_touch on public.leads;
create trigger leads_touch before update on public.leads
  for each row execute function public.touch_updated_at();

alter table public.leads     enable row level security;
alter table public.templates enable row level security;
alter table public.settings  enable row level security;

drop policy if exists "own leads" on public.leads;
create policy "own leads" on public.leads for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists "own templates" on public.templates;
create policy "own templates" on public.templates for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists "own settings" on public.settings;
create policy "own settings" on public.settings for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Segurança: só usuários logados acessam as tabelas (cada um só as próprias linhas, pelas regras acima).
-- Visitantes anônimos (sem login) não conseguem nem consultar.
revoke all on public.leads, public.templates, public.settings from anon;
grant select, insert, update, delete on public.leads, public.templates, public.settings to authenticated;
revoke execute on function public.touch_updated_at() from anon, authenticated, public;
alter function public.touch_updated_at() set search_path = '';
