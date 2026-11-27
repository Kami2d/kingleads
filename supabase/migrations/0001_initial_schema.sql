-- ---------------------------------------------------------------------------
-- KingLeads — schema inicial (Supabase / Postgres)
--
-- Cada entidade é guardada em `data jsonb` para preservar os objetos aninhados
-- usados pela interface (interações, notas, tarefas, mensagens).
--
-- SEGURANÇA:
--   * toda linha pertence a um usuário (`user_id`, preenchido por auth.uid());
--   * RLS limita leitura/escrita ao próprio usuário;
--   * o role `anon` não tem nenhum acesso — só `authenticated` entra;
--   * nenhum registro de demonstração é inserido: o banco começa vazio.
-- ---------------------------------------------------------------------------

create table if not exists public.leads (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.deals (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.charges (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.automations (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Configurações singleton por usuário (perfil, agente, preferências).
create table if not exists public.app_settings (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Indexes -------------------------------------------------------------------
create index if not exists idx_leads_user_created on public.leads (user_id, created_at);
create index if not exists idx_deals_user_created on public.deals (user_id, created_at);
create index if not exists idx_appointments_user_created on public.appointments (user_id, created_at);
create index if not exists idx_projects_user_created on public.projects (user_id, created_at);
create index if not exists idx_charges_user_created on public.charges (user_id, created_at);
create index if not exists idx_activities_user_created on public.activities (user_id, created_at);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at);
create index if not exists idx_automations_user_created on public.automations (user_id, created_at);
create index if not exists idx_conversations_user_created on public.conversations (user_id, created_at);

-- updated_at automático em app_settings ------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_app_settings_updated_at on public.app_settings;
create trigger trg_app_settings_updated_at
before update on public.app_settings
for each row execute function public.set_updated_at();

-- Permissões: somente usuários autenticados --------------------------------
revoke all on schema public from anon;
grant usage on schema public to authenticated;

revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
revoke all on all sequences in schema public from anon;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on functions from anon;

grant select, insert, update, delete on
  public.leads,
  public.deals,
  public.appointments,
  public.projects,
  public.charges,
  public.activities,
  public.notifications,
  public.automations,
  public.conversations,
  public.app_settings
  to authenticated;

grant execute on function public.set_updated_at() to authenticated;

-- Row Level Security --------------------------------------------------------
alter table public.leads enable row level security;
alter table public.deals enable row level security;
alter table public.appointments enable row level security;
alter table public.projects enable row level security;
alter table public.charges enable row level security;
alter table public.activities enable row level security;
alter table public.notifications enable row level security;
alter table public.automations enable row level security;
alter table public.conversations enable row level security;
alter table public.app_settings enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'leads', 'deals', 'appointments', 'projects', 'charges',
    'activities', 'notifications', 'automations', 'conversations',
    'app_settings'
  ]
  loop
    execute format('drop policy if exists "kingleads_all" on public.%I', t);
    execute format('drop policy if exists "kingleads_owner" on public.%I', t);
    execute format(
      'create policy "kingleads_owner" on public.%I for all to authenticated ' ||
      'using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t
    );
  end loop;
end $$;
