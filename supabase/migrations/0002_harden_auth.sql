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
