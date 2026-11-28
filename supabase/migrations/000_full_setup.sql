-- ---------------------------------------------------------------------------
-- KingLeads — SETUP COMPLETO (arquivo único)
-- Execute este arquivo no SQL Editor do Supabase.
-- Ele inclui: 0001_initial_schema + 0002_harden_auth + 0003_agents + 0004_project_files.
-- Seguro para rodar em banco novo ou em banco que já rodou versões anteriores.
-- ---------------------------------------------------------------------------

-- =========================
-- 0001_initial_schema.sql
-- =========================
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

-- =========================
-- 0002_harden_auth.sql
-- =========================
-- ---------------------------------------------------------------------------
-- KingLeads — migração de endurecimento (execute se você já rodou uma versão
-- antiga de 0001 com acesso público/anon).
--
-- Ela remove registros sem dono (criados antes do login), adiciona `user_id`,
-- troca as policies por RLS baseada em auth.uid() e revoga o acesso do anon.
-- Se você ainda não rodou nenhuma migration, execute apenas 0001.
-- ---------------------------------------------------------------------------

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
    execute format('alter table public.%I add column if not exists user_id uuid', t);

    -- Registros antigos não tinham dono e foram criados sem autenticação.
    execute format('delete from public.%I where user_id is null', t);

    execute format('alter table public.%I alter column user_id set default auth.uid()', t);
    execute format('alter table public.%I alter column user_id set not null', t);

    execute format('alter table public.%I drop constraint if exists %I', t, 'fk_' || t || '_user');
    execute format(
      'alter table public.%I add constraint %I foreign key (user_id) references auth.users(id) on delete cascade',
      t,
      'fk_' || t || '_user'
    );
  end loop;
end $$;

-- Configurações agora são únicas por usuário, não globais.
alter table public.app_settings drop constraint if exists app_settings_pkey;
alter table public.app_settings add primary key (user_id, key);

-- Índices otimizados para as consultas filtradas por usuário.
create index if not exists idx_leads_user_created on public.leads (user_id, created_at);
create index if not exists idx_deals_user_created on public.deals (user_id, created_at);
create index if not exists idx_appointments_user_created on public.appointments (user_id, created_at);
create index if not exists idx_projects_user_created on public.projects (user_id, created_at);
create index if not exists idx_charges_user_created on public.charges (user_id, created_at);
create index if not exists idx_activities_user_created on public.activities (user_id, created_at);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at);
create index if not exists idx_automations_user_created on public.automations (user_id, created_at);
create index if not exists idx_conversations_user_created on public.conversations (user_id, created_at);

-- Revoga qualquer acesso irrestrito concedido antes do login.
revoke all on schema public from anon;
grant usage on schema public to authenticated;

revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;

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
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "kingleads_all" on public.%I', t);
    execute format('drop policy if exists "kingleads_owner" on public.%I', t);
    execute format(
      'create policy "kingleads_owner" on public.%I for all to authenticated ' ||
      'using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t
    );
  end loop;
end $$;

-- =========================
-- 0003_agents.sql
-- =========================
-- ---------------------------------------------------------------------------
-- KingLeads — agentes de IA (multiagente) + integrações
-- ---------------------------------------------------------------------------

create table if not exists public.agents (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_agents_user_created on public.agents (user_id, created_at);

revoke all on public.agents from anon;
grant select, insert, update, delete on public.agents to authenticated;

alter table public.agents enable row level security;

drop policy if exists "kingleads_owner" on public.agents;
create policy "kingleads_owner" on public.agents
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- =========================
-- 0004_project_files.sql
-- =========================
-- Anexos de projetos: bucket privado; os arquivos ficam em
-- `{user_id}/{project_id}/{arquivo}` e só o dono da pasta acessa.
-- Metadados (nome, tamanho, caminho) ficam no jsonb de public.projects.

insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do nothing;

-- 50 MB por arquivo, mesmo limite validado na interface.
update storage.buckets
set file_size_limit = 52428800
where id = 'project-files';

drop policy if exists "project_files_select_own" on storage.objects;
create policy "project_files_select_own" on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "project_files_insert_own" on storage.objects;
create policy "project_files_insert_own" on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "project_files_update_own" on storage.objects;
create policy "project_files_update_own" on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "project_files_delete_own" on storage.objects;
create policy "project_files_delete_own" on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
