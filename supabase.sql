-- Доски: таблица для синхронизации. Выполни в Supabase → SQL Editor.
create table if not exists public.task_boards (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  device     text,
  updated_at timestamptz not null default now()
);

alter table public.task_boards enable row level security;
grant select, insert, update, delete on table public.task_boards to authenticated;

create policy "task_boards: read own"   on public.task_boards for select to authenticated using ((select auth.uid()) = user_id);
create policy "task_boards: insert own" on public.task_boards for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "task_boards: update own" on public.task_boards for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "task_boards: delete own" on public.task_boards for delete to authenticated using ((select auth.uid()) = user_id);

-- Живые обновления между устройствами
alter table public.task_boards replica identity full;
alter publication supabase_realtime add table public.task_boards;
