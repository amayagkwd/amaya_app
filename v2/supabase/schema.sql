-- ============================================================================
-- Tracker v2 schema
-- ----------------------------------------------------------------------------
-- Run once in the Supabase SQL Editor on an empty project.
--
-- Design rules (agreed):
-- * Amounts are stored exactly as the app sends them. The app decides the sign.
--   A balance (bank or cash) or outstanding (card) is the sum of its amounts.
-- * Category is optional on every transaction.
-- * Starting balances and manual balance edits are 'adjustment' rows.
-- * Deleted categories and accounts are flagged with is_deleted, not removed.
--   Hard deletes cascade to their transactions.
-- * balance and outstanding on accounts are kept up to date by a trigger
--   on every transaction insert, update and delete.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- profiles: one row per user (id is the sign-in user id)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null,
  date_of_birth date not null,
  country       text not null default 'India'
);

-- ----------------------------------------------------------------------------
-- accounts: bank accounts, cash and credit cards
-- balance is used for bank and cash accounts.
-- outstanding is used for cards (what is owed).
-- ----------------------------------------------------------------------------
create table public.accounts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  user_name   text not null,
  name        text not null,
  type        text not null check (type in ('bank', 'cash', 'card')),
  billing_day smallint check (billing_day between 1 and 31),
  due_day     smallint check (due_day between 1 and 31),
  balance     numeric(12,2),
  outstanding numeric(12,2),
  is_deleted  boolean not null default false,

  -- Only cards have billing and due days
  constraint accounts_days_only_for_cards
    check (type = 'card' or (billing_day is null and due_day is null)),

  -- Bank and cash have a balance. Cards have an outstanding amount.
  constraint accounts_figure_by_type
    check (
      (type = 'card'     and balance is null     and outstanding is not null)
      or
      (type <> 'card'    and balance is not null and outstanding is null)
    )
);

-- ----------------------------------------------------------------------------
-- categories: income or expense categories. is_deleted hides a category
-- from pickers but keeps it on existing transactions.
-- ----------------------------------------------------------------------------
create table public.categories (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  user_name      text not null,
  name           text not null,
  type           text not null check (type in ('income', 'expense')),
  classification text check (classification in ('need', 'want')),
  is_deleted     boolean not null default false
);

-- ----------------------------------------------------------------------------
-- transactions: every money movement, including transfers, card payments,
-- starting balances and manual balance edits.
-- amount is signed by the app (see the rules at the top of this file).
-- ----------------------------------------------------------------------------
create table public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  user_name   text not null,
  account_id  uuid not null references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  kind        text not null check (kind in ('income', 'expense', 'transfer', 'payment', 'adjustment')),
  amount      numeric(12,2) not null check (amount <> 0),
  occurred_on date not null,
  note        text,
  created_at  timestamptz not null default now()
);

-- Indexes for the usual queries (per user, per account, per date)
create index accounts_user_idx on public.accounts (user_id);
create index categories_user_idx on public.categories (user_id);
create index transactions_user_date_idx on public.transactions (user_id, occurred_on);
create index transactions_account_date_idx on public.transactions (account_id, occurred_on);

-- ----------------------------------------------------------------------------
-- user_settings: one row per user. Follows the user across devices.
-- ----------------------------------------------------------------------------
create table public.user_settings (
  user_id           uuid primary key references public.profiles(id) on delete cascade,
  user_name         text not null,
  budget_enabled    boolean not null default false,
  budget_mode       text check (budget_mode in ('spend', 'keep')),
  budget_amount     numeric(12,2) not null default 0,
  predict_month_end boolean not null default true,
  card_order        text[],
  updated_at        timestamptz not null default now()
);

-- ============================================================================
-- FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Set starting values for a new account
create or replace function public.account_before_insert()
returns trigger
language plpgsql
as $$
begin
  if new.type = 'card' then
    new.balance := null;
    new.outstanding := 0;
  else
    new.balance := 0;
    new.outstanding := null;
  end if;
  return new;
end;
$$;

create trigger accounts_before_insert
  before insert on public.accounts
  for each row execute function public.account_before_insert();

-- An account's type cannot change after it is created
create or replace function public.account_prevent_type_change()
returns trigger
language plpgsql
as $$
begin
  if new.type <> old.type then
    raise exception 'account type cannot be changed';
  end if;
  return new;
end;
$$;

create trigger accounts_prevent_type_change
  before update on public.accounts
  for each row execute function public.account_prevent_type_change();

-- Recalculate balance (bank and cash) or outstanding (card) for one account
create or replace function public.recalculate_account(p_account_id uuid)
returns void
language plpgsql
as $$
begin
  update public.accounts a
  set
    balance = case when a.type = 'card' then null
                   else coalesce((select sum(t.amount) from public.transactions t where t.account_id = a.id), 0) end,
    outstanding = case when a.type = 'card'
                   then coalesce((select sum(t.amount) from public.transactions t where t.account_id = a.id), 0)
                   else null end
  where a.id = p_account_id;
end;
$$;

-- Keep account figures correct on every transaction change
create or replace function public.transactions_after_change()
returns trigger
language plpgsql
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    perform public.recalculate_account(old.account_id);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    perform public.recalculate_account(new.account_id);
  end if;
  return null;
end;
$$;

create trigger transactions_recalculate_accounts
  after insert or update or delete on public.transactions
  for each row execute function public.transactions_after_change();

-- A transaction may only use an account and category owned by the same user
create or replace function public.transactions_check_owner()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.accounts a
    where a.id = new.account_id and a.user_id = new.user_id
  ) then
    raise exception 'account does not belong to this user';
  end if;

  if new.category_id is not null and not exists (
    select 1 from public.categories c
    where c.id = new.category_id and c.user_id = new.user_id
  ) then
    raise exception 'category does not belong to this user';
  end if;

  return new;
end;
$$;

create trigger transactions_before_write
  before insert or update on public.transactions
  for each row execute function public.transactions_check_owner();

-- Keep user_settings.updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY: each user can only see and change their own rows
-- ============================================================================

alter table public.profiles      enable row level security;
alter table public.accounts      enable row level security;
alter table public.categories    enable row level security;
alter table public.transactions  enable row level security;
alter table public.user_settings enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "own accounts" on public.accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own categories" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own transactions" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own settings" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
