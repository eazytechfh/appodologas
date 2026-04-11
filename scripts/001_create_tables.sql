-- =============================================
-- SISTEMA DE GESTÃO DE PODOLOGIA
-- Script de criação das tabelas iniciais
-- =============================================

-- Tabela: usuarios
-- Nota: O Supabase Auth já gerencia autenticação de forma segura.
-- A senha NUNCA deve ser armazenada em texto plano por questões de segurança.
-- O Supabase Auth usa bcrypt para hash de senhas internamente.
-- Esta tabela serve como perfil complementar ao auth.users.
-- O campo "senha" aqui é mantido apenas para fins de estrutura conforme solicitado,
-- mas NÃO armazenará a senha real - isso seria uma falha grave de segurança.
-- Em produção, remova este campo ou use-o apenas como referência.

create table if not exists public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  senha text default '*** gerenciado pelo Supabase Auth ***',
  planos text not null default 'starter' check (planos in ('starter', 'premium')),
  created_at timestamptz default now()
);

-- Habilitar RLS na tabela usuarios
alter table public.usuarios enable row level security;

-- Políticas RLS para usuarios
create policy "usuarios_select_own" on public.usuarios 
  for select using (auth.uid() = id);

create policy "usuarios_insert_own" on public.usuarios 
  for insert with check (auth.uid() = id);

create policy "usuarios_update_own" on public.usuarios 
  for update using (auth.uid() = id);

create policy "usuarios_delete_own" on public.usuarios 
  for delete using (auth.uid() = id);

-- =============================================
-- Tabela: pacientes
-- =============================================

create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  telefone text,
  created_at timestamptz default now()
);

-- Habilitar RLS na tabela pacientes
alter table public.pacientes enable row level security;

-- Políticas RLS para pacientes (cada usuário vê apenas seus próprios pacientes)
create policy "pacientes_select_own" on public.pacientes 
  for select using (auth.uid() = user_id);

create policy "pacientes_insert_own" on public.pacientes 
  for insert with check (auth.uid() = user_id);

create policy "pacientes_update_own" on public.pacientes 
  for update using (auth.uid() = user_id);

create policy "pacientes_delete_own" on public.pacientes 
  for delete using (auth.uid() = user_id);

-- =============================================
-- Trigger: Criar registro em usuarios automaticamente
-- quando um novo usuário se cadastra via Supabase Auth
-- =============================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.usuarios (id, email, senha)
  values (
    new.id,
    new.email,
    '*** gerenciado pelo Supabase Auth ***'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Remover trigger se existir e criar novamente
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
