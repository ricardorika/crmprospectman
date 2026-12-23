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

-- =====================================================================
-- Empresas (listas separadas: Criapet, Dinâmica Sistemas, …) — dez/2026
-- Pode rodar por cima: dados existentes vão para a empresa "Criapet".
-- =====================================================================

create table if not exists public.companies (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  demo_url   text not null default '',
  position   int not null default 0,
  created_at timestamptz not null default now(),
  unique (owner_id, name),
  unique (id, owner_id)
);

alter table public.leads     add column if not exists company_id uuid;
alter table public.templates add column if not exists company_id uuid;
alter table public.templates add column if not exists tipo text;

-- Dados antigos → empresa "Criapet" de cada dono
insert into public.companies (owner_id, name, demo_url, position)
select o.owner_id, 'Criapet', coalesce(s.demo_url, 'https://demonstracao.criapet.app/'), 0
from (select owner_id from public.leads where company_id is null
      union select owner_id from public.templates where company_id is null) o
left join public.settings s on s.owner_id = o.owner_id
on conflict (owner_id, name) do nothing;

update public.leads l set company_id = c.id
  from public.companies c where l.company_id is null and c.owner_id = l.owner_id and c.name = 'Criapet';
update public.templates t set company_id = c.id
  from public.companies c where t.company_id is null and c.owner_id = t.owner_id and c.name = 'Criapet';

alter table public.leads     alter column company_id set not null;
alter table public.templates alter column company_id set not null;

-- A empresa precisa ser do mesmo dono (chave composta), e lead/modelo são únicos dentro da empresa
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'leads_company_fk') then
    alter table public.leads add constraint leads_company_fk
      foreign key (company_id, owner_id) references public.companies (id, owner_id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'templates_company_fk') then
    alter table public.templates add constraint templates_company_fk
      foreign key (company_id, owner_id) references public.companies (id, owner_id) on delete cascade;
  end if;
  alter table public.leads drop constraint if exists leads_owner_id_key_key;
  if not exists (select 1 from pg_constraint where conname = 'leads_owner_company_key') then
    alter table public.leads add constraint leads_owner_company_key unique (owner_id, company_id, key);
  end if;
  alter table public.templates drop constraint if exists templates_owner_id_name_key;
  if not exists (select 1 from pg_constraint where conname = 'templates_owner_company_name') then
    alter table public.templates add constraint templates_owner_company_name unique (owner_id, company_id, name);
  end if;
end $$;

create index if not exists leads_company_idx on public.leads (company_id);

alter table public.companies enable row level security;
drop policy if exists "own companies" on public.companies;
create policy "own companies" on public.companies for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.companies from anon;
grant select, insert, update, delete on public.companies to authenticated;

-- Marca que as empresas padrão (Criapet, Dinâmica Sistemas) já foram criadas para o usuário
alter table public.settings add column if not exists companies_seeded boolean not null default false;

-- =====================================================================
-- Quem contata (vendedores) — dez/2026
-- Lista de nomes que entram no lugar de {vendedor} nas mensagens. Cada aparelho escolhe o seu.
-- =====================================================================
alter table public.settings add column if not exists senders text[] not null default '{}';

-- =====================================================================
-- Histórico e retornos (follow-up) — dez/2026
-- =====================================================================
alter table public.leads add column if not exists follow_up_at date;
alter table public.leads add column if not exists contacted_by text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'leads_id_owner_key') then
    alter table public.leads add constraint leads_id_owner_key unique (id, owner_id);
  end if;
end $$;

create table if not exists public.lead_events (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users on delete cascade,
  lead_id    uuid not null,
  kind       text not null check (kind in ('whatsapp','status','note','followup')),
  detail     text not null default '',
  vendedor   text not null default '',
  created_at timestamptz not null default now(),
  constraint lead_events_lead_fk foreign key (lead_id, owner_id)
    references public.leads (id, owner_id) on delete cascade
);
create index if not exists lead_events_lead_idx on public.lead_events (lead_id, created_at);
create index if not exists leads_follow_up_idx on public.leads (follow_up_at) where follow_up_at is not null;

alter table public.lead_events enable row level security;
drop policy if exists "own events" on public.lead_events;
create policy "own events" on public.lead_events for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.lead_events from anon;
grant select, insert, update, delete on public.lead_events to authenticated;
