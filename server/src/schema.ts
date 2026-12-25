import { pool } from "./db";

/**
 * Схема самодостаточна: приложение больше не зависит от Supabase и его таблиц.
 * Все запросы идут через API, поэтому RLS не нужен — доступ проверяется в API.
 */
const SCHEMA_SQL = `
create table if not exists users (
  id uuid primary key,
  email text not null,
  password_hash text not null,
  display_name text not null default 'Ученик'
    check (char_length(btrim(display_name)) between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists users_email_lower_idx on users (lower(email));

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_idx on sessions (user_id);
create index if not exists sessions_expires_idx on sessions (expires_at);

create table if not exists oge_checklist_progress (
  user_id uuid not null references users (id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 64),
  confidence smallint not null check (confidence in (1, 2, 3)),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table if not exists oge_test_results (
  id text primary key check (char_length(id) between 1 and 64),
  user_id uuid not null references users (id) on delete cascade,
  kind text not null check (kind in ('practice', 'exam')),
  scope text not null default '' check (char_length(scope) <= 128),
  title text not null default '' check (char_length(title) <= 200),
  correct integer not null default 0 check (correct >= 0),
  total integer not null default 0 check (total >= 0),
  points integer check (points is null or points >= 0),
  max_points integer check (max_points is null or max_points >= 0),
  details jsonb not null default '{}'::jsonb
    check (pg_column_size(details) <= 65536),
  created_at timestamptz not null default now()
);

create index if not exists oge_test_results_user_created_idx
  on oge_test_results (user_id, created_at desc);
`;

export async function ensureSchema(): Promise<void> {
  await pool.query(SCHEMA_SQL);
}
