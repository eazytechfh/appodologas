create table if not exists public.configuracoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  nome_profissional text,
  nome_consultorio text,
  telefone text,
  mensagem_lembrete text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.configuracoes enable row level security;

drop policy if exists "configuracoes_select_own" on public.configuracoes;
create policy "configuracoes_select_own" on public.configuracoes
  for select using (auth.uid() = user_id);

drop policy if exists "configuracoes_insert_own" on public.configuracoes;
create policy "configuracoes_insert_own" on public.configuracoes
  for insert with check (auth.uid() = user_id);

drop policy if exists "configuracoes_update_own" on public.configuracoes;
create policy "configuracoes_update_own" on public.configuracoes
  for update using (auth.uid() = user_id);
