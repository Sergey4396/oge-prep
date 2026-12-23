-- Подготовка к ОГЭ (обществознание): прогресс чек-листа и результаты тренировок/экзаменов.
-- Объекты с префиксом oge_ не пересекаются с таблицами eng app и familyMoney (fm_*) в общем проекте Supabase.
-- Миграция идемпотентна: повторный запуск безопасен.

-- 1. Отметки чек-листа: одна строка = один пункт кодификатора.
-- confidence: 1 — «Не знаю», 2 — «Знаю, но не твёрдо», 3 — «Знаю твёрдо».
create table if not exists public.oge_checklist_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 32),
  confidence smallint not null check (confidence in (1, 2, 3)),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.oge_checklist_progress enable row level security;

revoke all on table public.oge_checklist_progress from anon;
grant select, insert, update, delete on table public.oge_checklist_progress to authenticated;

drop policy if exists "Users can read own oge checklist progress" on public.oge_checklist_progress;
create policy "Users can read own oge checklist progress"
  on public.oge_checklist_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own oge checklist progress" on public.oge_checklist_progress;
create policy "Users can insert own oge checklist progress"
  on public.oge_checklist_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own oge checklist progress" on public.oge_checklist_progress;
create policy "Users can update own oge checklist progress"
  on public.oge_checklist_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own oge checklist progress" on public.oge_checklist_progress;
create policy "Users can delete own oge checklist progress"
  on public.oge_checklist_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Результаты тренировок и пробных экзаменов.
-- kind: 'practice' — тренировка по разделу или смешанная, 'exam' — пробный экзамен.
-- scope: slug раздела, 'mixed' или id варианта экзамена.
create table if not exists public.oge_test_results (
  id text primary key check (char_length(id) between 1 and 64),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('practice', 'exam')),
  scope text not null default '',
  title text not null default '',
  correct integer not null default 0 check (correct >= 0),
  total integer not null default 0 check (total >= 0),
  points integer check (points is null or points >= 0),
  max_points integer check (max_points is null or max_points >= 0),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists oge_test_results_user_created_idx
  on public.oge_test_results (user_id, created_at desc);

alter table public.oge_test_results enable row level security;

revoke all on table public.oge_test_results from anon;
grant select, insert, update, delete on table public.oge_test_results to authenticated;

drop policy if exists "Users can read own oge test results" on public.oge_test_results;
create policy "Users can read own oge test results"
  on public.oge_test_results for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own oge test results" on public.oge_test_results;
create policy "Users can insert own oge test results"
  on public.oge_test_results for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own oge test results" on public.oge_test_results;
create policy "Users can update own oge test results"
  on public.oge_test_results for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own oge test results" on public.oge_test_results;
create policy "Users can delete own oge test results"
  on public.oge_test_results for delete
  to authenticated
  using ((select auth.uid()) = user_id);
