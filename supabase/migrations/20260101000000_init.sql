create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  currency text not null default 'RUB' check (currency = 'RUB'),
  initial_balance numeric(14, 2) not null default 0,
  color text not null default '#22c55e',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index accounts_user_id_idx on public.accounts (user_id);
create unique index accounts_one_default_idx on public.accounts (user_id) where is_default;

create trigger accounts_updated_at before update on public.accounts
  for each row execute function public.set_updated_at();

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  icon text not null default 'circle',
  color text not null default '#64748b',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, type, name)
);

create index categories_user_id_idx on public.categories (user_id);

create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14, 2) not null check (amount > 0),
  occurred_on date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index transactions_account_idx on public.transactions (account_id);
create index transactions_category_idx on public.transactions (category_id);

create trigger transactions_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

create or replace function public.validate_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cat_type text;
  acc_exists boolean;
begin
  select t.type into cat_type
  from public.categories as t
  where t.id = new.category_id and t.user_id = new.user_id;

  if cat_type is null then
    raise exception 'Category does not belong to user';
  end if;

  if cat_type <> new.type then
    raise exception 'Transaction type must match category type';
  end if;

  select exists (
    select 1 from public.accounts as a
    where a.id = new.account_id and a.user_id = new.user_id
  ) into acc_exists;

  if not acc_exists then
    raise exception 'Account does not belong to user';
  end if;

  return new;
end;
$$;

create trigger transactions_validate before insert or update on public.transactions
  for each row execute function public.validate_transaction();

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  limit_amount numeric(14, 2) not null check (limit_amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index budgets_user_month_idx on public.budgets (user_id, month desc);
create unique index budgets_unique_idx
  on public.budgets (user_id, coalesce(category_id, '00000000-0000-0000-0000-000000000000'::uuid), month);

create trigger budgets_updated_at before update on public.budgets
  for each row execute function public.set_updated_at();

create or replace function public.validate_budget()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cat_type text;
begin
  if new.category_id is null then
    return new;
  end if;

  select c.type into cat_type
  from public.categories as c
  where c.id = new.category_id and c.user_id = new.user_id;

  if cat_type is distinct from 'expense' then
    raise exception 'Budget category must be an expense category of the same user';
  end if;

  return new;
end;
$$;

create trigger budgets_validate before insert or update on public.budgets
  for each row execute function public.validate_budget();

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  recurrence text not null default 'none' check (recurrence in ('none', 'daily', 'weekly', 'monthly')),
  type text not null default 'task' check (type in ('debt', 'income', 'task', 'meeting')),
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_status_idx on public.tasks (user_id, status, due_date);
create index tasks_user_due_idx on public.tasks (user_id, due_date) where due_date is not null;

create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  is_done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subtasks_task_idx on public.subtasks (task_id);

create trigger subtasks_updated_at before update on public.subtasks
  for each row execute function public.set_updated_at();

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;

create policy "accounts_select_own" on public.accounts for select to authenticated using (auth.uid() = user_id);
create policy "accounts_insert_own" on public.accounts for insert to authenticated with check (auth.uid() = user_id);
create policy "accounts_update_own" on public.accounts for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "accounts_delete_own" on public.accounts for delete to authenticated using (auth.uid() = user_id);

create policy "categories_select_own" on public.categories for select to authenticated using (auth.uid() = user_id);
create policy "categories_insert_own" on public.categories for insert to authenticated with check (auth.uid() = user_id);
create policy "categories_update_own" on public.categories for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "categories_delete_own" on public.categories for delete to authenticated using (auth.uid() = user_id);

create policy "transactions_select_own" on public.transactions for select to authenticated using (auth.uid() = user_id);
create policy "transactions_insert_own" on public.transactions for insert to authenticated with check (auth.uid() = user_id);
create policy "transactions_update_own" on public.transactions for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "transactions_delete_own" on public.transactions for delete to authenticated using (auth.uid() = user_id);

create policy "budgets_select_own" on public.budgets for select to authenticated using (auth.uid() = user_id);
create policy "budgets_insert_own" on public.budgets for insert to authenticated with check (auth.uid() = user_id);
create policy "budgets_update_own" on public.budgets for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "budgets_delete_own" on public.budgets for delete to authenticated using (auth.uid() = user_id);

create policy "tasks_select_own" on public.tasks for select to authenticated using (auth.uid() = user_id);
create policy "tasks_insert_own" on public.tasks for insert to authenticated with check (auth.uid() = user_id);
create policy "tasks_update_own" on public.tasks for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks_delete_own" on public.tasks for delete to authenticated using (auth.uid() = user_id);

create policy "subtasks_select_own" on public.subtasks for select to authenticated using (auth.uid() = user_id);
create policy "subtasks_insert_own" on public.subtasks for insert to authenticated with check (auth.uid() = user_id);
create policy "subtasks_update_own" on public.subtasks for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "subtasks_delete_own" on public.subtasks for delete to authenticated using (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.accounts (user_id, name, color, is_default)
  values (new.id, 'Наличные', '#22c55e', true);

  insert into public.categories (user_id, name, type, icon, color) values
    (new.id, 'Зарплата', 'income', 'briefcase', '#22c55e'),
    (new.id, 'Подработка', 'income', 'laptop', '#10b981'),
    (new.id, 'Прочие доходы', 'income', 'plus', '#84cc16'),
    (new.id, 'Продукты', 'expense', 'shopping-cart', '#ef4444'),
    (new.id, 'Транспорт', 'expense', 'bus', '#f97316'),
    (new.id, 'Жильё', 'expense', 'home', '#f59e0b'),
    (new.id, 'Здоровье', 'expense', 'heart-pulse', '#ec4899'),
    (new.id, 'Покупки', 'expense', 'shopping-bag', '#8b5cf6'),
    (new.id, 'Развлечения', 'expense', 'gamepad', '#06b6d4'),
    (new.id, 'Прочие расходы', 'expense', 'circle', '#64748b');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
