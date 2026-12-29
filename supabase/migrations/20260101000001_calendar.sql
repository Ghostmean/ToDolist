alter table public.tasks
  add column if not exists kind text not null default 'task'
    check (kind in ('task', 'meeting', 'debt', 'payment'));

alter table public.tasks
  add column if not exists starts_at timestamptz;

create index if not exists tasks_user_due_kind_idx
  on public.tasks (user_id, due_date, kind)
  where due_date is not null;
