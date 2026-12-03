-- ---------------------------------------------------------------------------
-- Xelon Market — Admin tools
-- ---------------------------------------------------------------------------
-- Run once in the Supabase SQL editor after supabase/manual-deposits.sql.
-- Safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. Credit or debit a user balance (audited)
-- ---------------------------------------------------------------------------
create or replace function public.admin_adjust_balance(
  p_user_id uuid,
  p_amount numeric,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_previous numeric(14, 2);
  v_new numeric(14, 2);
  v_amount numeric(14, 2) := round(coalesce(p_amount, 0), 2);
begin
  if v_admin is null or not public.is_admin() then
    raise exception 'Access denied.';
  end if;

  if v_amount = 0 then
    raise exception 'Amount must not be zero.';
  end if;

  select balance into v_previous
    from public.profiles
   where id = p_user_id
   for update;

  if v_previous is null then
    raise exception 'User profile not found.';
  end if;

  v_new := round(v_previous + v_amount, 2);

  if v_new < 0 then
    raise exception 'Balance cannot go below zero.';
  end if;

  update public.profiles
     set balance = v_new
   where id = p_user_id;

  insert into public.balance_logs
    (user_id, admin_id, amount, previous_balance, new_balance, reason)
  values
    (p_user_id, v_admin, v_amount, v_previous, v_new,
     coalesce(nullif(btrim(p_reason), ''), 'Manual admin adjustment'));
end;
$$;

revoke all on function public.admin_adjust_balance(uuid, numeric, text) from public, anon;
grant execute on function public.admin_adjust_balance(uuid, numeric, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Grant or revoke admin access (never your own account)
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_user_admin(
  p_user_id uuid,
  p_is_admin boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
begin
  if v_admin is null or not public.is_admin() then
    raise exception 'Access denied.';
  end if;

  if p_user_id = v_admin then
    raise exception 'You cannot change your own admin access.';
  end if;

  update public.profiles
     set is_admin = p_is_admin
   where id = p_user_id;

  if not found then
    raise exception 'User profile not found.';
  end if;
end;
$$;

revoke all on function public.admin_set_user_admin(uuid, boolean) from public, anon;
grant execute on function public.admin_set_user_admin(uuid, boolean) to authenticated;
