alter table public.agendamentos
add column if not exists lembrete_ativo boolean default false;
