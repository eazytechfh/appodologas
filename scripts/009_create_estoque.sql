create table if not exists public.estoque (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  quantidade_atual integer not null default 0,
  quantidade_minima integer not null default 0,
  custo_unitario numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.estoque enable row level security;

drop policy if exists "estoque_select_own" on public.estoque;
create policy "estoque_select_own" on public.estoque
  for select using (auth.uid() = user_id);

drop policy if exists "estoque_insert_own" on public.estoque;
create policy "estoque_insert_own" on public.estoque
  for insert with check (auth.uid() = user_id);

drop policy if exists "estoque_update_own" on public.estoque;
create policy "estoque_update_own" on public.estoque
  for update using (auth.uid() = user_id);

drop policy if exists "estoque_delete_own" on public.estoque;
create policy "estoque_delete_own" on public.estoque
  for delete using (auth.uid() = user_id);

create index if not exists idx_estoque_user_id on public.estoque(user_id);
