-- ---------------------------------------------------------------------------
-- Xelon Market — Manual till deposits & admin approval
-- ---------------------------------------------------------------------------
-- Run once in the Supabase SQL editor (after supabase/schema.sql).
-- Safe to re-run: every statement is idempotent.

-- ---------------------------------------------------------------------------
-- 1. Profiles: email (for the admin list) + admin flag
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists email text;

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- Backfill emails for accounts created before this migration.
update public.profiles p
   set email = u.email
  from auth.users u
 where u.id = p.id
   and p.email is null;

-- Keep the email column filled for future signups.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', null),
    new.email
  )
  on conflict (id) do update
    set email = coalesce(public.profiles.email, excluded.email);
  return new;
end;
$$;

-- Admin check used by RLS policies and the approval RPCs.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Admins can read every profile (needed to show user emails in /admin/deposits).
drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

-- Promote an account to admin after it has signed up at least once:
--   update public.profiles set is_admin = true where email = 'you@example.com';

-- ---------------------------------------------------------------------------
-- 2. Manual deposit requests
-- ---------------------------------------------------------------------------
create table if not exists public.manual_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  amount numeric(12, 2) not null check (amount > 0),
  -- USD amount credited to profiles.balance when approved.
  credit_amount numeric(14, 2) not null check (credit_amount > 0),
  mpesa_receipt text unique not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  admin_id uuid references auth.users (id)
);

create index if not exists manual_deposits_user_id_created_at_idx
  on public.manual_deposits (user_id, created_at desc);

create index if not exists manual_deposits_status_created_at_idx
  on public.manual_deposits (status, created_at desc);

alter table public.manual_deposits enable row level security;

drop policy if exists "Users can submit own manual deposits" on public.manual_deposits;
create policy "Users can submit own manual deposits"
  on public.manual_deposits
  for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Users can view own manual deposits" on public.manual_deposits;
create policy "Users can view own manual deposits"
  on public.manual_deposits
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all manual deposits" on public.manual_deposits;
create policy "Admins can view all manual deposits"
  on public.manual_deposits
  for select
  to authenticated
  using (public.is_admin());

-- No user update/delete policies: only the approval RPCs change a row.

-- ---------------------------------------------------------------------------
-- 3. Balance audit log
-- ---------------------------------------------------------------------------
create table if not exists public.balance_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  admin_id uuid references auth.users (id),
  amount numeric(14, 2) not null,
  previous_balance numeric(14, 2) not null,
  new_balance numeric(14, 2) not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists balance_logs_user_id_created_at_idx
  on public.balance_logs (user_id, created_at desc);

alter table public.balance_logs enable row level security;

drop policy if exists "Admins can view balance logs" on public.balance_logs;
create policy "Admins can view balance logs"
  on public.balance_logs
  for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Approve (atomic: lock deposit + profile, credit, log, mark approved)
-- ---------------------------------------------------------------------------
create or replace function public.approve_manual_deposit(p_deposit_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deposit public.manual_deposits%rowtype;
  v_admin uuid := auth.uid();
  v_previous numeric(14, 2);
  v_new numeric(14, 2);
begin
  if v_admin is null or not public.is_admin() then
    raise exception 'Access denied.';
  end if;

  select * into v_deposit
    from public.manual_deposits
   where id = p_deposit_id
   for update;

  if not found then
    raise exception 'Deposit not found.';
  end if;

  if v_deposit.status <> 'pending' then
    raise exception 'Deposit already processed.';
  end if;

  select balance into v_previous
    from public.profiles
   where id = v_deposit.user_id
   for update;

  if v_previous is null then
    raise exception 'User profile not found.';
  end if;

  v_new := v_previous + v_deposit.credit_amount;

  update public.profiles
     set balance = v_new
   where id = v_deposit.user_id;

  insert into public.balance_logs
    (user_id, admin_id, amount, previous_balance, new_balance, reason)
  values
    (v_deposit.user_id, v_admin, v_deposit.credit_amount,
     v_previous, v_new,
     'Manual till deposit ' || v_deposit.mpesa_receipt);

  update public.manual_deposits
     set status = 'approved',
         processed_at = now(),
         admin_id = v_admin
   where id = v_deposit.id;
end;
$$;

revoke all on function public.approve_manual_deposit(uuid) from public, anon;
grant execute on function public.approve_manual_deposit(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Reject
-- ---------------------------------------------------------------------------
create or replace function public.reject_manual_deposit(
  p_deposit_id uuid,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_deposit public.manual_deposits%rowtype;
begin
  if v_admin is null or not public.is_admin() then
    raise exception 'Access denied.';
  end if;

  select * into v_deposit
    from public.manual_deposits
   where id = p_deposit_id
   for update;

  if not found then
    raise exception 'Deposit not found.';
  end if;

  if v_deposit.status <> 'pending' then
    raise exception 'Deposit already processed.';
  end if;

  update public.manual_deposits
     set status = 'rejected',
         rejection_reason = nullif(btrim(coalesce(p_reason, '')), ''),
         processed_at = now(),
         admin_id = v_admin
   where id = v_deposit.id;
end;
$$;

revoke all on function public.reject_manual_deposit(uuid, text) from public, anon;
grant execute on function public.reject_manual_deposit(uuid, text) to authenticated;
