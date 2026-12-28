-- =====================================================================
-- Traço Psi — Schema isolado com prefixo `psico_` (Supabase)
-- Inclui hardening de segurança: RLS estrito, CHECKs e search_path fixo.
-- =====================================================================

create table if not exists public.psico_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.psico_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

alter function public.psico_set_updated_at() set search_path = public;

drop trigger if exists trg_psico_workspaces_updated_at on public.psico_workspaces;
create trigger trg_psico_workspaces_updated_at
  before update on public.psico_workspaces
  for each row
  execute function public.psico_set_updated_at();

alter table public.psico_workspaces enable row level security;

drop policy if exists "psico_select_own" on public.psico_workspaces;
create policy "psico_select_own" on public.psico_workspaces
  for select using (auth.uid() = user_id);

drop policy if exists "psico_insert_own" on public.psico_workspaces;
create policy "psico_insert_own" on public.psico_workspaces
  for insert with check (auth.uid() = user_id);

drop policy if exists "psico_update_own" on public.psico_workspaces;
create policy "psico_update_own" on public.psico_workspaces
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "psico_delete_own" on public.psico_workspaces;
create policy "psico_delete_own" on public.psico_workspaces
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on table public.psico_workspaces to authenticated;

-- Questionário público (insert aberto, select restrito ao admin)
create table if not exists public.psico_questionario_respostas (
  id uuid primary key default gen_random_uuid(),
  nome text check (nome is null or char_length(nome) <= 120),
  dispositivo text check (dispositivo is null or char_length(dispositivo) <= 120),
  cobranca jsonb not null default '[]'::jsonb check (jsonb_typeof(cobranca) = 'array' and jsonb_array_length(cobranca) <= 10 and octet_length(cobranca::text) <= 2048),
  faltas text check (faltas is null or char_length(faltas) <= 200),
  recibos text check (recibos is null or char_length(recibos) <= 200),
  anotacoes text check (anotacoes is null or char_length(anotacoes) <= 300),
  agenda jsonb not null default '[]'::jsonb check (jsonb_typeof(agenda) = 'array' and jsonb_array_length(agenda) <= 10 and octet_length(agenda::text) <= 2048),
  maior_dor text check (maior_dor is null or char_length(maior_dor) <= 2000),
  created_at timestamptz not null default now()
);

alter table public.psico_questionario_respostas enable row level security;

drop policy if exists "psico_questionario_insert_public" on public.psico_questionario_respostas;
create policy "psico_questionario_insert_public"
  on public.psico_questionario_respostas
  for insert to anon, authenticated with check (true);

drop policy if exists "psico_questionario_select_auth" on public.psico_questionario_respostas;
drop policy if exists "psico_questionario_select_admin" on public.psico_questionario_respostas;
create policy "psico_questionario_select_admin"
  on public.psico_questionario_respostas
  for select to authenticated
  using (auth.uid() = '778059e9-d2a3-4811-8ea0-bad8629ee30f'::uuid);

grant insert on table public.psico_questionario_respostas to anon, authenticated;
grant select on table public.psico_questionario_respostas to authenticated;
