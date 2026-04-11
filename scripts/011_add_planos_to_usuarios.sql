alter table public.usuarios
  add column if not exists planos text not null default 'starter';

update public.usuarios
set planos = 'starter'
where planos is null or planos not in ('starter', 'premium');

alter table public.usuarios
  drop constraint if exists usuarios_planos_check;

alter table public.usuarios
  add constraint usuarios_planos_check
  check (planos in ('starter', 'premium'));
