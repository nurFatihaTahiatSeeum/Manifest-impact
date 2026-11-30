create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.user_roles enable row level security;

create policy "Users can read their own roles"
on public.user_roles
for select
to authenticated
using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  )
$$;

create table public.license_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^IMP-[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  status text not null default 'active' check (status in ('active', 'revoked')),
  issued_to uuid,
  issued_email text,
  note text,
  created_by uuid,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

grant select, insert, update on public.license_codes to authenticated;
grant all on public.license_codes to service_role;

alter table public.license_codes enable row level security;

create policy "Admins can view license codes"
on public.license_codes
for select
to authenticated
using (public.has_role(auth.uid(), 'admin'));

create policy "Admins can issue license codes"
on public.license_codes
for insert
to authenticated
with check (public.has_role(auth.uid(), 'admin'));

create policy "Admins can update license codes"
on public.license_codes
for update
to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

insert into public.license_codes (code, note)
values ('IMP-DEMO-2026', 'Original ImpAct demo license')
on conflict (code) do nothing;