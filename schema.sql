
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'viewer'
    check (role in ('owner', 'admin', 'viewer')),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'blocked')),
  created_at timestamptz not null default now()
);

create table if not exists public.login_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type = 'login_success'),
  user_agent text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('owner', 'admin')
      and status = 'approved'
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'owner'
      and status = 'approved'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, email, full_name, role, status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'viewer',
    'pending'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.login_activity enable row level security;

drop policy if exists "profile_read_self_or_admin"
on public.profiles;

create policy "profile_read_self_or_admin"
on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "admin_update_non_owner_profiles"
on public.profiles;

create policy "admin_update_non_owner_profiles"
on public.profiles
for update to authenticated
using (public.is_admin() and role <> 'owner')
with check (
  public.is_admin()
  and role <> 'owner'
  and (role = 'viewer' or public.is_owner())
);

drop policy if exists "insert_own_login_activity"
on public.login_activity;

create policy "insert_own_login_activity"
on public.login_activity
for insert to authenticated
with check (
  user_id = auth.uid()
  and event_type = 'login_success'
);

drop policy if exists "admin_read_login_activity"
on public.login_activity;

create policy "admin_read_login_activity"
on public.login_activity
for select to authenticated
using (public.is_admin());

-- Protect the main owner profile.
create or replace function public.protect_owner_profile()
returns trigger
language plpgsql
as $$
begin
  if old.role = 'owner' then
    if tg_op = 'DELETE' then
      raise exception 'The main owner cannot be deleted.';
    end if;

    if new.id <> old.id
       or new.role <> 'owner'
       or new.status <> 'approved'
       or new.email <> old.email then
      raise exception 'The main owner account cannot be replaced, demoted or disabled.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_owner_profile_trigger
on public.profiles;

create trigger protect_owner_profile_trigger
before update or delete on public.profiles
for each row execute function public.protect_owner_profile();
