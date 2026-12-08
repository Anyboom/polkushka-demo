-- ============================================================================
-- Полкушка — схема БД (PostgreSQL 14+)
-- Модель повторяет localStorage-версию 1:1 (см. SEED в app.js):
-- item: { type, title, creator, year, genre, total, progress, status,
--         rating(0–5), added, finished, last, fav, notes }
-- Добавлено то, чего нет в localStorage: users, activity_log, goals,
-- share_profiles (снимки публичных профилей), сессии.
-- ============================================================================

create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists citext;     -- регистронезависимый username

-- ---------- справочники ----------
create type media_type as enum ('book', 'series', 'film', 'game');
create type item_status as enum ('todo', 'doing', 'paused', 'done', 'dropped');
create type activity_action as enum
  ('create', 'progress', 'status', 'rating', 'note', 'favorite', 'delete');

-- ---------- пользователи ----------
create table users (
  id            uuid primary key default gen_random_uuid(),
  username      citext unique not null,
  display_name  text not null default 'Читатель',
  password_hash text not null,                       -- argon2id / bcrypt
  settings      jsonb not null default '{}',         -- { theme: 'dark'|'light' }
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  token_hash bytea not null,                        -- хэш токена, не сам токен
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on sessions (user_id);
create index sessions_expiry_idx on sessions (expires_at);

-- ---------- полка ----------
create table items (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(id) on delete cascade,
  type            media_type not null,
  title           text not null,
  creator         text not null default '',          -- автор / создатель / режиссёр / студия
  year            smallint,
  total           numeric(8,1) not null default 0,   -- страниц / серий / минут / часов
  progress        numeric(8,1) not null default 0,
  status          item_status not null default 'todo',
  rating          smallint not null default 0 check (rating between 0 and 5),
  notes           text not null default '',
  favorite        boolean not null default false,
  external_ref    jsonb,                             -- { tmdb: '1396', olid: '…' } для будущих импортов
  added_at        date not null default current_date,
  finished_at     date,
  last_activity_at date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint items_progress_bounds check (total <= 0 or progress between 0 and total),
  constraint items_finished_needs_done check (finished_at is null or status = 'done')
);
create index items_user_status_idx on items (user_id, status);
create index items_user_type_idx   on items (user_id, type);
create index items_user_added_idx  on items (user_id, added_at desc);
create index items_finished_idx    on items (finished_at) where finished_at is not null;
-- одна и та же позиция не дублируется у пользователя
create unique index items_unique_per_user
  on items (user_id, type, lower(title));

-- ---------- жанры (нормализовано; в localStorage была строка) ----------
create table genres (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name    text not null,
  unique (user_id, name)
);

create table item_genres (
  item_id  uuid not null references items(id) on delete cascade,
  genre_id uuid not null references genres(id) on delete cascade,
  primary key (item_id, genre_id)
);

-- ---------- цели года (в localStorage были константы 24/12/30/8) ----------
create table goals (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type    media_type not null,
  year    smallint not null,
  target  smallint not null check (target > 0),
  unique (user_id, type, year)
);

-- ---------- журнал активности (лента «недавно», графики, стрики) ----------
create table activity_log (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references users(id) on delete cascade,
  item_id    uuid references items(id) on delete set null,  -- после удаления записи остаётся
  action     activity_action not null,
  value      jsonb not null default '{}',  -- { delta: 5 } | { from, to } | { rating: 4 }
  created_at timestamptz not null default now()
);
create index activity_user_idx on activity_log (user_id, created_at desc);
create index activity_item_idx on activity_log (item_id, created_at desc);

-- ---------- публичные профили (снимки вместо #p=… ссылки) ----------
create table share_profiles (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users(id) on delete cascade,
  code         text unique not null default replace(gen_random_uuid()::text, '-', ''),
  title        text not null,                       -- «Как представить»: Саша
  include_todo boolean not null default false,
  include_notes boolean not null default false,
  snapshot     jsonb not null,                      -- позиции на момент создания
  created_at   timestamptz not null default now(),
  expires_at   timestamptz                          -- null = бессрочная ссылка
);
create index share_user_idx on share_profiles (user_id);

-- ---------- агрегаты для экрана «Обзор» и «Статистика» ----------
create view v_week_completions as
  select user_id,
         date_trunc('week', finished_at)::date as week_start,
         count(*)::int                         as done
  from items
  where finished_at is not null
  group by user_id, week_start;

create view v_user_totals as
  select user_id,
         count(*)                                                    as total,
         count(*) filter (where status = 'doing')                    as doing,
         count(*) filter (where status = 'todo')                     as todo,
         count(*) filter (where status = 'done')                     as done,
         count(*) filter (where status = 'done'
                             and finished_at >= date_trunc('year', current_date)) as done_year,
         round(avg(rating) filter (where rating > 0), 1)             as avg_rating
  from items
  group by user_id;

-- ---------- обновление updated_at ----------
create or replace function touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger items_touch before update on items
  for each row execute function touch_updated_at();
create trigger users_touch before update on users
  for each row execute function touch_updated_at();
