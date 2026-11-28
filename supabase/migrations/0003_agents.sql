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