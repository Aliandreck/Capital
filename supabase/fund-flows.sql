-- ---------------------------------------------------------------------------
-- Xelon Market — Withdrawal requests & deposit resubmission
-- ---------------------------------------------------------------------------
-- Run once in the Supabase SQL editor after supabase/manual-deposits.sql
-- and supabase/admin-tools.sql. Safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. Withdrawal requests (user submits, admin confirms)
-- ---------------------------------------------------------------------------
create table if not exists public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  -- USD amount to debit from profiles.balance when approved.
  amount numeric(14, 2) not null check (amount > 0),
  phone text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  admin_id uuid references auth.users (id)
);

create index if not exists withdrawal_requests_user_id_created_at_idx
  on public.withdrawal_requests (user_id, created_at desc);

create index if not exists withdrawal_requests_status_created_at_idx
  on public.withdrawal_requests (status, created_at desc);

alter table public.withdrawal_requests enable row level security;

drop policy if exists "Users can request own withdrawals" on public.withdrawal_requests;
create policy "Users can request own withdrawals"
  on public.withdrawal_requests
  for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Users can view own withdrawals" on public.withdrawal_requests;
create policy "Users can view own withdrawals"
  on public.withdrawal_requests
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all withdrawals" on public.withdrawal_requests;
create policy "Admins can view all withdrawals"
  on public.withdrawal_requests
  for select
  to authenticated
  using (public.is_admin());

-- No user update/delete policies: only the decision RPCs change a row.

-- ---------------------------------------------------------------------------
-- 2. Approve (atomic: lock request + profile, check funds, debit, log)
-- ---------------------------------------------------------------------------
create or replace function public.approve_withdrawal(p_withdrawal_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.withdrawal_requests%rowtype;
  v_admin uuid := auth.uid();
  v_previous numeric(14, 2);
  v_new numeric(14, 2);
begin
  if v_admin is null or not public.is_admin() then
    raise exception 'Access denied.';
  end if;

  select * into v_request
    from public.withdrawal_requests
   where id = p_withdrawal_id
   for update;

  if not found then
    raise exception 'Withdrawal not found.';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'Withdrawal already processed.';
  end if;

  select balance into v_previous
    from public.profiles
   where id = v_request.user_id
   for update;

  if v_previous is null then
    raise exception 'User profile not found.';
  end if;

  if v_previous < v_request.amount then
    raise exception 'Insufficient balance for this withdrawal.';
  end if;

  v_new := round(v_previous - v_request.amount, 2);

  update public.profiles
     set balance = v_new
   where id = v_request.user_id;

  insert into public.balance_logs
    (user_id, admin_id, amount, previous_balance, new_balance, reason)
  values
    (v_request.user_id, v_admin, -v_request.amount,
     v_previous, v_new,
     'Withdrawal to ' || v_request.phone);

  update public.withdrawal_requests
     set status = 'approved',
         processed_at = now(),
         admin_id = v_admin
   where id = v_request.id;
end;
$$;

revoke all on function public.approve_withdrawal(uuid) from public, anon;
grant execute on function public.approve_withdrawal(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Reject
-- ---------------------------------------------------------------------------
create or replace function public.reject_withdrawal(
  p_withdrawal_id uuid,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_request public.withdrawal_requests%rowtype;
begin
  if v_admin is null or not public.is_admin() then
    raise exception 'Access denied.';
  end if;

  select * into v_request
    from public.withdrawal_requests
   where id = p_withdrawal_id
   for update;

  if not found then
    raise exception 'Withdrawal not found.';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'Withdrawal already processed.';
  end if;

  update public.withdrawal_requests
     set status = 'rejected',
         rejection_reason = nullif(btrim(coalesce(p_reason, '')), ''),
         processed_at = now(),
         admin_id = v_admin
   where id = v_request.id;
end;
$$;

revoke all on function public.reject_withdrawal(uuid, text) from public, anon;
grant execute on function public.reject_withdrawal(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Resend a rejected manual deposit for review (owner only)
-- ---------------------------------------------------------------------------
create or replace function public.resend_manual_deposit(p_deposit_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_deposit public.manual_deposits%rowtype;
begin
  if v_user is null then
    raise exception 'Sign in to resend this deposit.';
  end if;

  select * into v_deposit
    from public.manual_deposits
   where id = p_deposit_id
   for update;

  if not found then
    raise exception 'Deposit not found.';
  end if;

  if v_deposit.user_id <> v_user then
    raise exception 'Access denied.';
  end if;

  if v_deposit.status <> 'rejected' then
    raise exception 'Only rejected deposits can be resent.';
  end if;

  update public.manual_deposits
     set status = 'pending',
         rejection_reason = null,
         processed_at = null,
         admin_id = null
   where id = v_deposit.id;
end;
$$;

revoke all on function public.resend_manual_deposit(uuid) from public, anon;
grant execute on function public.resend_manual_deposit(uuid) to authenticated;
