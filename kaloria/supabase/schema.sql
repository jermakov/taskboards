-- =====================================================================
-- Kaloria · схема Supabase (общий проект «Family Cal», таблицы с префиксом kaloria_)
-- Запусти целиком в Supabase → SQL Editor → New query → Run.
-- Скрипт можно запускать повторно: он ничего не ломает.
-- =====================================================================

-- ---------- Настройки пользователя ----------
create table if not exists public.kaloria_settings (
  user_id        uuid primary key references auth.users on delete cascade,
  kcal_limit     int     not null default 2200,
  protein_g      int     not null default 150,
  fat_g          int     not null default 75,
  carbs_g        int     not null default 250,
  activity_pct   int     not null default 60 check (activity_pct between 0 and 100),
  steps_goal     int     not null default 10000,
  shortcut_name  text    not null default 'Kaloria Sync',
  updated_at     timestamptz not null default now()
);

-- ---------- Продукты (значения на 100 г) ----------
-- owner = null  → общая стартовая база (seed)
-- owner = user  → свои продукты и кэш из Open Food Facts
create table if not exists public.kaloria_foods (
  id            bigint generated always as identity primary key,
  owner         uuid references auth.users on delete cascade,
  name          text    not null,
  brand         text,
  barcode       text,
  kcal          numeric not null check (kcal >= 0),
  protein       numeric not null default 0,
  fat           numeric not null default 0,
  carbs         numeric not null default 0,
  serving_g     numeric,
  serving_label text,
  source        text    not null default 'user' check (source in ('seed','off','user')),
  created_at    timestamptz not null default now()
);
create unique index if not exists kaloria_foods_owner_barcode on public.kaloria_foods (owner, barcode) where barcode is not null;
create index if not exists kaloria_foods_name_lower on public.kaloria_foods (lower(name));

-- ---------- Избранное ----------
create table if not exists public.kaloria_favorites (
  user_id  uuid   not null references auth.users on delete cascade,
  food_id  bigint not null references public.kaloria_foods on delete cascade,
  primary key (user_id, food_id)
);

-- ---------- Записи дневника ----------
create table if not exists public.kaloria_entries (
  id         bigint generated always as identity primary key,
  user_id    uuid    not null references auth.users on delete cascade,
  day        date    not null,
  meal       text    not null check (meal in ('breakfast','lunch','dinner','snack')),
  food_id    bigint  references public.kaloria_foods on delete set null,
  name       text    not null,           -- снимок названия на момент записи
  grams      numeric not null check (grams > 0),
  kcal       numeric not null,           -- итог за порцию
  protein    numeric not null default 0,
  fat        numeric not null default 0,
  carbs      numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists kaloria_entries_user_day on public.kaloria_entries (user_id, day);

-- ---------- Активность из Apple Health ----------
create table if not exists public.kaloria_activity (
  user_id     uuid    not null references auth.users on delete cascade,
  day         date    not null,
  active_kcal numeric not null default 0,
  steps       int,
  source      text    not null default 'apple_health',
  updated_at  timestamptz not null default now(),
  primary key (user_id, day)
);

-- ---------- Вес ----------
create table if not exists public.kaloria_weights (
  user_id uuid    not null references auth.users on delete cascade,
  day     date    not null,
  kg      numeric not null check (kg > 20 and kg < 400),
  primary key (user_id, day)
);

-- ---------- Токены для «Команд» iOS ----------
create table if not exists public.kaloria_tokens (
  token      text primary key,
  user_id    uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);


-- ---------- Интервальное голодание ----------
alter table public.kaloria_settings add column if not exists fast_target int not null default 16 check (fast_target between 10 and 23);
create table if not exists public.kaloria_fasts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users on delete cascade,
  started_at timestamptz not null,
  ended_at   timestamptz,
  target_h   int not null check (target_h between 10 and 23),
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);
create unique index if not exists kaloria_fasts_one_open on public.kaloria_fasts (user_id) where ended_at is null;
create index if not exists kaloria_fasts_user_started on public.kaloria_fasts (user_id, started_at desc);

-- ---------- Пометка «оценка» для пропущенных калорий ----------
alter table public.kaloria_entries add column if not exists est boolean not null default false;

-- =====================================================================
-- RLS: каждый видит только своё
-- =====================================================================
alter table public.kaloria_settings       enable row level security;
alter table public.kaloria_foods          enable row level security;
alter table public.kaloria_favorites      enable row level security;
alter table public.kaloria_entries        enable row level security;
alter table public.kaloria_activity enable row level security;
alter table public.kaloria_weights        enable row level security;
alter table public.kaloria_tokens  enable row level security;
alter table public.kaloria_fasts          enable row level security;

