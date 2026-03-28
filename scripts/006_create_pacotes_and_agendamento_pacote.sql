create table if not exists public.pacotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  nome text,
  total_sessoes integer not null,
  sessoes_utilizadas integer default 0,
  valor_total numeric,
  created_at timestamptz default now()
);

alter table public.pacotes enable row level security;

drop policy if exists "pacotes_select_own" on public.pacotes;
create policy "pacotes_select_own"
  on public.pacotes
  for select
  using (auth.uid() = user_id);

drop policy if exists "pacotes_insert_own" on public.pacotes;
create policy "pacotes_insert_own"
  on public.pacotes
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "pacotes_update_own" on public.pacotes;
create policy "pacotes_update_own"
  on public.pacotes
  for update
  using (auth.uid() = user_id);

drop policy if exists "pacotes_delete_own" on public.pacotes;
create policy "pacotes_delete_own"
  on public.pacotes
  for delete
  using (auth.uid() = user_id);

create index if not exists idx_pacotes_user_id on public.pacotes(user_id);
create index if not exists idx_pacotes_paciente_id on public.pacotes(paciente_id);

alter table public.agendamentos
add column if not exists pacote_id uuid references public.pacotes(id) on delete set null;
