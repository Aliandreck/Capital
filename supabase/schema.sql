-- Xelon Market — Supabase schema (Phase 1)
--
-- Run this in the Supabase SQL editor after creating your project.
-- It creates a profiles table, an auto-provisioning trigger, and RLS
-- policies so a user can only read and update their own profile.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  country text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

-- No insert/delete policies on purpose: profiles are created by the trigger
-- and removed by the auth.users cascade. Users may only read/update their row.

-- ---------------------------------------------------------------------------
-- Live account state (service adapter layer)
-- ---------------------------------------------------------------------------
-- The live AccountService reads these tables client-side through RLS. The
-- demo adapter keeps using localStorage, so nothing here is required for
-- NEXT_PUBLIC_DATA_MODE=demo.

alter table public.profiles
  add column if not exists balance numeric(14, 2) not null default 10000;

create table if not exists public.positions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('buy', 'sell')),
  lots numeric(12, 4) not null check (lots > 0),
  open_price numeric(18, 6) not null,
  opened_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists positions_user_id_opened_at_idx
  on public.positions (user_id, opened_at desc);

create table if not exists public.trade_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('buy', 'sell')),
  lots numeric(12, 4) not null check (lots > 0),
  open_price numeric(18, 6) not null,
  opened_at timestamptz not null,
  close_price numeric(18, 6) not null,
  closed_at timestamptz not null default now(),
  realized_pnl numeric(14, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists trade_history_user_id_closed_at_idx
  on public.trade_history (user_id, closed_at desc);

alter table public.positions enable row level security;
alter table public.trade_history enable row level security;

drop policy if exists "Users can view own positions" on public.positions;
create policy "Users can view own positions"
  on public.positions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own positions" on public.positions;
create policy "Users can insert own positions"
  on public.positions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own positions" on public.positions;
create policy "Users can update own positions"
  on public.positions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own positions" on public.positions;
create policy "Users can delete own positions"
  on public.positions
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can view own trade history" on public.trade_history;
create policy "Users can view own trade history"
  on public.trade_history
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own trade history" on public.trade_history;
create policy "Users can insert own trade history"
  on public.trade_history
  for insert
  to authenticated
  with check (auth.uid() = user_id);
-- Backfill profiles for accounts created before the trigger existed.
-- The balance column default (10000) applies to these rows.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;