do $$
declare t text;
begin
  foreach t in array array['kaloria_settings','kaloria_favorites','kaloria_entries','kaloria_activity','kaloria_weights','kaloria_tokens','kaloria_fasts'] loop
    execute format('drop policy if exists kaloria_own on public.%I', t);
    execute format(
      'create policy kaloria_own on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

drop policy if exists kaloria_foods_read on public.kaloria_foods;
drop policy if exists kaloria_foods_write on public.kaloria_foods;
create policy kaloria_foods_read on public.kaloria_foods for select to authenticated
  using (owner is null or owner = (select auth.uid()));
create policy kaloria_foods_write on public.kaloria_foods for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

-- =====================================================================
-- Приём данных из «Команд» iOS (без логина, по секретному токену)
-- POST /rest/v1/rpc/kaloria_ingest_activity
-- {"p_token":"…","p_day":"2026-12-03","p_active_kcal":540,"p_steps":8420}
-- =====================================================================
drop function if exists public.kaloria_ingest_activity(text, date, numeric, int);
create or replace function public.kaloria_ingest_activity(
  p_token text, p_day date, p_active_kcal numeric default null, p_steps int default null,
  p_weight_kg numeric default null, p_weight_day date default null
) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid; wday date;
begin
  select user_id into uid from public.kaloria_tokens where token = p_token;
  if uid is null then raise exception 'invalid token' using errcode = '28000'; end if;
  if p_day < current_date - 7 or p_day > current_date + 1 then raise exception 'day out of range'; end if;
  if p_active_kcal is not null or p_steps is not null then
    insert into public.kaloria_activity (user_id, day, active_kcal, steps, updated_at)
    values (uid, p_day, greatest(coalesce(p_active_kcal, 0), 0), p_steps, now())
    on conflict (user_id, day) do update
      -- за день значения только растут: пустое чтение (iPhone заблокирован) не затирает реальные данные
      set active_kcal = greatest(public.kaloria_activity.active_kcal, excluded.active_kcal),
          steps       = greatest(coalesce(public.kaloria_activity.steps, 0), coalesce(excluded.steps, 0)),
          updated_at  = now();
  end if;
  if p_weight_kg is not null and p_weight_kg > 20 and p_weight_kg < 400 then
    wday := coalesce(p_weight_day, p_day);
    if wday between current_date - 30 and current_date + 1 then
      insert into public.kaloria_weights (user_id, day, kg) values (uid, wday, round(p_weight_kg, 1))
      on conflict (user_id, day) do update set kg = excluded.kg;
    end if;
  end if;
  return 'ok';
end $$;

revoke all on function public.kaloria_ingest_activity(text, date, numeric, int, numeric, date) from public;
grant execute on function public.kaloria_ingest_activity(text, date, numeric, int, numeric, date) to anon, authenticated;

-- ---------- права для API (общий проект Family Cal) ----------
grant select, insert, update, delete on public.kaloria_settings, public.kaloria_foods, public.kaloria_favorites, public.kaloria_entries,
  public.kaloria_activity, public.kaloria_weights, public.kaloria_tokens, public.kaloria_fasts to authenticated;

-- 1.5.0: automatic evening fasting
alter table public.kaloria_fasts add column if not exists auto boolean not null default false;
alter table public.kaloria_settings add column if not exists fast_auto boolean not null default true;

-- 1.8.0: editable auto-fast start time
alter table public.kaloria_settings add column if not exists fast_auto_time text not null default '21:00';

-- 1.9.0: Whoop OAuth tokens (no RLS policies: only the kaloria-whoop function reads them)
create table if not exists public.kaloria_whoop (
  user_id uuid primary key references auth.users(id) on delete cascade,
  access_token text, refresh_token text, expires_at timestamptz,
  state text, state_at timestamptz,
  connected boolean not null default false, synced_at timestamptz, last_error text,
  updated_at timestamptz not null default now()
);
alter table public.kaloria_whoop enable row level security;

-- 1.10.0: Whoop workouts; service_role grants
grant select, insert, update, delete on public.kaloria_whoop to service_role;
grant select, insert, update on public.kaloria_metrics to service_role;
create table if not exists public.kaloria_workouts (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null, day date not null, sport text, started_at timestamptz,
  minutes numeric, strain numeric, kcal numeric, avg_hr numeric,
  primary key (user_id, id)
);
alter table public.kaloria_workouts enable row level security;
create policy kaloria_workouts_own on public.kaloria_workouts for select to authenticated using (user_id = (select auth.uid()));
grant select on public.kaloria_workouts to authenticated;
grant select, insert, update, delete on public.kaloria_workouts to service_role;

-- 1.14.0: цель активных калорий
alter table public.kaloria_settings add column if not exists active_goal int not null default 400;

-- 1.16.0 (2026-12-17): Утро и зал — строки по дням вместо одного JSON.
-- Миграция kaloria_morning_rows: таблицы kaloria_morning_days (user_id, day, morning, morning_ts, gym, gym_ts)
-- и kaloria_morning_profile (user_id, data, ts); RPC kaloria_morning_get() / kaloria_morning_put(p_state jsonb)
-- принимают правку дня, только если её ts новее сохранённой. Триггер kaloria_morning_split разбирает записи
-- старых версий приложений в те же строки; kaloria_morning держится в актуальном виде для них.
-- Резервная копия до миграции: kaloria_morning_backup_20261217.
