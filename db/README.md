# База данных «Полкушки»

`schema.sql` — PostgreSQL 14+. Применение: `psql -f db/schema.sql` в пустой базе.

## Состав

| Таблица | Что хранит | Откуда в интерфейсе |
| --- | --- | --- |
| `users` | учётка, отображаемое имя (это поле пишет «Как вас представить»), `settings` (тема) | сайдбар, профиль |
| `sessions` | токены входа (только хэши) | будущая авторизация |
| `items` | позиции полки — поля 1:1 с localStorage | «Библиотека», «Деталь» |
| `genres` + `item_genres` | жанры нормально, «многие ко многим» | колонка «Жанр», список жанров |
| `goals` | цели года по типам (сейчас захардкожены 24/12/30/8) | «Цели года», «Статистика» |
| `activity_log` | что и когда делал пользователь: создал, +5, сменил статус, оценил | лента, стрики, «Лучшее за год» |
| `share_profiles` | снимки публичных профилей вместо `#p=…` ссылки в URL | «Публичный профиль» |
| `v_week_completions`, `v_user_totals` | готовые агрегаты для Обзора | KPI-полоса, график недель |

## Соответствие localStorage → БД

| localStorage (`items`) | Таблица/колонка |
| --- | --- |
| `type` | `items.type` (enum `media_type`) |
| `title`, `creator`, `year` | `items.title`, `items.creator`, `items.year` |
| `genre` (строка) | `genres.name` + `item_genres` |
| `total`, `progress` | `items.total`, `items.progress` (check: `progress ≤ total`) |
| `status` | `items.status` (enum `item_status`) |
| `rating` (0–5) | `items.rating` |
| `added` / `finished` / `last` | `added_at` / `finished_at` / `last_activity_at` |
| `fav`, `notes` | `items.favorite`, `items.notes` |
| ключ `polkushka.share` | `share_profiles` (снимок в `snapshot jsonb`) |
| ключ `polkushka.theme` | `users.settings->'theme'` |

## Инварианты, зашитые в схему

- `items_progress_bounds` — прогресс не выходит за общий объём;
- `items_finished_needs_done` — не бывает «завершено 8 дек.» у позиции в статусе «В работе»;
- `items_unique_per_user` — не добавить «Дюну» второй раз;
- `rating between 0 and 5`, цели положительные.

## Миграция с localStorage

1. Пользователь на клиенте жмёт «Экспорт JSON» (уже есть) → файл с массивом позиций.
2. Сервер принимает `POST /api/import`: вставляет `items`, строки `genre` — в `genres`/`item_genres`, вычисляет `status`/даты как есть; пишет в `activity_log` одну запись `create` на позицию.
3. С этого момента клиент работает с API, localStorage остаётся офлайн-кэшем.

## Если нужен SQLite вместо Postgres

Схема переносится почти без правок: enums → `check`-констрейнты на текст, `jsonb` → `text` с JSON внутри, `citext` → `lower()` в уникальном индексе, `generated always as identity` → `integer primary key`. Оставлена одна база на файл, профиль — один пользователь.

## Почему так

- **`activity_log` вместо «посчитать из items»**: дата завершения уже есть, но лента «недавно завершено», стрики и «вернуться к брошенному» требуют событий, а не только состояний.
- **Снимок в `share_profiles.snapshot`**: публичная страница остаётся честным снимком (как сейчас), но хранится на сервере — ссылка становится короткой (`/p/<code>`) и может обновляться без перегенерации URL.
- **`on delete cascade`** везде от пользователя: удаление аккаунта вычищает всё за одну операцию.
