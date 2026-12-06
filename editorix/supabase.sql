-- Editorix: one row per calendar piece, one row per user for the series. Already applied to the "Family Cal" project.
create table if not exists public.editorix_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now(),
  primary key (user_id, id));
create table if not exists public.editorix_meta (
  user_id uuid primary key references auth.users(id) on delete cascade,
  series jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
alter table public.editorix_items enable row level security;
alter table public.editorix_meta enable row level security;
grant select, insert, update, delete on table public.editorix_items, public.editorix_meta to authenticated;
create policy "editorix_items: own" on public.editorix_items for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "editorix_meta: own" on public.editorix_meta for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter table public.editorix_items replica identity full;
alter table public.editorix_meta replica identity full;
alter publication supabase_realtime add table public.editorix_items, public.editorix_meta;
