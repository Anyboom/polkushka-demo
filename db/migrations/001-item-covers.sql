-- 001 — обложки позиций
-- Картинки живут в файловом/объектном хранилище, в БД — только ссылка/хэш и происхождение.
--
-- Два режима обложки:
--   cover_src = 'upload'  — файл или вставленный URL, скачанный сервером в дедуп-хранилище:
--                           ключ covers/shared/{sha256}/w200.webp, в items.cover_hash лежит хэш
--   cover_src = 'external' — чистый hotlink: cover_url = произвольный URL источника,
--                           клиент рисует <img> с фолбэком на рисованные обложки
--
alter table items
  add column cover_url   text,          -- external: любой URL; upload: CDN-ссылка из хранилища
  add column cover_hash  text,          -- upload: sha256 содержимого (дедуп, ключ в хранилище)
  add column cover_src   text not null default 'none'
    check (cover_src in ('none', 'upload', 'external', 'openlibrary', 'tmdb', 'rawg', 'custom'));

-- у upload-обложки обязан быть хэш; у external — ссылка; у none — ничего
alter table items
  add constraint items_cover_parity
  check (
    (cover_src = 'upload'   and cover_hash is not null) or
    (cover_src = 'external' and cover_url  is not null and cover_url like 'https://%') or
    (cover_src = 'none'     and cover_url is null and cover_hash is null) or
    (cover_src in ('openlibrary', 'tmdb', 'rawg') and cover_hash is not null)
  );

create index items_cover_idx on items (user_id) where cover_src <> 'none';

-- (опционально) реестр уникальных обложек для воркера очистки и статистики
create table cover_files (
  hash       text primary key,              -- sha256 содержимого
  width      smallint not null,
  height     smallint not null,
  bytes      integer  not null,
  mime       text not null default 'image/webp',
  ref_count  integer not null default 0,    -- сколько items ссылаются; 0 → кандидат на удаление
  created_at timestamptz not null default now()
);
