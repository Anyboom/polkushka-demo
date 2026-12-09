/* Полкушка — трекер книг, сериалов, фильмов и игр.
   Данные: реальные названия как примеры; всё считается из строк (console.assert внизу). */
'use strict';

/* ---------- утилиты ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NF = (o) => new Intl.NumberFormat('ru', o);
const fInt = (v) => NF({ maximumFractionDigits: 0 }).format(v);
const fDec = (v) => NF({ minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
const TODAY = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const todayIso = iso(TODAY);
const parse = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const shortDate = (s) => new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short' }).format(parse(s));
const daysAgo = (s) => { const d = Math.round((TODAY - parse(s)) / 86400000); return d <= 0 ? 'сегодня' : d === 1 ? 'вчера' : d < 7 ? `${d} дн. назад` : shortDate(s); };
const monday = (d) => { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); x.setHours(0, 0, 0, 0); return x; };

const TYPES = {
  book:   { one: 'Книга',   many: 'Книги',   unit: 'стр.', creator: 'Автор',    goal: 24 },
  series: { one: 'Сериал',  many: 'Сериалы', unit: 'сер.', creator: 'Создатель', goal: 12 },
  film:   { one: 'Фильм',   many: 'Фильмы',  unit: 'мин',  creator: 'Режиссёр', goal: 30 },
  game:   { one: 'Игра',    many: 'Игры',    unit: 'ч',    creator: 'Студия',   goal: 8 },
};
const STATUS = {
  todo:    { label: 'Запланировано', pill: '' },
  doing:   { label: 'В работе',      pill: 'acc' },
  paused:  { label: 'На паузе',      pill: 'warn' },
  done:    { label: 'Завершено',     pill: 'pos' },
  dropped: { label: 'Брошено',       pill: 'neg' },
};

const ICONS = {
  menu: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 4.5h12M2 8h12M2 11.5h12"/></svg>',
  search: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="m13.5 13.5-3-3"/></svg>',
  shield: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M8 1.5 13.5 3v4.6c0 3.2-2.3 5.6-5.5 6.9C4.8 13.2 2.5 10.8 2.5 7.6V3z"/><path d="m5.6 7.8 1.7 1.7 3.1-3.4" stroke-linecap="round"/></svg>',
  friends: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="6" cy="5.4" r="2.3"/><path d="M1.8 13.3c.6-2.2 2.2-3.3 4.2-3.3s3.6 1.1 4.2 3.3"/><circle cx="11.6" cy="6.4" r="1.9"/><path d="M11 10.1c1.8.2 2.9 1.2 3.3 3.1"/></svg>',
  x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="m3.5 3.5 9 9M12.5 3.5l-9 9"/></svg>',
  plus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>',
  star: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/></svg>',
  starFill: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/></svg>',
  back: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"/></svg>',
  share: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="8" r="1.8"/><circle cx="12" cy="3.5" r="1.8"/><circle cx="12" cy="12.5" r="1.8"/><path d="M5.7 7.1l4.6-2.7M5.7 8.9l4.6 2.7"/></svg>',
  sun: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.2v1.4M8 13.4v1.4M1.2 8h1.4M13.4 8h1.4M3.2 3.2l1 1M11.8 11.8l1 1M12.8 3.2l-1 1M4.2 11.8l-1 1"/></svg>',
  moon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 9.5A6 6 0 1 1 6.5 2.5a4.8 4.8 0 0 0 7 7z"/></svg>',
  trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2.5 4h11M5.5 4V2.8c0-.4.3-.8.8-.8h3.4c.5 0 .8.4.8.8V4M4 4l.7 9.2c0 .4.4.8.8.8h5c.4 0 .8-.4.8-.8L12 4M6.5 7v4M9.5 7v4"/></svg>',
  grid: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>',
  stack: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 2 14 5 8 8 2 5z"/><path d="m2 8.5 6 3 6-3"/><path d="m2 11.5 6 3 6-3"/></svg>',
  chart: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 13.5v-4M6.5 13.5V6M10.5 13.5V8.5M14.5 13.5V3"/></svg>',
};
const BRAND = '<svg viewBox="0 0 24 24" fill="none"><path d="M4 19h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="5" y="6" width="3.4" height="13" rx="1" fill="var(--accent)"/><rect x="9.8" y="9" width="3.4" height="10" rx="1" fill="currentColor" opacity=".55"/><rect x="14.6" y="4.5" width="3.4" height="14.5" rx="1" fill="currentColor"/></svg>';

/* ---------- данные-примеры ---------- */
/* поля: id, type, title, creator, year, genre, total, progress, status, rating(0–5), added, finished, last, fav, notes */
const SEED = [
  { id: 'b1',  type: 'book',   title: 'Дюна', creator: 'Фрэнк Герберт', year: 1965, genre: 'фантастика', total: 672, progress: 552, status: 'doing', rating: 0, added: '2026-10-18', finished: null, last: '2026-12-06', fav: true,  notes: 'Читать по 30 страниц за вечер — идёт ровно.' },
  { id: 'b2',  type: 'book',   title: 'Мастер и Маргарита', creator: 'Михаил Булгаков', year: 1940, genre: 'классика', total: 480, progress: 480, status: 'done', rating: 5, added: '2026-06-02', finished: '2026-08-14', last: null, fav: false, notes: '' },
  { id: 'b3',  type: 'book',   title: 'Пикник на обочине', creator: 'Аркадий и Борис Стругацкие', year: 1972, genre: 'фантастика', total: 256, progress: 256, status: 'done', rating: 4, added: '2026-09-01', finished: '2026-09-20', last: null, fav: false, notes: '' },
  { id: 'b4',  type: 'book',   title: 'Коллекционер', creator: 'Джон Фаулз', year: 1963, genre: 'триллер', total: 416, progress: 190, status: 'paused', rating: 0, added: '2026-07-11', finished: null, last: '2026-08-02', fav: false, notes: '' },
  { id: 'b5',  type: 'book',   title: 'Над пропастью во ржи', creator: 'Дж. Д. Сэлинджер', year: 1951, genre: 'классика', total: 272, progress: 272, status: 'done', rating: 4, added: '2026-05-10', finished: '2026-05-30', last: null, fav: false, notes: '' },
  { id: 'b6',  type: 'book',   title: 'Три товарища', creator: 'Эрих Мария Ремарк', year: 1936, genre: 'классика', total: 384, progress: 384, status: 'done', rating: 5, added: '2026-03-01', finished: '2026-03-22', last: null, fav: false, notes: '' },
  { id: 'b7',  type: 'book',   title: 'Игра в бисер', creator: 'Герман Гессе', year: 1943, genre: 'классика', total: 640, progress: 0, status: 'todo', rating: 0, added: '2026-11-20', finished: null, last: null, fav: false, notes: '' },
  { id: 'b8',  type: 'book',   title: 'Марсианин', creator: 'Энди Вейер', year: 2011, genre: 'фантастика', total: 416, progress: 416, status: 'done', rating: 4, added: '2026-01-04', finished: '2026-01-25', last: null, fav: false, notes: '' },
  { id: 'b9',  type: 'book',   title: 'Краткая история времени', creator: 'Стивен Хокинг', year: 1988, genre: 'нон-фикшн', total: 256, progress: 96, status: 'doing', rating: 0, added: '2026-09-28', finished: null, last: '2026-11-30', fav: false, notes: '' },
  { id: 'b10', type: 'book',   title: 'Финансист', creator: 'Теодор Драйзер', year: 1912, genre: 'классика', total: 512, progress: 0, status: 'todo', rating: 0, added: '2026-06-15', finished: null, last: null, fav: false, notes: '' },
  { id: 'b11', type: 'book',   title: 'Дом, в котором…', creator: 'Мариам Петросян', year: 2009, genre: 'современная проза', total: 960, progress: 320, status: 'paused', rating: 0, added: '2026-04-02', finished: null, last: '2026-05-14', fav: false, notes: '' },
  { id: 'b12', type: 'book',   title: 'Шантарам', creator: 'Грегори Дэвид Робертс', year: 2003, genre: 'современная проза', total: 832, progress: 0, status: 'todo', rating: 0, added: '2026-10-05', finished: null, last: null, fav: false, notes: '' },
  { id: 'b13', type: 'book',   title: '451° по Фаренгейту', creator: 'Рэй Брэдбери', year: 1953, genre: 'фантастика', total: 208, progress: 208, status: 'done', rating: 5, added: '2026-02-01', finished: '2026-02-14', last: null, fav: false, notes: '' },
  { id: 'b14', type: 'book',   title: 'Убийство в «Восточном экспрессе»', creator: 'Агата Кристи', year: 1934, genre: 'детектив', total: 288, progress: 288, status: 'done', rating: 4, added: '2026-10-26', finished: '2026-11-08', last: null, fav: false, notes: '' },

  { id: 's1',  type: 'series', title: 'Тьма', creator: 'Баран бо Одар', year: 2017, genre: 'детектив', total: 26, progress: 14, status: 'doing', rating: 0, added: '2026-10-25', finished: null, last: '2026-12-07', fav: true,  notes: 'Смотреть с генеалогическим древом под рукой.' },
  { id: 's2',  type: 'series', title: 'Офис', creator: 'Грег Дэниелс', year: 2005, genre: 'комедия', total: 201, progress: 88, status: 'doing', rating: 0, added: '2026-05-04', finished: null, last: '2026-11-24', fav: false, notes: '' },
  { id: 's3',  type: 'series', title: 'Во все тяжкие', creator: 'Винс Гиллиган', year: 2008, genre: 'драма', total: 62, progress: 62, status: 'done', rating: 5, added: '2026-07-20', finished: '2026-10-03', last: null, fav: false, notes: '' },
  { id: 's4',  type: 'series', title: 'Чернобыль', creator: 'Крейг Мазин', year: 2019, genre: 'драма', total: 5, progress: 5, status: 'done', rating: 5, added: '2026-11-01', finished: '2026-11-05', last: null, fav: false, notes: '' },
  { id: 's5',  type: 'series', title: 'Друзья', creator: 'Марта Кауффман, Дэвид Крейн', year: 1994, genre: 'комедия', total: 236, progress: 120, status: 'doing', rating: 0, added: '2026-02-10', finished: null, last: '2026-11-18', fav: false, notes: '' },
  { id: 's6',  type: 'series', title: 'Игра в кальмара', creator: 'Хван Дон Хёк', year: 2021, genre: 'триллер', total: 9, progress: 9, status: 'done', rating: 4, added: '2026-04-10', finished: '2026-04-15', last: null, fav: false, notes: '' },
  { id: 's7',  type: 'series', title: 'Одни из нас', creator: 'Крейг Мазин', year: 2023, genre: 'драма', total: 7, progress: 4, status: 'doing', rating: 0, added: '2026-11-30', finished: null, last: '2026-12-03', fav: false, notes: '' },
  { id: 's8',  type: 'series', title: 'Тед Лассо', creator: 'Билл Лоуренс', year: 2020, genre: 'комедия', total: 34, progress: 0, status: 'todo', rating: 0, added: '2026-08-30', finished: null, last: null, fav: false, notes: '' },
  { id: 's9',  type: 'series', title: 'Твин Пикс', creator: 'Дэвид Линч, Марк Фрост', year: 1990, genre: 'детектив', total: 30, progress: 8, status: 'paused', rating: 0, added: '2026-03-12', finished: null, last: '2026-04-01', fav: false, notes: '' },
  { id: 's10', type: 'series', title: 'Шерлок', creator: 'Стивен Моффат, Марк Гэтисс', year: 2010, genre: 'детектив', total: 13, progress: 13, status: 'done', rating: 5, added: '2026-06-05', finished: '2026-06-18', last: null, fav: false, notes: '' },
  { id: 's11', type: 'series', title: 'Лучше звоните Солу', creator: 'Винс Гиллиган, Питер Гулд', year: 2015, genre: 'драма', total: 63, progress: 0, status: 'todo', rating: 0, added: '2026-09-10', finished: null, last: null, fav: false, notes: '' },

  { id: 'f1',  type: 'film',   title: 'Криминальное чтиво', creator: 'Квентин Тарантино', year: 1994, genre: 'криминал', total: 154, progress: 154, status: 'done', rating: 5, added: '2026-11-18', finished: '2026-11-22', last: null, fav: false, notes: '' },
  { id: 'f2',  type: 'film',   title: 'Интерстеллар', creator: 'Кристофер Нолан', year: 2014, genre: 'фантастика', total: 169, progress: 169, status: 'done', rating: 5, added: '2026-09-08', finished: '2026-09-12', last: null, fav: false, notes: '' },
  { id: 'f3',  type: 'film',   title: 'Побег из Шоушенка', creator: 'Фрэнк Дарабонт', year: 1994, genre: 'драма', total: 142, progress: 142, status: 'done', rating: 5, added: '2026-03-05', finished: '2026-03-08', last: null, fav: false, notes: '' },
  { id: 'f4',  type: 'film',   title: 'Тайная жизнь Уолтера Митти', creator: 'Бен Стиллер', year: 2013, genre: 'комедия', total: 114, progress: 0, status: 'todo', rating: 0, added: '2026-10-30', finished: null, last: null, fav: false, notes: '' },
  { id: 'f5',  type: 'film',   title: 'Бегущий по лезвию 2049', creator: 'Дени Вильнёв', year: 2017, genre: 'фантастика', total: 164, progress: 164, status: 'done', rating: 4, added: '2026-10-16', finished: '2026-10-20', last: null, fav: false, notes: '' },
  { id: 'f6',  type: 'film',   title: 'Джентльмены', creator: 'Гай Ричи', year: 2019, genre: 'криминал', total: 113, progress: 40, status: 'doing', rating: 0, added: '2026-12-04', finished: null, last: '2026-12-07', fav: false, notes: 'Начал в дороге, досмотреть до конца недели.' },
  { id: 'f7',  type: 'film',   title: 'Империя наносит ответный удар', creator: 'Ирвин Кершнер', year: 1980, genre: 'фантастика', total: 124, progress: 0, status: 'todo', rating: 0, added: '2026-11-12', finished: null, last: null, fav: false, notes: '' },
  { id: 'f8',  type: 'film',   title: '1+1', creator: 'Оливье Накаш, Эрик Толедано', year: 2011, genre: 'драма', total: 112, progress: 112, status: 'done', rating: 4, added: '2026-07-27', finished: '2026-07-30', last: null, fav: false, notes: '' },
  { id: 'f9',  type: 'film',   title: 'Остров проклятых', creator: 'Мартин Скорсезе', year: 2010, genre: 'триллер', total: 138, progress: 0, status: 'todo', rating: 0, added: '2026-07-02', finished: null, last: null, fav: false, notes: '' },
  { id: 'f10', type: 'film',   title: 'Большой Лебовски', creator: 'Джоэл и Итан Коэн', year: 1998, genre: 'комедия', total: 117, progress: 117, status: 'done', rating: 3, added: '2026-01-15', finished: '2026-01-19', last: null, fav: false, notes: '' },
  { id: 'f11', type: 'film',   title: 'Паразиты', creator: 'Пон Джун Хо', year: 2019, genre: 'триллер', total: 132, progress: 132, status: 'done', rating: 5, added: '2026-12-01', finished: '2026-12-05', last: null, fav: true,  notes: '' },
  { id: 'f12', type: 'film',   title: 'Довод', creator: 'Кристофер Нолан', year: 2020, genre: 'фантастика', total: 150, progress: 0, status: 'todo', rating: 0, added: '2026-05-22', finished: null, last: null, fav: false, notes: '' },
  { id: 'f13', type: 'film',   title: 'Список Шиндлера', creator: 'Стивен Спилберг', year: 1993, genre: 'драма', total: 195, progress: 0, status: 'todo', rating: 0, added: '2026-02-20', finished: null, last: null, fav: false, notes: '' },
  { id: 'f14', type: 'film',   title: 'Матрица', creator: 'Лана и Лилли Вачовски', year: 1999, genre: 'фантастика', total: 136, progress: 136, status: 'done', rating: 5, added: '2026-08-24', finished: '2026-08-27', last: null, fav: false, notes: '' },

  { id: 'g1',  type: 'game',   title: 'Hollow Knight', creator: 'Team Cherry', year: 2017, genre: 'метроидвания', total: 40, progress: 18, status: 'doing', rating: 0, added: '2026-10-02', finished: null, last: '2026-12-06', fav: true,  notes: 'Застрял на Барьере Слёз.' },
  { id: 'g2',  type: 'game',   title: 'Ведьмак 3: Дикая Охота', creator: 'CD Projekt RED', year: 2015, genre: 'RPG', total: 100, progress: 64, status: 'doing', rating: 0, added: '2026-08-17', finished: null, last: '2026-11-26', fav: false, notes: '' },
  { id: 'g3',  type: 'game',   title: 'Hades', creator: 'Supergiant Games', year: 2020, genre: 'рогалик', total: 30, progress: 30, status: 'done', rating: 4, added: '2026-10-20', finished: '2026-11-14', last: null, fav: false, notes: '' },
  { id: 'g4',  type: 'game',   title: 'Portal 2', creator: 'Valve', year: 2011, genre: 'головоломка', total: 9, progress: 9, status: 'done', rating: 5, added: '2026-02-02', finished: '2026-02-08', last: null, fav: false, notes: '' },
  { id: 'g5',  type: 'game',   title: 'Elden Ring', creator: 'FromSoftware', year: 2022, genre: 'RPG', total: 80, progress: 22, status: 'paused', rating: 0, added: '2026-06-25', finished: null, last: '2026-07-15', fav: false, notes: '' },
  { id: 'g6',  type: 'game',   title: 'Stardew Valley', creator: 'ConcernedApe', year: 2016, genre: 'симулятор', total: 80, progress: 36, status: 'doing', rating: 0, added: '2026-09-05', finished: null, last: '2026-12-05', fav: false, notes: '' },
  { id: 'g7',  type: 'game',   title: 'Red Dead Redemption 2', creator: 'Rockstar Games', year: 2018, genre: 'приключение', total: 60, progress: 0, status: 'todo', rating: 0, added: '2026-11-26', finished: null, last: null, fav: false, notes: '' },
  { id: 'g8',  type: 'game',   title: 'Celeste', creator: 'Extremely OK Games', year: 2018, genre: 'платформер', total: 12, progress: 12, status: 'done', rating: 4, added: '2026-05-10', finished: '2026-05-17', last: null, fav: false, notes: '' },
  { id: 'g9',  type: 'game',   title: 'Disco Elysium', creator: 'ZA/UM', year: 2019, genre: 'RPG', total: 30, progress: 0, status: 'todo', rating: 0, added: '2026-04-18', finished: null, last: null, fav: false, notes: '' },
  { id: 'g10', type: 'game',   title: 'Outer Wilds', creator: 'Mobius Digital', year: 2019, genre: 'приключение', total: 25, progress: 6, status: 'doing', rating: 0, added: '2026-11-22', finished: null, last: '2026-11-28', fav: false, notes: '' },
];

/* ---------- состояние ---------- */
const LS = 'polkushka.v1';
let items;
try { items = JSON.parse(localStorage.getItem(LS)) || null; } catch { items = null; }
if (!Array.isArray(items) || !items.length) items = SEED.map((x) => ({ ...x }));
const save = () => localStorage.setItem(LS, JSON.stringify(items));

const state = {
  route: { view: 'overview', id: null },
  filters: { type: 'all', status: 'all', q: '' },
  sort: { key: 'added', dir: -1 },
};

/* ---------- производные величины (всё считается из строк; список можно передать) ---------- */
function byType(t, list = items) { return list.filter((i) => i.type === t); }
function inYear(i) { return i.finished && i.finished.startsWith('2026'); }
const doing = (list = items) => list.filter((i) => i.status === 'doing').sort((a, b) => String(b.last || b.added).localeCompare(String(a.last || a.added)));
const todo = (list = items) => list.filter((i) => i.status === 'todo').sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
const doneYear = (list = items) => list.filter((i) => i.status === 'done' && inYear(i)).sort((a, b) => b.finished.localeCompare(a.finished));
const doneTotal = (list = items) => list.filter((i) => i.status === 'done');
const avg = (arr) => { const r = arr.filter((i) => i.rating > 0); return r.length ? r.reduce((s, i) => s + i.rating, 0) / r.length : null; };

function weeklyBins(weeks = 10, list = items) {
  const start = monday(TODAY), bins = [], labels = [];
  for (let k = weeks - 1; k >= 0; k--) {
    const d = new Date(start); d.setDate(d.getDate() - 7 * k);
    bins.push(0); labels.push(new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short' }).format(d));
  }
  for (const i of doneTotal(list)) {
    if (!i.finished) continue;
    if (!inYear(i) && !i.finished.startsWith('2025-12')) continue;
    const diff = Math.floor((monday(parse(i.finished)) - new Date(start.getTime() - 86400000 * 7 * (weeks - 1))) / (7 * 86400000));
    if (diff >= 0 && diff < weeks) bins[weeks - 1 - diff]++;
  }
  return { labels, values: bins };
}
function monthBins(list = items) {
  const fmt = new Intl.DateTimeFormat('ru', { month: 'short' });
  const labels = [], values = [];
  for (let m = 0; m < 12; m++) { labels.push(fmt.format(new Date(2026, m, 1)).replace('.', '')); values.push(0); }
  for (const i of list) if (inYear(i)) values[parse(i.finished).getMonth()]++;
  return { labels, values };
}
function genreCounts(list = items) {
  const m = new Map();
  for (const i of list) m.set(i.genre, (m.get(i.genre) || 0) + 1);
  return [...m.entries()].filter(([g]) => g).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
}
function statsAll(list = items) {
  const counts = { all: list.length };
  for (const t of Object.keys(TYPES)) counts[t] = byType(t, list).length;
  const statusCounts = {};
  for (const s of Object.keys(STATUS)) statusCounts[s] = list.filter((i) => i.status === s).length;
  const added7 = list.filter((i) => i.added && (TODAY - parse(i.added)) / 86400000 <= 7).length;
  const done7 = list.filter((i) => i.finished && (TODAY - parse(i.finished)) / 86400000 <= 7).length;
  return {
    counts, statusCounts,
    doing: doing(list).length, todo: todo(list).length,
    doneYear: doneYear(list).length, doneTotal: doneTotal(list).length,
    avgRating: avg(doneTotal(list)), added7, done7,
    backlogDelta: added7 - done7,
  };
}

/* ---------- тема ---------- */
const THEME = {
  get: () => document.documentElement.dataset.theme || 'dark',
  set(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem('polkushka.theme', t); } catch {} },
};

/* ---------- публичный профиль: снимок полки в ссылке (#p=…) ---------- */
const sharePrefs = { name: 'Саша', showTodo: false, showNotes: false };
try { Object.assign(sharePrefs, JSON.parse(localStorage.getItem('polkushka.share')) || {}); } catch {}
const saveShare = () => localStorage.setItem('polkushka.share', JSON.stringify(sharePrefs));
const ST2T = { book: 'b', series: 's', film: 'f', game: 'g' };
const SC2S = { t: 'todo', w: 'doing', p: 'paused', d: 'done', x: 'dropped' };
const cleanField = (v) => String(v ?? '').replace(/[|;\n\r]/g, ' ').trim();

function encodeShare(list = items, { name = sharePrefs.name, showTodo = sharePrefs.showTodo, showNotes = sharePrefs.showNotes } = {}) {
  const rows = [];
  for (const i of list) {
    if (i.status === 'todo' && !showTodo) continue;
    rows.push([ST2T[i.type], i.title, i.creator, i.year || '', i.genre,
      Object.keys(SC2S).find((k) => SC2S[k] === i.status),
      i.total ? i.progress + '/' + i.total : '', i.rating || 0, i.finished || '',
      showNotes ? (i.notes || '') : ''].map(cleanField).join('|'));
  }
  const raw = [name, iso(TODAY), showTodo ? '1' : '0', rows.join(';')].join('\n');
  return btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeShare(code) {
  try {
    let b = code.replace(/-/g, '+').replace(/_/g, '/'); b += '='.repeat((4 - b.length % 4) % 4);
    const raw = decodeURIComponent(escape(atob(b)));
    const nl = raw.indexOf('\n');
    if (nl < 0) return null;
    const name = raw.slice(0, nl), rest = raw.slice(nl + 1);
    const d2 = rest.indexOf('\n');
    const date = d2 < 0 ? rest : rest.slice(0, d2);
    const tail = d2 < 0 ? '' : rest.slice(d2 + 1);
    const f3 = tail.indexOf('\n');
    const todoFlag = f3 < 0 ? tail : tail.slice(0, f3);
    const body = f3 < 0 ? '' : tail.slice(f3 + 1);
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[01]$/.test(todoFlag)) return null;
    const list = body ? body.split(';').filter(Boolean).map((r, idx) => {
      const [t, title, creator, year, genre, st, prog, rating, finished, notes] = r.split('|');
      if (!SC2S[st] || !Object.values(ST2T).includes(t) || !title) return null;
      const [p, tt] = String(prog || '').split('/');
      return { id: 'p' + idx, type: Object.keys(ST2T).find((k) => ST2T[k] === t) || 'book', title, creator: creator || '', year: +year || 0, genre: genre || '',
        total: +tt || 0, progress: Math.max(0, +p || 0), status: SC2S[st], rating: Math.min(5, Math.max(0, +rating || 0)),
        finished: /^\d{4}-\d{2}-\d{2}$/.test(finished || '') ? finished : null, notes: notes || '', added: '', last: null, fav: false };
    }).filter(Boolean) : [];
    return { name, date, showTodo: todoFlag === '1', list };
  } catch { return null; }
}
const shareUrl = (code) => location.href.split('#')[0] + '#p=' + code;

/* ---------- обложки ---------- */
const COVER_COLORS = ['#384049', '#4a423a', '#3e4a42', '#45484e', '#4f3f3a', '#3a3f45', '#514a41', '#444b3f'];
const hashStr = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
function cover(i, size = '') {
  const bg = COVER_COLORS[hashStr(i.title + i.creator) % COVER_COLORS.length];
  if (size === 's' || size === 'm') {
    const mono = i.title.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return `<span class="cover mono ${size}" style="--c:${bg}" aria-hidden="true"><span class="t">${esc(mono)}</span></span>`;
  }
  return `<span class="cover ${size}" style="--c:${bg}" aria-hidden="true"><span class="t">${esc(i.title)}</span><span class="a">${esc(i.creator)}</span></span>`;
}
const coverBtn = (i, size) => `<button class="coverlink" data-go="#/item/${i.id}" aria-label="Открыть: ${esc(i.title)}">${cover(i, size)}</button>`;
const pill = (s) => `<span class="pill ${STATUS[s].pill}">${STATUS[s].label}</span>`;
const dash = '<span class="na">—</span>';
const rateVal = (i) => i.rating ? `<span style="color:${i.rating === 5 ? 'var(--accent)' : 'inherit'};font-weight:500" class="num">${i.rating}<small style="color:var(--faint)"> / 5</small></span>` : dash;

/* ---------- админ-раздел: демо-данные, guard, аудит ---------- */
const ADMIN_LS = 'polkushka.admin.v1';
const adminState = { drawer: null, q: '', filter: 'all' };

const mulberry = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const TRANSLIT = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
const translit = (s) => s.toLowerCase().split('').map((c) => TRANSLIT[c] ?? (/[a-z0-9]/.test(c) ? c : '')).join('');
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const dateShift = (days) => { const d = new Date(TODAY); d.setDate(d.getDate() - days); return iso(d); };

const ADMIN_NAMES = ['Аня Ковалёва','Борис Мишин','Вера Лунёва','Глеб Осокин','Даша Ремез','Егор Плавин','Женя Соболь','Зина Дубко','Игорь Ватутин','Кира Ясная','Лёша Гронов','Маша Токарева','Ник Северов','Оля Печникова','Паша Гудков','Рита Засова','Сема Вересов','Тома Литвинова','Улла Мороз','Федя Бусыгин','Хоря Стеблова','Цыпа Авдеев','Чара Климов','Шура Дементьев','Эля Романова','Юра Копылов','Яна Ветрова','Артём Жуков','Вика Гончарова','Дима Ларин','Ева Соловьёва','Коля Барсов','Лиза Чаплина','Митя Рогов','Надя Лебедева','Олег Тихонов','Соня Крылова','Тёма Шилов','Фира Зотова','Юля Астахова'];
const ADMIN_MAIL = ['gmail.com', 'mail.ru', 'yandex.ru', 'proton.me'];

function genAdminData() {
  const rnd = mulberry(424242);
  const users = ADMIN_NAMES.map((name, i) => {
    const username = translit(name.split(' ')[0]) + (i % 9 === 0 ? String(10 + Math.floor(rnd() * 89)) : '');
    const n = 5 + Math.floor(rnd() * 26);
    const items = Array.from({ length: n }, () => {
      const src = pick(rnd, SEED);
      const r = rnd();
      const status = r < .25 ? 'doing' : r < .6 ? 'done' : r < .85 ? 'todo' : r < .95 ? 'paused' : 'dropped';
      const done = status === 'done';
      const progress = status === 'todo' ? 0 : done ? src.total : Math.floor(rnd() * src.total);
      return {
        title: src.title, creator: src.creator, type: src.type, year: src.year, total: src.total,
        progress, status, rating: done && rnd() < .65 ? 3 + Math.floor(rnd() * 3) : 0,
        finished: done ? dateShift(Math.floor(rnd() * 90)) : null,
      };
    });
    const regDays = 3 + Math.floor(rnd() * 360);
    return {
      id: 'u' + (i + 1), name, username,
      email: `${username}@${pick(rnd, ADMIN_MAIL)}`,
      role: i < 2 ? 'admin' : 'user',
      banned: i % 13 === 5, bannedReason: i % 13 === 5 ? 'Спам в публичных профилях' : '',
      registered: dateShift(regDays), lastSeen: dateShift(Math.floor(rnd() * Math.min(30, regDays))),
      items,
    };
  });
  const shares = users.filter((_, i) => i % 4 === 1).slice(0, 8).map((u, i) => ({
    code: Math.abs(Math.floor(mulberry(77 + i)() * 1e9)).toString(16).slice(0, 8),
    owner: u.name, ownerUsername: u.username,
    includeTodo: i % 2 === 0, includeNotes: i % 3 === 0,
    created: dateShift(2 + Math.floor(rnd() * 120)), views: 10 + Math.floor(rnd() * 900),
    active: i % 5 !== 4,
  }));
  return { users, shares, audit: [] };
}
let adminData;
try { adminData = JSON.parse(localStorage.getItem(ADMIN_LS)) || null; } catch {}
if (!adminData || !Array.isArray(adminData.users)) adminData = genAdminData();
const saveAdmin = () => localStorage.setItem(ADMIN_LS, JSON.stringify(adminData));
const adminLog = (action, target, detail = '') => {
  adminData.audit.unshift({ at: iso(TODAY), actor: sharePrefs.name, action, target, detail });
  adminData.audit = adminData.audit.slice(0, 60);
  saveAdmin();
};
const adminUserStats = (u) => ({
  all: u.items.length,
  doing: u.items.filter((i) => i.status === 'doing').length,
  done: u.items.filter((i) => i.status === 'done').length,
  avg: (() => { const r = u.items.filter((i) => i.rating > 0); return r.length ? r.reduce((s, i) => s + i.rating, 0) / r.length : null; })(),
});
/* ---------- друзья: заявки, подписки, полки друзей (демо-каталог = админ-данные) ---------- */
const FRIENDS_LS = 'polkushka.friends.v1';
const friendsState = { friends: ['u5', 'u9'], incoming: ['u12'], outgoing: [], findQ: '' };
try { Object.assign(friendsState, JSON.parse(localStorage.getItem(FRIENDS_LS)) || {}); } catch {}
const saveFriends = () => localStorage.setItem(FRIENDS_LS, JSON.stringify({ friends: friendsState.friends, incoming: friendsState.incoming, outgoing: friendsState.outgoing }));
const friendUser = (id) => adminData.users.find((u) => u.id === id);
const friendsOf = () => friendsState.friends.map(friendUser).filter(Boolean);

const userShareCode = (u) => {
  const s = adminData.shares.find((x) => x.ownerUsername === u.username && x.active);
  return s ? encodeShare(u.items, { name: u.name, showTodo: s.includeTodo, showNotes: s.includeNotes }) : '';
};
const adminFilteredList = () => {
  const q = adminState.q.trim().toLowerCase();
  return adminData.users.filter((u) => {
    const hit = !q || `${u.name} ${u.username} ${u.email}`.toLowerCase().includes(q);
    const f = adminState.filter;
    const pass = f === 'all' ? true
      : f === 'admin' ? u.role === 'admin'
      : f === 'banned' ? u.banned
      : f === 'new' ? (TODAY - parse(u.registered)) / 86400000 <= 7
      : (TODAY - parse(u.lastSeen)) / 86400000 <= 7;
    return hit && pass;
  });
};

const navIcons = { overview: ICONS.grid, library: ICONS.stack, stats: ICONS.chart, friends: ICONS.friends, share: ICONS.share, admin: ICONS.shield };
function shell(active) {
  const navItem = (v, label, badge = 0) => `
    <a class="nav-item" href="#/${v}" ${active === v ? 'aria-current="page"' : ''}>${navIcons[v]}<span>${label}</span>${badge ? `<span class="nav-count num">${fInt(badge)}</span>` : ''}</a>`;
  return `
  <aside class="sidebar" id="sidebar">
    <div class="brand">${BRAND}<b>Полкушка</b></div>
    <nav aria-label="Разделы">${navItem('overview', 'Обзор')}${navItem('library', 'Библиотека')}${navItem('stats', 'Статистика')}${navItem('friends', 'Друзья', friendsState.incoming.length)}${navItem('share', 'Публичный профиль')}${navItem('admin', 'Админ-панель')}</nav>
    <div class="bottom">
      <div class="user"><span class="ava">${esc(sharePrefs.name[0].toUpperCase())}</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(sharePrefs.name)}</span><button class="icon-btn" id="themeBtn" aria-label="Сменить тему" title="Сменить тему">${THEME.get() === 'dark' ? ICONS.sun : ICONS.moon}</button></div>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn menu-btn" id="menuBtn" aria-label="Открыть меню" aria-expanded="false">${ICONS.menu}</button>
      <label class="search">${ICONS.search}<input id="topSearch" type="search" placeholder="Поиск по полке…" aria-label="Поиск по полке" value="${esc(state.filters.q)}"></label>
    </header>
    <div class="scrim" id="scrim" hidden></div>
    <main class="canvas" id="view"></main>
  </div>
  <dialog id="addDialog" aria-label="Добавить позицию">
    <form class="dialog-pad" id="addForm" method="dialog">
      <h2>Добавить на полку</h2>
      <div class="field"><label for="f-type">Тип</label><select class="input" id="f-type" name="type">
        ${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v.one}</option>`).join('')}
      </select></div>
      <div class="field"><label for="f-title">Название</label><input class="input" id="f-title" name="title" required placeholder="Например: Гравити Фолз"></div>
      <div class="row2">
        <div class="field"><label for="f-creator" id="l-creator">Автор</label><input class="input" id="f-creator" name="creator" placeholder="—"></div>
        <div class="field"><label for="f-year">Год</label><input class="input" id="f-year" name="year" inputmode="numeric" placeholder="2026"></div>
      </div>
      <div class="row2">
        <div class="field"><label for="f-genre">Жанр</label><input class="input" id="f-genre" name="genre" placeholder="фантастика"></div>
        <div class="field"><label for="f-total">Всего <small id="u-total"></small></label><input class="input" id="f-total" name="total" inputmode="numeric" placeholder="не знаю"></div>
      </div>
      <div class="field"><label for="f-status">Статус</label><select class="input" id="f-status" name="status">
        ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === 'todo' ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select></div>
      <div class="foot"><button type="button" class="btn ghost" id="addCancel">Отмена</button><button type="submit" class="btn primary">Добавить</button></div>
    </form>
  </dialog>`;
}

/* ---------- блоки ---------- */
const titleRow = (h1, sub, action = '') => `
  <div class="title-row"><div><h1>${h1}</h1><p class="sub">${sub}</p></div>${action}</div>`;
const kpi = (label, value, cap, lead = false) => `
  <div class="kpi"><div class="kpi-label">${label}</div>
  <div class="kpi-value" ${lead ? 'style="font-size:30px"' : ''}>${value}</div>
  ${cap ? `<div class="kpi-cap">${cap}</div>` : ''}</div>`;

function railRows(list, { sub, val, foot }) {
  return `<div class="panel" style="padding:12px 20px"><div class="rows">
    ${list.map((i) => `<div class="row" data-go="#/item/${i.id}" role="link" tabindex="0">
      ${cover(i, 'm')}
      <span class="who"><b>${esc(i.title)}</b><span>${esc(sub(i))}</span></span>
      <span class="val num">${val(i)}</span>
    </div>`).join('')}
    ${foot}
  </div></div>`;
}

/* ---------- обзор ---------- */
function viewOverview() {
  const s = statsAll();
  const dg = items.filter((i) => i.status === 'doing');
  const find = s.backlogDelta > 0
    ? `За 7 дней: добавлено ${fInt(s.added7)}, закрыто ${fInt(s.done7)} — бэклог вырос на ${fInt(s.backlogDelta)}`
    : `За 7 дней: закрыто ${fInt(s.done7)}, добавлено ${fInt(s.added7)} — полка не растёт`;
  const wk = weeklyBins(10);
  const shelve = dg.slice(0, 8);
  const queue = todo().slice(0, 5);
  const recent = doneYear().slice(0, 6);
  const genres = genreCounts();

  return `
  ${titleRow('Обзор', find, `<button class="btn primary" id="addBtn">${ICONS.plus}Добавить</button>`)}
  <div class="kpis" style="margin-bottom:var(--gap)">
    ${kpi('В работе', fInt(s.doing), `из ${fInt(s.counts.all)} позиций на полке`, true)}
    ${kpi('Завершено за год', fInt(s.doneYear), 'с 1 января 2026')}
    ${kpi('Запланировано', fInt(s.todo), 'ждут очереди')}
    ${kpi('Средняя оценка', s.avgRating == null ? '—' : fDec(s.avgRating), 'у завершённых из 5')}
  </div>
  <div class="overview-grid">
    <div class="main-col">
      <section class="panel">
        <header><h2>Сейчас на полке</h2><span class="meta">${fInt(dg.length)} в работе</span></header>
        <div class="shelf">
          ${shelve.map((i) => {
            const t = TYPES[i.type], pct = i.total ? Math.round((i.progress / i.total) * 100) : 0;
            return `<div class="cell" data-go="#/item/${i.id}" role="link" tabindex="0">
              ${cover(i, 'l')}
              <span class="track"><i style="width:${pct}%"></i></span>
              <span class="cap num"><span>${fInt(i.progress)} / ${fInt(i.total)} ${t.unit}</span><span>${esc(daysAgo(i.last || i.added))}</span></span>
            </div>`;
          }).join('')}
        </div>
        ${dg.length > 8 ? `<div class="foot" style="padding-top:14px"><button class="card-link" data-go="#/library">Все в работе — ${fInt(dg.length)}</button></div>` : ''}
      </section>
      <section class="panel">
        <header><h2>Завершено по неделям</h2><span class="meta">10 недель · всего ${fInt(wk.values.reduce((a, b) => a + b, 0))}</span></header>
        <div class="chart" id="chartWeeks"></div>
      </section>
    </div>
    <div class="rail">
      <h2>Дальше</h2>
      ${railRows(queue, {
        sub: (i) => `${TYPES[i.type].one.toLowerCase()} · ${esc(i.genre)}`,
        val: (i) => daysAgo(i.added),
        foot: s.todo > 5 ? `<div class="row foot"><button class="card-link" data-go="#/library">Все запланированное — ${fInt(s.todo)}</button></div>` : '',
      })}
      <h2>Недавно завершено</h2>
      ${railRows(recent, {
        sub: (i) => `${TYPES[i.type].one.toLowerCase()}${i.rating ? ` · ${i.rating}/5` : ''}`,
        val: (i) => shortDate(i.finished),
        foot: s.doneYear > 5 ? `<div class="row foot"><button class="card-link" data-go="#/stats">Весь год — ${fInt(s.doneYear)}</button></div>` : '',
      })}
    </div>
  </div>`;
}

/* ---------- библиотека ---------- */
function filteredList() {
  const { type, status, q } = state.filters;
  const query = q.trim().toLowerCase();
  let list = items.filter((i) =>
    (type === 'all' || i.type === type) &&
    (status === 'all' || i.status === status) &&
    (!query || `${i.title} ${i.creator} ${i.genre}`.toLowerCase().includes(query)));
  const { key, dir } = state.sort;
  const val = (i) => key === 'title' ? i.title.toLowerCase() : key === 'rating' ? i.rating : key === 'progress' ? (i.total ? i.progress / i.total : -1) : i.added;
  list.sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
  return list;
}
function viewLibrary() {
  const s = statsAll();
  const list = filteredList();
  const { type, status } = state.filters;
  const SORTS = { title: 'по названию', rating: 'по оценке', progress: 'по прогрессу', added: 'по дате добавления' };
  const th = (key, label, num = false) => `<th ${num ? 'class="num"' : ''} ${state.sort.key === key ? `aria-sort="${state.sort.dir === 1 ? 'ascending' : 'descending'}"` : ''}>
    <button data-sort="${key}">${label}${state.sort.key === key ? (state.sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button></th>`;

  return `
  ${titleRow('Библиотека', 'Книги, сериалы, фильмы и игры на одной полке', `<button class="btn primary" id="addBtn">${ICONS.plus}Добавить</button>`)}
  <div class="count-cards" role="group" aria-label="Фильтр по типу">
    ${['all', ...Object.keys(TYPES)].map((t) => `
      <button class="count-card" data-type="${t}" aria-pressed="${state.filters.type === t}">
        <span class="l">${t === 'all' ? 'Все' : TYPES[t].many}</span><span class="v">${fInt(s.counts[t])}</span>
      </button>`).join('')}
  </div>
  <div class="lib-tools">
    <label class="search">${ICONS.search}<input id="libSearch" type="search" placeholder="Название, автор, жанр…" aria-label="Поиск в библиотеке" value="${esc(state.filters.q)}"></label>
    <div class="segmented wrap" role="group" aria-label="Фильтр по статусу">
      ${[['all', 'Все'], ['doing', 'В работе'], ['todo', 'Запланировано'], ['done', 'Завершено'], ['paused', 'На паузе'], ['dropped', 'Брошено']].map(([k, l]) =>
        `<button data-status="${k}" aria-pressed="${state.filters.status === k}">${l} ${fInt(k === 'all' ? s.counts.all : s.statusCounts[k])}</button>`).join('')}
    </div>
    <span class="spacer"></span>
    <button class="btn ghost" id="exportBtn">Экспорт</button>
    <label class="btn ghost" style="cursor:pointer">Импорт<input type="file" id="importFile" accept="application/json" hidden></label>
  </div>
  <section class="panel">
    <header><h2>${type === 'all' ? 'Все типы' : TYPES[type].many}${status !== 'all' ? ` · ${STATUS[status].label.toLowerCase()}` : ''}</h2>
      <span class="meta num">показано ${fInt(list.length)} из ${fInt(s.counts.all)}</span></header>
    ${list.length ? `
    <div class="table-wrap"><table class="lib">
      <thead><tr>
        <th aria-label="Обложка"></th>
        ${th('title', 'Название')}
        <th>Статус</th>
        ${th('progress', 'Прогресс', true)}
        ${th('rating', 'Оценка', true)}
        ${th('added', 'Добавлено', true)}
      </tr></thead>
      <tbody>
      ${list.map((i) => {
        const t = TYPES[i.type], pct = i.total ? Math.round((i.progress / i.total) * 100) : null;
        return `<tr tabindex="0" data-go="#/item/${i.id}">
          <td class="c-cover">${cover(i, 's')}</td>
          <td class="c-name"><span class="who"><b>${esc(i.title)}</b><span>${esc(i.creator)} · ${esc(String(i.year || ''))}</span></span></td>
          <td class="c-status">${pill(i.status)}</td>
          <td class="c-prog num prog ${pct == null ? 'na' : ''}">
            <span class="t">${i.total ? `${fInt(i.progress)} <small>/ ${fInt(i.total)} ${t.unit}</small>` : dash}</span>
            ${pct != null ? `<span class="track"><i style="width:${pct}%"></i></span>` : ''}
          </td>
          <td class="c-rating num">${rateVal(i)}</td>
          <td class="c-added num" style="color:var(--faint);font-size:13px">${shortDate(i.added)}</td>
        </tr>`;
      }).join('')}
      </tbody>
    </table></div>
    <div class="total-line">Сортировка: ${SORTS[state.sort.key]} · нажмите на заголовок колонки, чтобы изменить</div>`
      : `<div class="empty">Под фильтры ничего не попало. <button class="card-link" id="clearFilters">Сбросить фильтры</button></div>`}
  </section>`;
}

/* ---------- статистика ---------- */
function viewStats() {
  const s = statsAll();
  const months = monthBins();
  const best = doneYear().filter((i) => i.rating === 5).slice(0, 5);
  const doneShare = s.doneTotal / s.counts.all;
  return `
  ${titleRow('Статистика', `Год 2026 · завершено ${fInt(s.doneYear)} позиций, в работе ${fInt(s.doing)}`)}
  <div class="stats-grid">
    <section class="panel sp8">
      <header><h2>Цели года</h2><span class="meta">сколько закрыто к цели</span></header>
      <div class="chart" id="goalsChart"></div>
    </section>
    <section class="panel sp4">
      <header><h2>Полкушка</h2><span class="meta num">${fInt(s.counts.all)} позиций</span></header>
      <div class="chart" id="shareRing" style="display:grid;place-content:center"></div>
    </section>
    <section class="panel sp6">
      <header><h2>По месяцам</h2><span class="meta">завершено в 2026</span></header>
      <div class="chart" id="monthsChart" style="min-height:260px"></div>
    </section>
    <section class="panel sp6 best">
      <header><h2>Лучшее за год</h2><span class="meta">оценено на 5</span></header>
      <div class="rows">
        ${best.length ? best.map((i) => `<div class="row" data-go="#/item/${i.id}" role="link" tabindex="0">
          ${cover(i, 's')}<span class="who"><b>${esc(i.title)}</b><span>${TYPES[i.type].one.toLowerCase()} · ${shortDate(i.finished)}</span></span>
          <span class="val num" style="color:var(--accent);font-weight:600">5 / 5</span></div>`).join('')
        : '<div class="empty">Пока никто не получил пятёрку — поставьте её на странице позиции.</div>'}
      </div>
    </section>
    <section class="panel sp6">
      <header><h2>Жанры</h2><span class="meta">позиций в коллекции</span></header>
      <div class="chart" id="genresChart"></div>
    </section>
    <section class="panel sp6 avg-type">
      <header><h2>Средняя оценка по типам</h2><span class="meta">из 5 · у оценённых</span></header>
      <div class="chart" id="avgChart"></div>
    </section>
    <section class="panel sp12">
      <div class="data-row">
        <div><h2 style="font-size:16px;font-weight:600">Данные полки</h2>
        <p style="font-size:13px;margin-top:6px;max-width:56ch">Полкушка хранится в этом браузере. Скачайте файл, чтобы перенести её на другое устройство, или загрузите файл обратно.</p></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn" id="exportBtn">Экспорт JSON</button>
          <label class="btn" style="cursor:pointer">Импорт JSON<input type="file" id="importFile" accept="application/json" hidden></label>
          <button class="danger-text" id="resetBtn" style="align-self:center">Сбросить демо-данные</button>
        </div>
      </div>
    </section>
  </div>`;
}

/* ---------- деталь ---------- */
function viewDetail(id) {
  const i = items.find((x) => x.id === id);
  if (!i) return `<a class="back-link" href="#/library">${ICONS.back}Назад в библиотеку</a><div class="empty">Такой позиции на полке нет — возможно, её удалили.</div>`;
  const t = TYPES[i.type], pct = i.total ? Math.round((i.progress / i.total) * 100) : 0;
  const isFilm = i.type === 'film';
  const advance = () => `
    <div class="stepper" style="margin-top:18px">
      ${isFilm
        ? (i.progress >= i.total
          ? '<button class="btn" data-act="unwatch">Снять отметку</button>'
          : '<button class="btn primary" data-act="watch">Отметить просмотренным</button>')
        : `${i.progress > 0 ? `<button class="btn" data-act="-1" aria-label="Минус один ${t.unit}">−1</button>` : ''}
          ${i.total && i.progress < i.total ? `<button class="btn" data-act="+1" aria-label="Плюс один ${t.unit}">+1</button><button class="btn ghost" data-act="+5">+5</button>` : ''}`}
      ${i.status !== 'done' ? '<button class="btn primary" data-act="finish">Завершить</button>' : ''}
    </div>`;
  return `
  <a class="back-link" href="#/library">${ICONS.back}Библиотека</a>
  <section class="panel">
    <div class="detail-head">
      ${cover(i, 'xl')}
      <div>
        <h1>${esc(i.title)}</h1>
        <div class="meta"><span>${t.one}</span><span>${esc(i.creator)}${i.year ? ' · ' + esc(String(i.year)) : ''}</span>${i.genre ? `<span>${esc(i.genre)}</span>` : ''}${pill(i.status)}</div>
      </div>
      <div class="actions">
        <button class="icon-btn fav ${i.fav ? 'on' : ''}" id="favBtn" aria-pressed="${!!i.fav}" aria-label="В избранное" title="В избранное">${ICONS.star}</button>
        <select class="input" id="statusSel" style="height:36px;border-radius:999px" aria-label="Статус">
          ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === i.status ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select>
      </div>
    </div>
  </section>
  <div class="grid stats-grid detail-grid">
    <section class="panel sp4">
      <header><h2>Прогресс</h2><span class="meta">${t.unit}</span></header>
      <div class="ring-wrap">
        ${i.total ? '<div class="chart" id="progRing"></div>' : ''}
        ${i.total
          ? `<div><div class="kpi-value">${fInt(i.progress)}<small> / ${fInt(i.total)} ${t.unit}</small></div>
             <div class="kpi-cap">${pct}% пройдено${i.last ? ` · активность ${esc(daysAgo(i.last))}` : ''}</div></div>`
          : '<p>Размер неизвестен — впишите его в поле «Всего» выше через редактирование.</p>'}
      </div>
      ${advance()}
    </section>
    <section class="panel sp4 facts">
      <header><h2>О позиции</h2></header>
      <div class="kv"><span>${t.creator}</span><b>${esc(i.creator)}</b></div>
      <div class="kv"><span>Год</span><b class="num">${i.year || '—'}</b></div>
      <div class="kv"><span>Жанр</span><b>${esc(i.genre || '—')}</b></div>
      <div class="kv"><span>Добавлено</span><b class="num">${shortDate(i.added)}</b></div>
      <div class="kv"><span>Завершено</span><b class="num">${i.finished ? shortDate(i.finished) : '—'}</b></div>
    </section>
    <section class="panel sp4 card-col">
      <header><h2>Оценка</h2><span class="meta">${i.rating ? i.rating + ' из 5' : 'не оценено'}</span></header>
      <div class="stars" role="group" aria-label="Оценка от 1 до 5">
        ${[1, 2, 3, 4, 5].map((n) => `<button data-rate="${n}" class="${n <= i.rating ? 'on' : ''}" aria-label="${n} из 5">${n <= i.rating ? ICONS.starFill : ICONS.star}</button>`).join('')}
      </div>
      <p class="hint">Оценка попадает в среднюю по типам и в «Лучшее за год».</p>
      <div class="kv" style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid var(--rule);padding-top:14px">
        <span>В избранном</span>
        <input type="checkbox" class="switch" id="favSwitch" ${i.fav ? 'checked' : ''} aria-label="В избранном">
      </div>
      <div style="padding-top:14px"><button class="danger-text" id="delBtn">Удалить из полки</button></div>
    </section>
    <section class="panel sp12 notes">
      <header><h2>Заметка</h2><span class="meta">сохраняется сама</span></header>
      <textarea id="noteArea" placeholder="Где остановился, что запомнилось…">${esc(i.notes || '')}</textarea>
      <div class="saved-stamp" id="noteStamp" aria-live="polite"></div>
    </section>
  </div>`;
}

/* ---------- админ-раздел ---------- */
const ADMIN_TABS = [['dashboard', 'Обзор'], ['users', 'Пользователи'], ['shares', 'Публичные профили'], ['system', 'Система']];
function adminTabs() {
  return `<nav class="tabs" aria-label="Разделы админки">${ADMIN_TABS.map(([k, l]) =>
    `<a href="#/admin/${k}" ${state.route.tab === k ? 'aria-selected="true"' : ''}>${l}</a>`).join('')}</nav>`;
}
function viewAdmin() {
  const t = state.route.tab;
  const body = t === 'users' ? viewAdminUsers() : t === 'shares' ? viewAdminShares() : t === 'system' ? viewAdminSystem() : viewAdminDashboard();
  return `${adminTabs()}${body}`;
}
function viewAdminDashboard() {
  const us = adminData.users;
  const new7 = us.filter((u) => (TODAY - parse(u.registered)) / 86400000 <= 7).length;
  const itemsAll = us.reduce((s, u) => s + u.items.length, 0);
  const shares = adminData.shares.length;
  // регистрации по неделям, 10 недель
  const start = monday(TODAY), labels = [], values = [];
  for (let k = 9; k >= 0; k--) { labels.push(new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short' }).format(new Date(start.getTime() - 7 * 86400000 * k))); values.push(0); }
  for (const u of us) {
    const diff = Math.floor((monday(parse(u.registered)) - (start.getTime() - 9 * 7 * 86400000)) / (7 * 86400000));
    if (diff >= 0 && diff < 10) values[9 - diff]++;
  }
  const counts = {};
  for (const u of us) for (const i of u.items) counts[i.title] = (counts[i.title] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  const byType = Object.keys(TYPES).map((t) => ({ label: TYPES[t].many, value: us.reduce((s, u) => s + u.items.filter((i) => i.type === t).length, 0) }));
  const banned = us.filter((u) => u.banned).length;
  return `
  ${titleRow('Админ-панель', `${fInt(us.length)} пользователей · ${fInt(itemsAll)} позиций на всех полках · ${fInt(banned)} заблокировано`)}
  <div class="kpis" style="margin-bottom:var(--gap)">
    ${kpi('Пользователи', fInt(us.length), `${fInt(us.filter((u) => u.role === 'admin').length)} админов`, true)}
    ${kpi('Новые за 7 дней', fInt(new7), 'с прошлой недели')}
    ${kpi('Позиции', fInt(itemsAll), 'на всех полках')}
    ${kpi('Публичные ссылки', fInt(shares), `активных ${fInt(adminData.shares.filter((s) => s.active).length)}`)}
  </div>
  <div class="stats-grid">
    <section class="panel sp6"><header><h2>Регистрации по неделям</h2><span class="meta">10 недель</span></header><div class="chart" id="admRegs"></div></section>
    <section class="panel sp6"><header><h2>Самые популярные позиции</h2><span class="meta">у скольких на полке</span></header><div class="chart" id="admTop"></div></section>
    <section class="panel sp6"><header><h2>Типы медиа</h2><span class="meta">позиций в коллекциях</span></header><div class="chart" id="admTypes"></div></section>
    <section class="panel sp6">
      <header><h2>Быстрые действия</h2></header>
      <div style="display:grid;gap:10px">
        <button class="btn" data-admtab="users">Пользователи — ${fInt(us.length)}</button>
        <button class="btn" data-admtab="shares">Публичные профили — ${fInt(shares)}</button>
        <button class="btn" data-admtab="system">Экспорт и журнал действий</button>
      </div>
    </section>
  </div>`;
}
function viewAdminUsers() {
  const list = adminFilteredList();
  const c = {
    all: adminData.users.length,
    admin: adminData.users.filter((u) => u.role === 'admin').length,
    banned: adminData.users.filter((u) => u.banned).length,
    new: adminData.users.filter((u) => (TODAY - parse(u.registered)) / 86400000 <= 7).length,
    active: adminData.users.filter((u) => (TODAY - parse(u.lastSeen)) / 86400000 <= 7).length,
  };
  const card = (k, label, n) => `<button class="count-card" data-admfilter="${k}" aria-pressed="${state.route.tab === 'users' && adminState.filter === k}"><span class="l">${label}</span><span class="v">${fInt(n)}</span></button>`;
  return `
  ${titleRow('Пользователи', `Показано ${fInt(list.length)} из ${fInt(c.all)}`)}
  <div class="count-cards" role="group" aria-label="Фильтр пользователей">
    ${card('all', 'Все', c.all)}${card('admin', 'Админы', c.admin)}${card('banned', 'Заблокированы', c.banned)}${card('new', 'Новые за 7 дней', c.new)}${card('active', 'Активны за 7 дней', c.active)}
  </div>
  <div class="lib-tools">
    <label class="search">${ICONS.search}<input id="admSearch" type="search" placeholder="Имя, логин, почта…" aria-label="Поиск пользователей" value="${esc(adminState.q)}"></label>
  </div>
  <section class="panel">
    <header><h2>Аккаунты</h2><span class="meta num">${fInt(list.length)}</span></header>
    ${list.length ? `<div class="table-wrap"><table class="lib">
      <thead><tr><th aria-label="Аватар"></th><th>Пользователь</th><th>Роль и статус</th><th class="num">Полка</th><th class="num">Оценка</th><th>Был(а)</th></tr></thead>
      <tbody>${list.map((u) => {
        const st = adminUserStats(u);
        return `<tr tabindex="0" data-admin="${u.id}">
          <td class="c-cover"><span class="ava" style="width:32px;height:32px;border-radius:50%;background:var(--pill-acc-bg);color:var(--pill-acc-ink);display:grid;place-content:center;font-size:12px;font-weight:600">${esc(u.name[0])}</span></td>
          <td class="c-name"><span class="who"><b>${esc(u.name)}</b><span>${esc(u.username)} · ${esc(u.email)}</span></span></td>
          <td class="c-status" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${u.role === 'admin' ? '<span class="pill acc">Админ</span>' : '<span style="color:var(--faint);font-size:13px">Пользователь</span>'}${u.banned ? '<span class="pill neg">Заблокирован</span>' : '<span style="color:var(--faint);font-size:13px">Активен</span>'}</td>
          <td class="num c-prog prog"><span class="t">${fInt(st.doing)}<small> в работе</small></span><span class="t" style="color:var(--faint)">${fInt(st.done)}<small> завершено · ${fInt(st.all)} всего</small></span></td>
          <td class="num c-rating">${st.avg == null ? dash : fDec(st.avg)}</td>
          <td class="c-added num" style="color:var(--faint);font-size:13px">${esc(daysAgo(u.lastSeen))}</td>
        </tr>`;
      }).join('')}</tbody>
    </table></div><div class="total-line">Нажмите на строку, чтобы открыть карточку пользователя</div>`
      : '<div class="empty">Под фильтры никто не попал. <button class="card-link" id="admClear">Сбросить</button></div>'}
  </section>
  <div class="drawer-scrim" id="drawerScrim" hidden></div>
  <aside class="drawer" id="userDrawer" aria-label="Карточка пользователя" hidden></aside>`;
}
function fillDrawer(id) {
  const u = adminData.users.find((x) => x.id === id);
  const dr = $('#userDrawer');
  if (!u || !dr) { closeDrawer(); return; }
  const st = adminUserStats(u);
  const me = u.role === 'admin';
  dr.innerHTML = `
  <header style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
    <b style="font-size:16px;font-weight:600">Карточка</b><span class="spacer" style="flex:1"></span>
    <button class="icon-btn" id="drawerClose" aria-label="Закрыть">${ICONS.x}</button>
  </header>
  <div style="display:flex;gap:12px;align-items:center">
    <span class="ava" style="width:44px;height:44px;border-radius:50%;background:var(--pill-acc-bg);color:var(--pill-acc-ink);display:grid;place-content:center;font-size:16px;font-weight:600">${esc(u.name[0])}</span>
    <div><b style="font-size:16px;font-weight:600">${esc(u.name)}</b>
    <div style="color:var(--faint);font-size:12px;margin-top:2px">${esc(u.username)} · ${esc(u.email)}</div></div>
    <div style="margin-left:auto;display:grid;gap:6px;justify-items:end">${u.role === 'admin' ? '<span class="pill acc">Админ</span>' : ''}${u.banned ? '<span class="pill neg">Заблокирован</span>' : ''}</div>
  </div>
  <div class="kpis" style="margin:16px 0">${kpi('Позиций', fInt(st.all), '')}${kpi('В работе', fInt(st.doing), '')}${kpi('Завершено', fInt(st.done), '')}${kpi('Оценка', st.avg == null ? '—' : fDec(st.avg), 'из 5')}</div>
  <div class="kv"><span>Регистрация</span><b class="num">${esc(shortDate(u.registered))}</b></div>
  <div class="kv"><span>Был(а) на сайте</span><b class="num">${esc(daysAgo(u.lastSeen))}</b></div>
  <h3 style="font-size:14px;font-weight:600;margin:18px 0 8px">Полка — ${fInt(st.all)}</h3>
  <div style="max-height:260px;overflow:auto;display:grid;gap:2px">
    ${u.items.map((i) => `<div class="row" style="min-height:44px;padding:4px 0">${cover(i, 's')}<span class="who"><b style="font-weight:500;font-size:13px">${esc(i.title)}</b><span>${TYPES[i.type].one.toLowerCase()} · ${fInt(i.progress)}/${fInt(i.total)} ${TYPES[i.type].unit}</span></span><span style="margin-left:auto">${pill(i.status)}</span></div>`).join('')}
  </div>
  <h3 style="font-size:14px;font-weight:600;margin:18px 0 10px">Действия</h3>
  <div style="display:grid;gap:8px">
    ${u.banned
      ? `<button class="btn" id="admUnban">Разблокировать</button><p class="hint">Причина блокировки: ${esc(u.bannedReason || '—')}</p>`
      : `<button class="btn" id="admBan">Заблокировать</button>`}
    ${u.role === 'admin'
      ? `<button class="btn" id="admDemote" ${u.id === 'u1' ? 'disabled title="Нельзя снять с основного админа"' : ''}>Снять права админа</button>`
      : `<button class="btn" id="admPromote">Сделать админом</button>`}
    <button class="btn" id="admClearShelf">Очистить полку (${fInt(st.all)})</button>
    <button class="btn" id="admShareLink" data-go="#p=${userShareCode(u) || ''}" ${userShareCode(u) ? '' : 'disabled title="Пользователь не публиковал профиль"'}>Открыть публичный профиль</button>
    <button class="danger-text" id="admDelete" style="text-align:left">Удалить аккаунт навсегда</button>
    <div id="admDeleteZone" style="display:none;gap:8px">
      <input class="input" id="admDeleteInput" placeholder="Введите «${esc(u.name)}» для подтверждения" aria-label="Подтверждение удаления">
      <button class="btn" id="admDeleteGo" style="border-color:var(--negative);color:var(--negative)">Удалить</button>
    </div>
  </div>`;
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#admBan')?.addEventListener('click', () => { u.banned = true; u.bannedReason = 'Заблокирован модератором'; adminLog('ban', u.name); saveAdmin(); fillDrawer(id); rerenderAdminUsers(); });
  $('#admUnban')?.addEventListener('click', () => { u.banned = false; u.bannedReason = ''; adminLog('unban', u.name); saveAdmin(); fillDrawer(id); rerenderAdminUsers(); });
  $('#admPromote')?.addEventListener('click', () => { u.role = 'admin'; adminLog('promote', u.name); saveAdmin(); fillDrawer(id); rerenderAdminUsers(); });
  $('#admDemote')?.addEventListener('click', () => { if (u.id === 'u1') return; u.role = 'user'; adminLog('demote', u.name); saveAdmin(); fillDrawer(id); rerenderAdminUsers(); });
  let clearArmed = false;
  $('#admClearShelf').addEventListener('click', (e) => {
    if (!clearArmed) { clearArmed = true; e.currentTarget.textContent = 'Точно очистить? Нажмите ещё раз'; setTimeout(() => { clearArmed = false; e.currentTarget.textContent = `Очистить полку (${fInt(st.all)})`; }, 3000); return; }
    u.items = []; adminLog('clear_shelf', u.name); saveAdmin(); fillDrawer(id); rerenderAdminUsers();
  });
  $('#admDelete')?.addEventListener('click', () => {
    const z = $('#admDeleteZone'); z.style.display = 'grid'; $('#admDeleteInput').focus();
  });
  $('#admDeleteGo')?.addEventListener('click', () => {
    if ($('#admDeleteInput').value.trim() !== u.name) { $('#admDeleteInput').style.borderColor = 'var(--negative)'; return; }
    adminData.users = adminData.users.filter((x) => x.id !== u.id);
    adminLog('delete_user', u.name); saveAdmin(); closeDrawer(); render();
  });
}
function closeDrawer() {
  adminState.drawer = null;
  const dr = $('#userDrawer'); if (dr) { dr.classList.remove('open'); setTimeout(() => { dr.hidden = true; }, 200); }
  const sc = $('#drawerScrim'); if (sc) { sc.classList.remove('on'); setTimeout(() => { sc.hidden = true; }, 200); }
}
function openDrawer(id) {
  adminState.drawer = id;
  fillDrawer(id);
  const dr = $('#userDrawer'), sc = $('#drawerScrim');
  if (!dr) return;
  dr.hidden = false; sc.hidden = false;
  void dr.offsetWidth;                          // кадр на стартовое состояние — чтобы анимация была
  dr.classList.add('open'); sc.classList.add('on');
}
function rerenderAdminUsers() {
  if (state.route.tab !== 'users') { render(); return; }
  const panel = $('#view section.panel');
  if (!panel) { render(); return; }
  render();
}
function viewAdminShares() {
  const shares = adminData.shares;
  return `
  ${titleRow('Публичные профили', `${fInt(shares.filter((s) => s.active).length)} активных из ${fInt(shares.length)}`)}
  <section class="panel">
    <header><h2>Ссылки-снимки</h2><span class="meta num">${fInt(shares.length)}</span></header>
    ${shares.length ? `<div class="table-wrap"><table class="lib">
      <thead><tr><th>Код</th><th>Владелец</th><th>Создан</th><th class="num">Просмотры</th><th>Состав</th><th>Статус</th><th></th></tr></thead>
      <tbody>${shares.map((s) => `<tr tabindex="0" data-sharecode="${esc(s.code)}">
        <td class="c-name num" style="font-family:ui-monospace,monospace;font-size:13px">${esc(s.code)}</td>
        <td><span class="who"><b>${esc(s.owner)}</b><span>@${esc(s.ownerUsername)}</span></span></td>
        <td class="num" style="color:var(--faint);font-size:13px">${esc(shortDate(s.created))}</td>
        <td class="num">${fInt(s.views)}</td>
        <td><span style="font-size:13px;color:var(--muted)">${[s.includeTodo ? 'план' : '', s.includeNotes ? 'заметки' : ''].filter(Boolean).join(' · ') || 'только полка'}</span></td>
        <td>${s.active ? '<span class="pill pos">Активна</span>' : '<span class="pill neg">Отозвана</span>'}</td>
        <td class="num"><button class="btn ghost" data-revoke="${esc(s.code)}" style="height:30px;padding:0 10px">${s.active ? 'Отозвать' : 'Вернуть'}</button></td>
      </tr>`).join('')}</tbody>
    </table></div>` : '<div class="empty">Пока никто не публиковал профиль.</div>'}
  </section>`;
}
function viewAdminSystem() {
  let bytes = 0; const rows = [];
  for (let k = 0; k < localStorage.length; k++) {
    const key = localStorage.key(k), v = localStorage.getItem(key) || '';
    const b = (key.length + v.length) * 2; bytes += b;
    if (b > 512) rows.push({ key, b });
  }
  rows.sort((a, b) => b.b - a.b);
  return `
  ${titleRow('Система', 'Резервные копии, демо-данные и журнал действий модераторов')}
  <div class="stats-grid">
    <section class="panel sp6">
      <header><h2>Резервная копия всего</h2><span class="meta">пользователи, полки, профили</span></header>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
        <button class="btn" id="admExportAll">Экспорт JSON</button>
        <label class="btn" style="cursor:pointer">Импорт JSON<input type="file" id="admImportAll" accept="application/json" hidden></label>
      </div>
      <p class="hint" style="margin-top:12px">Файл содержит аккаунты и их полки — храните как пароль.</p>
    </section>
    <section class="panel sp6">
      <header><h2>Демо-данные</h2><span class="meta">генератор</span></header>
      <p style="font-size:13px">Пересоздать 40 пользователей и их полки заново. Текущие демо-аккаунты и журнал будут заменены.</p>
      <div style="margin-top:14px"><button class="danger-text" id="admRegen">Пересоздать демо-данные</button></div>
    </section>
    <section class="panel sp6">
      <header><h2>Хранилище</h2><span class="meta num">${fInt(Math.round(bytes / 1024))} КБ из ~5 000</span></header>
      ${rows.slice(0, 5).map((r) => `<div class="kv"><span>${esc(r.key)}</span><b class="num">${fInt(Math.round(r.b / 1024))} КБ</b></div>`).join('')}
    </section>
    <section class="panel sp6">
      <header><h2>Журнал действий</h2><span class="meta">последние ${Math.min(10, adminData.audit.length)}</span></header>
      ${adminData.audit.length ? adminData.audit.slice(0, 10).map((a) => `<div class="kv"><span>${esc(a.action)} · ${esc(a.target)}</span><b class="num" style="color:var(--faint);font-weight:400">${esc(shortDate(a.at))}</b></div>`).join('')
        : '<div class="empty">Действий модераторов пока не было.</div>'}
    </section>
  </div>`;
}

/* ---------- друзья ---------- */
function viewFriends() {
  const incoming = friendsState.incoming.map(friendUser).filter(Boolean);
  const friends = friendsOf();
  const known = new Set([...friendsState.friends, ...friendsState.incoming, ...friendsState.outgoing]);
  const q = friendsState.findQ.trim().toLowerCase();
  const found = adminData.users.filter((u) => !known.has(u.id) &&
    (!q || `${u.name} ${u.username}`.toLowerCase().includes(q))).slice(0, 6);
  const feed = friendsOf().flatMap((u) => u.items.filter((i) => i.status === 'done' && i.finished).map((i) => ({ u, i })))
    .sort((a, b) => b.i.finished.localeCompare(a.i.finished)).slice(0, 8);
  return `
  ${titleRow('Друзья', `${fInt(friends.length)} друзей · ${fInt(incoming.length)} заявок ждут ответа`)}
  ${incoming.length ? `
  <section class="panel" style="margin-bottom:var(--gap)">
    <header><h2>Заявки в друзья</h2><span class="meta num">${fInt(incoming.length)}</span></header>
    ${incoming.map((u) => `<div class="row" style="min-height:52px">
      <span class="ava" style="width:36px;height:36px;border-radius:50%;background:var(--pill-acc-bg);color:var(--pill-acc-ink);display:grid;place-content:center;font-size:13px;font-weight:600">${esc(u.name[0])}</span>
      <span class="who"><b>${esc(u.name)}</b><span>@${esc(u.username)} · ${fInt(u.items.length)} позиций на полке</span></span>
      <span class="spacer" style="flex:1"></span>
      <button class="btn" data-accept="${u.id}">Принять</button>
      <button class="btn ghost" data-decline="${u.id}">Отклонить</button>
    </div>`).join('')}
  </section>` : ''}
  <section class="panel" style="margin-bottom:var(--gap)">
    <header><h2>Мои друзья</h2><span class="meta num">${fInt(friends.length)}</span></header>
    ${friends.length ? friends.map((u) => {
      const st = adminUserStats(u);
      return `<div class="row" style="min-height:56px">
        <span class="ava" style="width:36px;height:36px;border-radius:50%;background:var(--pill-acc-bg);color:var(--pill-acc-ink);display:grid;place-content:center;font-size:13px;font-weight:600">${esc(u.name[0])}</span>
        <span class="who"><b>${esc(u.name)}</b><span>полка: ${fInt(st.doing)} в работе · ${fInt(st.done)} завершено</span></span>
        <span class="spacer" style="flex:1"></span>
        <button class="btn" data-open="${u.id}">Полка</button>
        <button class="btn ghost" data-unfriend="${u.id}" aria-label="Удалить из друзей">${ICONS.x}</button>
      </div>`;
    }).join('') : '<div class="empty">Пока никого. Найдите друзей ниже — в демо заявки принимаются сразу.</div>'}
  </section>
  <section class="panel" style="margin-bottom:var(--gap)">
    <header><h2>Лента друзей</h2><span class="meta">завершено недавно</span></header>
    ${feed.length ? feed.map((f) => `<div class="row" style="min-height:48px">
      ${cover(f.i, 'm')}
      <span class="who"><b>${esc(f.i.title)}</b><span>${esc(f.u.name)} · ${TYPES[f.i.type].one.toLowerCase()} · ${esc(shortDate(f.i.finished))}</span></span>
      <span class="val num">${f.i.rating ? `${f.i.rating}<small style="color:var(--faint)"> / 5</small>` : dash}</span>
    </div>`).join('') : '<div class="empty">Друзья ещё ничего не завершили.</div>'}
  </section>
  <section class="panel">
    <header><h2>Найти друзей</h2><span class="meta">в демо-каталоге ${fInt(adminData.users.length)}</span></header>
    <label class="search" style="margin-bottom:var(--sp-2)">${ICONS.search}<input id="friendFind" type="search" placeholder="Имя или логин…" aria-label="Поиск друзей" value="${esc(friendsState.findQ)}"></label>
    ${found.length ? found.map((u) => `<div class="row" style="min-height:48px">
      <span class="ava" style="width:32px;height:32px;border-radius:50%;background:var(--raised);color:var(--muted);display:grid;place-content:center;font-size:12px;font-weight:600">${esc(u.name[0])}</span>
      <span class="who"><b>${esc(u.name)}</b><span>@${esc(u.username)}</span></span>
      <span class="spacer" style="flex:1"></span>
      <button class="btn" data-add="${u.id}">Добавить</button>
    </div>`).join('') : `<div class="empty">${q ? 'Никого не нашлось — попробуйте другое имя.' : 'Все пользователи каталога уже у вас в друзьях или в заявках.'}</div>`}
  </section>`;
}
function viewFriend(id) {
  const u = friendUser(id);
  if (!u) return `<a class="back-link" href="#/friends">${ICONS.back}Друзья</a><div class="empty">Пользователь не найден — возможно, удалил аккаунт.</div>`;
  return `
  <a class="back-link" href="#/friends">${ICONS.back}Друзья</a>
  ${titleRow(`${u.name}`, `Полка друга · ${fInt(u.items.length)} позиций`)}
  ${pubBody(u.items, { showTodo: true })}`;
}

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('p=')) {
    const data = decodeShare(h.slice(2));
    return { view: 'public', code: h.slice(2), data };
  }
  const [seg, id] = h.split('/');
  if (seg === 'item' && id) return { view: 'item', id };
  if (seg === 'friend' && id) return { view: 'friend', id };
  if (seg === 'friends') return { view: 'friends' };
  if (seg === 'admin') return { view: 'admin', tab: ['dashboard', 'users', 'shares', 'system'].includes(id) ? id : 'dashboard' };
  if (['overview', 'library', 'stats', 'share'].includes(seg)) return { view: seg };
  return { view: 'overview' };
}
function render() {
  state.route = parseHash();
  const app = $('#app') || document.body;
  const view = state.route.view;
  const guest = view === 'public';
  const views = { overview: viewOverview, library: viewLibrary, stats: viewStats, share: viewShare, item: () => viewDetail(state.route.id), public: () => viewPublic(), admin: () => viewAdmin(), friends: viewFriends, friend: () => viewFriend(state.route.id) };
  if (guest) {
    // гостевая страница — без сайдбара и шапки: одна колонка по центру
    const d = state.route.data;
    document.title = d ? `${d.name} — Полкушка` : 'Полкушка';
    app.className = '';
    app.innerHTML = `
      <main class="pub-page" id="view">${views[view]()}</main>
      <button class="icon-btn pub-theme" id="themeBtn" aria-label="Сменить тему" title="Сменить тему">${THEME.get() === 'dark' ? ICONS.sun : ICONS.moon}</button>`;
  } else {
    app.className = 'app';
    app.innerHTML = shell(view === 'item' ? 'library' : view === 'admin' ? 'admin' : view === 'friend' ? 'friends' : view);
    $('#view').innerHTML = views[view]();
  }
  bindShell(); bindView();
  drawCharts();
  window.scrollTo(0, 0);
}

function adminEscClose(e) { if (e.key === 'Escape' && adminState.drawer) closeDrawer(); }
function rerenderAdminTable() {
  const panel = $('#view section.panel');
  const list = adminFilteredList();
  const head = panel?.querySelector('header .meta');
  if (head) head.textContent = fInt(list.length);
  const tb = panel?.querySelector('tbody');
  if (!tb) return;
  tb.innerHTML = list.map((u) => {
    const st = adminUserStats(u);
    return `<tr tabindex="0" data-admin="${u.id}">
      <td class="c-cover"><span class="ava" style="width:32px;height:32px;border-radius:50%;background:var(--pill-acc-bg);color:var(--pill-acc-ink);display:grid;place-content:center;font-size:12px;font-weight:600">${esc(u.name[0])}</span></td>
      <td class="c-name"><span class="who"><b>${esc(u.name)}</b><span>${esc(u.username)} · ${esc(u.email)}</span></span></td>
      <td class="c-status" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${u.role === 'admin' ? '<span class="pill acc">Админ</span>' : '<span style="color:var(--faint);font-size:13px">Пользователь</span>'}${u.banned ? '<span class="pill neg">Заблокирован</span>' : '<span style="color:var(--faint);font-size:13px">Активен</span>'}</td>
      <td class="num c-prog prog"><span class="t">${fInt(st.doing)}<small> в работе</small></span><span class="t" style="color:var(--faint)">${fInt(st.done)}<small> завершено · ${fInt(st.all)} всего</small></span></td>
      <td class="num c-rating">${st.avg == null ? dash : fDec(st.avg)}</td>
      <td class="c-added num" style="color:var(--faint);font-size:13px">${esc(daysAgo(u.lastSeen))}</td>
    </tr>`;
  }).join('');
  const tr = panel.querySelector('.total-line');
  if (tr) tr.textContent = 'Нажмите на строку, чтобы открыть карточку пользователя';
  $$('tr[data-admin]').forEach((row) => {
    row.addEventListener('click', () => openDrawer(row.dataset.admin));
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(row.dataset.admin); } });
  });
}
function drawCharts() {
  const el = (id) => document.getElementById(id);
  if (el('chartWeeks')) {
    const wk = weeklyBins(10);
    const cur = wk.values.length - 1;
    const hl = wk.values[cur] > 0 ? cur : wk.values.indexOf(Math.max(...wk.values));
    Charts.bars(el('chartWeeks'), { labels: wk.labels, values: wk.values, highlight: hl, height: 250, format: fInt });
    el('chartWeeks').setAttribute('aria-label', 'Завершённые позиции по неделям, последние 10 недель');
  }
  if (el('genresChart')) {
    Charts.barList(el('genresChart'), genreCounts(), { thin: true, format: fInt });
  }
  if (el('goalsChart')) {
    Charts.plan(el('goalsChart'), goalsData(), { format: fInt, note: (r) => r.spent >= r.planned ? 'цель взята' : `${fInt(r.planned - r.spent)} осталось` });
  }
  if (el('shareRing')) {
    const s = statsAll();
    Charts.ring(el('shareRing'), { value: s.doneTotal / s.counts.all, label: `${Math.round((s.doneTotal / s.counts.all) * 100)}%`, sub: 'завершено' });
  }
  if (el('monthsChart')) {
    const m = monthBins();
    Charts.line(el('monthsChart'), { labels: m.labels, series: [{ name: 'Завершено', values: m.values }], height: 330, format: fInt });
  }
  if (el('avgChart')) {
    const rows = Object.keys(TYPES).map((t) => ({ label: TYPES[t].many, value: avg(items.filter((i) => i.type === t)) })).filter((r) => r.value != null);
    if (rows.length) Charts.barList(el('avgChart'), rows, { thin: true, format: fDec });
    else el('avgChart').innerHTML = '<div class="empty">Оценок пока нет — откройте позицию и поставьте первую.</div>';
  }
  if (el('progRing')) {
    const i = items.find((x) => x.id === state.route.id);
    const pct = i.total ? i.progress / i.total : 0;
    Charts.ring(el('progRing'), { value: pct, label: `${Math.round(pct * 100)}%`, sub: 'пройдено' });
  }
  if (el('pubWeeks')) {
    const list = state.route.data ? state.route.data.list
      : state.route.view === 'friend' ? (friendUser(state.route.id)?.items || [])
      : [];
    const wk = weeklyBins(10, list);
    const cur = wk.values.length - 1;
    const hl = wk.values[cur] > 0 ? cur : wk.values.indexOf(Math.max(...wk.values));
    Charts.bars(el('pubWeeks'), { labels: wk.labels, values: wk.values, highlight: hl, height: 210, format: fInt });
    el('pubWeeks').setAttribute('aria-label', 'Завершённые позиции по неделям на момент ссылки');
  }
  if (el('admRegs')) {
    const start = monday(TODAY), labels = [], values = [];
    for (let k = 9; k >= 0; k--) { labels.push(new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short' }).format(new Date(start.getTime() - 7 * 86400000 * k))); values.push(0); }
    for (const u of adminData.users) {
      const diff = Math.floor((monday(parse(u.registered)) - (start.getTime() - 9 * 7 * 86400000)) / (7 * 86400000));
      if (diff >= 0 && diff < 10) values[9 - diff]++;
    }
    const hl = values[values.length - 1] > 0 ? values.length - 1 : values.indexOf(Math.max(...values));
    Charts.bars(el('admRegs'), { labels, values, highlight: hl, height: 210, format: fInt });
  }
  if (el('admTop')) {
    const counts = {};
    for (const u of adminData.users) for (const i of u.items) counts[i.title] = (counts[i.title] || 0) + 1;
    Charts.barList(el('admTop'), Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value })), { thin: true, format: fInt });
  }
  if (el('admTypes')) {
    Charts.barList(el('admTypes'), Object.keys(TYPES).map((t) => ({ label: TYPES[t].many, value: adminData.users.reduce((s, u) => s + u.items.filter((i) => i.type === t).length, 0) })), { thin: true, format: fInt });
  }
}
function goalsData() {
  return Object.entries(TYPES).map(([t, v]) => ({
    label: v.many,
    planned: v.goal,
    spent: items.filter((i) => i.type === t && i.status === 'done' && i.finished && i.finished.startsWith('2026')).length,
  }));
}

/* ---------- публичный профиль ---------- */
function pubBody(list, { preview = false, showTodo = null, meta = "" } = {}) {
  const s = statsAll(list);
  const hiddenTodo = showTodo === false;
  const shelf = doing(list).slice(0, 8);
  const wk = weeklyBins(10, list);
  const hl = wk.values[wk.values.length - 1] > 0 ? wk.values.length - 1 : wk.values.indexOf(Math.max(...wk.values));
  const ORDER = ['doing', 'paused', 'todo', 'done', 'dropped'];
  const rows = [...list].sort((a, b) => (ORDER.indexOf(a.status) - ORDER.indexOf(b.status)) || a.title.localeCompare(b.title));
  const cell = (i) => {
    const pct = i.total ? Math.round((i.progress / i.total) * 100) : 0;
    return `<div class="cell">${cover(i, 'l')}
      <span class="track"><i style="width:${pct}%"></i></span>
      <span class="cap num">${i.total ? `<span>${fInt(i.progress)} / ${fInt(i.total)} ${TYPES[i.type].unit}</span>` : '<span>—</span>'}<span>${i.last || i.finished ? '' : ''}</span></span>
    </div>`;
  };
  return `
  ${preview ? '' : ''}
  <div class="kpis" style="margin-bottom:var(--gap)">
    ${kpi('В работе', fInt(s.doing), `из ${fInt(s.counts.all)} позиций`, true)}
    ${kpi('Завершено за год', fInt(s.doneYear), 'с 1 января 2026')}
    ${hiddenTodo ? kpi('Запланировано', '—', 'скрыто владельцем') : kpi('Запланировано', fInt(s.todo), 'ждут очереди')}
    ${kpi('Средняя оценка', s.avgRating == null ? '—' : fDec(s.avgRating), 'у завершённых из 5')}
  </div>
  <section class="panel">
    <header><h2>Сейчас на полке</h2><span class="meta">${fInt(s.doing)} в работе</span></header>
    ${shelf.length ? `<div class="shelf">${shelf.map(cell).join('')}</div>`
      : '<div class="empty">На момент ссылки ничего не читалось и не игралось — всё завершено.</div>'}
  </section>
  <section class="panel" style="margin-top:var(--gap)">
    <header><h2>Завершено по неделям</h2><span class="meta">${meta ? "10 недель · " + meta : "10 недель"}</span></header>
    <div class="chart" id="pubWeeks"></div>
  </section>
  <section class="panel" style="margin-top:var(--gap)">
    <header><h2>Вся полка</h2><span class="meta num">${fInt(list.length)} позиций</span></header>
    <div class="table-wrap"><table class="lib">
      <thead><tr>
        <th aria-label="Обложка"></th><th>Название</th><th>Статус</th>
        <th class="num"><span>Прогресс</span></th><th class="num"><span>Оценка</span></th>
      </tr></thead>
      <tbody>
      ${rows.map((i) => `<tr style="cursor:default">
        <td class="c-cover">${cover(i, 's')}</td>
        <td class="c-name"><span class="who"><b>${esc(i.title)}</b><span>${esc(i.creator)}${i.year ? ' · ' + esc(String(i.year)) : ''}</span></span></td>
        <td class="c-status">${pill(i.status)}</td>
        <td class="c-prog num prog ${i.total ? '' : 'na'}">
          <span class="t">${i.total ? `${fInt(i.progress)} <small>/ ${fInt(i.total)} ${TYPES[i.type].unit}</small>` : dash}</span>
          ${i.total ? `<span class="track"><i style="width:${Math.round((i.progress / i.total) * 100)}%"></i></span>` : ''}
        </td>
        <td class="c-rating num">${rateVal(i)}</td>
      </tr>`).join('')}
      </tbody>
    </table></div>
  </section>`;
}
function viewPublic() {
  const d = state.route.data;
  if (!d) return `<div class="empty">Ссылка повреждена или устарела — попросите свежую ссылку из «Публичного профиля» Полкушки.</div>`;
  const s = statsAll(d.list);
  return `
  <header class="pub-head">
    <div class="brand">${BRAND}<b>Полкушка</b></div>
    <h1>${esc(d.name)}</h1>
    <p class="sub">Личная полка · ${fInt(s.counts.all)} позиций · снимок от ${shortDate(d.date)} · для свежих данных попросите новую ссылку</p>
  </header>
  ${pubBody(d.list, { showTodo: d.showTodo, meta: "к моменту ссылки" })}
  <section class="panel" style="margin-top:var(--gap)">
    <div class="data-row">
      <p style="font-size:13px;max-width:60ch">Это снимок, а не живой сайт: полка заморожена на момент ссылки. Свою Полкушку собирают так же — это статичная страница без регистрации.</p>
    </div>
  </section>`;
}
function viewShare() {
  const code = encodeShare(items);
  const url = shareUrl(code);
  const preview = decodeShare(code);
  const todoN = todo().length;
  return `
  ${titleRow('Публичный профиль', 'Ссылка — это снимок полки: что в неё зашито, то и увидят. Изменили полку — скопируйте ссылку заново.',
    `<button class="btn primary" id="copyLink">${ICONS.share}Скопировать ссылку</button>`)}
  <div class="stats-grid">
    <section class="panel sp8">
      <header><h2>Что войдёт в ссылку</h2><span class="meta">размер ссылки ~${Math.ceil(code.length / 1024)} КБ</span></header>
      <div class="field"><label for="shareName">Как вас представить</label><input class="input" id="shareName" value="${esc(sharePrefs.name)}" maxlength="40"></div>
      <div style="display:grid;gap:14px;margin-top:16px;max-width:440px">
        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer">
          <span style="font-size:14px">Показывать запланированное <span class="meta num">${fInt(todoN)}</span></span>
          <input type="checkbox" class="switch" id="shTodo" ${sharePrefs.showTodo ? 'checked' : ''}>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer">
          <span style="font-size:14px">Показывать заметки</span>
          <input type="checkbox" class="switch" id="shNotes" ${sharePrefs.showNotes ? 'checked' : ''}>
        </label>
      </div>
      <p class="hint" style="margin-top:16px">Всегда входит: обложки, статусы, прогресс, оценки, завершённое за год и график по неделям. Заметки выключены по умолчанию — там бывает личное.</p>
      <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
        <button class="btn" id="guestBtn">Открыть как гость</button>
        <span class="saved-stamp" id="shareStamp" aria-live="polite" style="align-self:center"></span>
      </div>
    </section>
    <section class="panel sp4">
      <header><h2>Как это работает</h2></header>
      <div class="kv"><span>Данные</span><b>внутри ссылки</b></div>
      <div class="kv"><span>Сервер</span><b>не нужен</b></div>
      <div class="kv"><span>Обновление</span><b>новая ссылка</b></div>
      <div class="kv"><span>Правки у друга</span><b>невозможны</b></div>
      <p class="hint" style="margin-top:14px">Подходит для шапки стрима: откройте ссылку во втором окне OBS — гостевой вид ничего не редактирует.</p>
    </section>
    <section class="panel sp12">
      <header><h2>Предпросмотр</h2><span class="meta">то, что увидят по ссылке</span></header>
      ${preview ? pubBody(preview.list, { preview: true, showTodo: preview.showTodo }) : '<div class="empty">Предпросмотр недоступен.</div>'}
    </section>
  </div>`;
}
function bindShell() {
  const side = $('#sidebar'), scrim = $('#scrim'), btn = $('#menuBtn');
  const closeMenu = () => { side.classList.remove('open'); scrim.hidden = true; scrim.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); };
  btn?.addEventListener('click', () => {
    const open = !side.classList.contains('open');
    side.classList.toggle('open', open); scrim.hidden = !open; scrim.classList.toggle('on', open);
    btn.setAttribute('aria-expanded', String(open));
  });
  scrim?.addEventListener('click', closeMenu);
  $$('#sidebar .nav-item').forEach((a) => a.addEventListener('click', closeMenu));

  const dlg = $('#addDialog');
  // клик по затемнению (вне формы) закрывает окно; Esc закрывает сам <dialog>
  dlg?.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  const lockScroll = (on) => { document.documentElement.style.overflow = on ? 'hidden' : ''; };
  dlg?.addEventListener('close', () => lockScroll(false));
  $('#addBtn')?.addEventListener('click', () => {
    const sel = $('#f-type'), l = $('#l-creator');
    const syncCreator = () => { l.textContent = TYPES[sel.value].creator; $('#u-total').textContent = TYPES[sel.value].unit; };
    sel.addEventListener('change', syncCreator); syncCreator();
    dlg.showModal();
    lockScroll(true);
  });
  $('#addCancel')?.addEventListener('click', () => dlg.close());
  $('#addForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const type = f.get('type'), total = parseInt(f.get('total'), 10) || 0;
    const status = f.get('status');
    items.unshift({
      id: 'i' + Date.now().toString(36), type,
      title: String(f.get('title')).trim(), creator: String(f.get('creator')).trim() || '—',
      year: parseInt(f.get('year'), 10) || '', genre: String(f.get('genre')).trim() || '',
      total, progress: status === 'done' && total ? total : 0,
      status, rating: 0, added: todayIso, finished: status === 'done' ? todayIso : null,
      last: status === 'doing' ? todayIso : null, fav: false, notes: '',
    });
    save(); dlg.close(); e.target.reset();
    location.hash = '#/library'; render();
  });

  const ts = $('#topSearch');
  ts?.addEventListener('input', () => {
    state.filters.q = ts.value;
    if (state.route.view !== 'library') { location.hash = '#/library'; }
    else { const lb = $('#libSearch'); if (lb && lb.value !== ts.value) lb.value = ts.value; rerenderList(); }
  });

  $('#themeBtn')?.addEventListener('click', () => { THEME.set(THEME.get() === 'dark' ? 'light' : 'dark'); render(); });
}
function rerenderList() {
  // мягкая перерисовка таблицы библиотеки без сброса фокуса в поиске
  const panel = $('#view section.panel');
  if (!panel || state.route.view !== 'library') { render(); return; }
  const s = statsAll();
  const list = filteredList();
  const { type, status } = state.filters;
  const head = panel.querySelector('header');
  if (head) head.querySelector('.meta').textContent = `показано ${fInt(list.length)} из ${fInt(s.counts.all)}`;
  const old = panel.querySelector('.table-wrap, .empty');
  if (!old) return;
  if (!list.length) {
    old.outerHTML = '<div class="empty">Под фильтры ничего не попало. <button class="card-link" id="clearFilters">Сбросить фильтры</button></div>';
    $('#clearFilters')?.addEventListener('click', () => { state.filters = { type: 'all', status: 'all', q: '' }; render(); });
    return;
  }
  if (old.classList.contains('empty')) { render(); return; }
  old.querySelector('tbody').innerHTML = list.map((i) => {
    const t = TYPES[i.type], pct = i.total ? Math.round((i.progress / i.total) * 100) : null;
    return `<tr tabindex="0" data-go="#/item/${i.id}">
      <td class="c-cover">${cover(i, 's')}</td>
      <td class="c-name"><span class="who"><b>${esc(i.title)}</b><span>${esc(i.creator)} · ${esc(String(i.year || ''))}</span></span></td>
      <td class="c-status">${pill(i.status)}</td>
      <td class="c-prog num prog ${pct == null ? 'na' : ''}">
        <span class="t">${i.total ? `${fInt(i.progress)} <small>/ ${fInt(i.total)} ${t.unit}</small>` : dash}</span>
        ${pct != null ? `<span class="track"><i style="width:${pct}%"></i></span>` : ''}
      </td>
      <td class="c-rating num">${rateVal(i)}</td>
      <td class="c-added num" style="color:var(--faint);font-size:13px">${shortDate(i.added)}</td>
    </tr>`;
  }).join('');
}

/* ---------- события вьюх ---------- */
function bindView() {
  // переход по клику/Enter
  $$('[data-go]').forEach((n) => {
    n.addEventListener('click', () => { location.hash = n.dataset.go; });
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); location.hash = n.dataset.go; } });
  });

  const view = state.route.view;

  if (view === 'library') {
    $$('.count-card').forEach((b) => b.addEventListener('click', () => { state.filters.type = b.dataset.type; render(); }));
    $$('.segmented [data-status]').forEach((b) => b.addEventListener('click', () => { state.filters.status = b.dataset.status; render(); }));
    $$('th button[data-sort]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.sort;
      state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : (k === 'title' ? 1 : -1) };
      render();
    }));
    const lb = $('#libSearch');
    lb?.addEventListener('input', () => { state.filters.q = lb.value; const ts = $('#topSearch'); if (ts && ts.value !== lb.value) ts.value = lb.value; rerenderList(); });
    $('#exportBtn')?.addEventListener('click', exportJson);
    $('#importFile')?.addEventListener('change', importJson);
    $('#resetBtn')?.addEventListener('click', twoStepReset);
  }

  if (view === 'stats') {
    $('#exportBtn')?.addEventListener('click', exportJson);
    $('#importFile')?.addEventListener('change', importJson);
    $('#resetBtn')?.addEventListener('click', twoStepReset);
  }

  if (view === 'share') {

    $('#shareName')?.addEventListener('input', (e) => {
      sharePrefs.name = e.target.value.trim() || 'Саша'; saveShare();
      const u = $('.sidebar .user span:last-child'); if (u) u.textContent = `${sharePrefs.name} · личная полка`;
      const p = $('.profile'); if (p) p.innerHTML = `<span class="ava" aria-hidden="true">${esc(sharePrefs.name[0].toUpperCase())}</span>${esc(sharePrefs.name)}`;
    });
    $('#shTodo')?.addEventListener('change', (e) => { sharePrefs.showTodo = e.target.checked; saveShare(); render(); });
    $('#shNotes')?.addEventListener('change', (e) => { sharePrefs.showNotes = e.target.checked; saveShare(); render(); });
    $('#copyLink')?.addEventListener('click', async () => {
      const url = shareUrl(encodeShare(items));
      let ok = false;
      try { await navigator.clipboard.writeText(url); ok = true; }
      catch {
        const ta = document.createElement('textarea');
        ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch {}
        ta.remove();
      }
      const st = $('#shareStamp');
      if (st) { st.textContent = ok ? 'Ссылка скопирована' : 'Не вышло — выделите адрес строки браузера'; setTimeout(() => { st.textContent = ''; }, 2500); }
    });
    $('#guestBtn')?.addEventListener('click', () => { location.hash = '#p=' + encodeShare(items); });
  }

  if (view === 'admin') {
    $$('[data-admtab]').forEach((b) => b.addEventListener('click', () => { location.hash = '#/admin/' + b.dataset.admtab; }));
    document.addEventListener('keydown', adminEscClose);

    if (state.route.tab === 'users') {
      $$('.count-card[data-admfilter]').forEach((b) => b.addEventListener('click', () => { adminState.filter = b.dataset.admfilter; adminState.drawer = null; render(); }));
      $('#admSearch')?.addEventListener('input', (e) => { adminState.q = e.target.value; rerenderAdminTable(); });
      $$('tr[data-admin]').forEach((tr) => {
        tr.addEventListener('click', () => openDrawer(tr.dataset.admin));
        tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(tr.dataset.admin); } });
      });
      $('#drawerScrim')?.addEventListener('click', closeDrawer);
      if (adminState.drawer) { fillDrawer(adminState.drawer); const dr = $('#userDrawer'); if (dr) { dr.hidden = false; dr.classList.add('open'); const sc = $('#drawerScrim'); if (sc) { sc.hidden = false; sc.classList.add('on'); } } }
      $('#admClear')?.addEventListener('click', () => { adminState.q = ''; adminState.filter = 'all'; render(); });
    }

    if (state.route.tab === 'shares') {
      $$('tr[data-sharecode]').forEach((tr) => {
        const open = () => {
          const s = adminData.shares.find((x) => x.code === tr.dataset.sharecode);
          const u = adminData.users.find((x) => x.username === s?.ownerUsername);
          if (s && u) location.hash = '#p=' + encodeShare(u.items, { name: s.owner, showTodo: s.includeTodo, showNotes: s.includeNotes });
        };
        tr.addEventListener('click', open);
        tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
      $$('[data-revoke]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const s = adminData.shares.find((x) => x.code === b.dataset.revoke);
        if (!s) return;
        s.active = !s.active; adminLog(s.active ? 'share_restore' : 'share_revoke', s.owner, s.code); saveAdmin(); render();
      }));
    }

    if (state.route.tab === 'system') {
      $('#admExportAll')?.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(adminData, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'polkushka-admin.json'; a.click();
        URL.revokeObjectURL(a.href);
      });
      $('#admImportAll')?.addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = () => {
          try {
            const d = JSON.parse(fr.result);
            if (!Array.isArray(d.users)) throw new Error('bad');
            adminData = { users: d.users, shares: d.shares || [], audit: d.audit || [] };
            saveAdmin(); render();
          } catch { alert('Файл не похож на экспорт админ-панели.'); }
        };
        fr.readAsText(f);
      });
      let regenArmed = false;
      $('#admRegen')?.addEventListener('click', (e) => {
        if (!regenArmed) { regenArmed = true; e.currentTarget.textContent = 'Точно пересоздать? Нажмите ещё раз'; setTimeout(() => { regenArmed = false; e.currentTarget.textContent = 'Пересоздать демо-данные'; }, 3000); return; }
        adminData = genAdminData(); saveAdmin(); adminLog('regen_demo', 'демо-данные'); render();
      });
    }
  }

  if (view === 'friends') {
    $$('[data-accept]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.accept;
      friendsState.incoming = friendsState.incoming.filter((x) => x !== id);
      friendsState.friends.push(id); saveFriends(); render();
    }));
    $$('[data-decline]').forEach((b) => b.addEventListener('click', () => {
      friendsState.incoming = friendsState.incoming.filter((x) => x !== b.dataset.decline);
      saveFriends(); render();
    }));
    $$('[data-open]').forEach((b) => b.addEventListener('click', () => { location.hash = '#/friend/' + b.dataset.open; }));
    let unfriendArmed = null;
    $$('[data-unfriend]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.unfriend;
      if (unfriendArmed !== id) { unfriendArmed = id; b.title = 'Нажмите ещё раз, чтобы удалить'; b.style.color = 'var(--negative)'; setTimeout(() => { unfriendArmed = null; b.style.color = ''; }, 2500); return; }
      friendsState.friends = friendsState.friends.filter((x) => x !== id); saveFriends(); render();
    }));
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
      friendsState.friends.push(b.dataset.add); saveFriends(); render();
    }));
    const fq = $('#friendFind');
    fq?.addEventListener('input', () => {
      friendsState.findQ = fq.value;
      const panel = [...$('#view').querySelectorAll('section.panel')].at(-1);
      if (!panel) return;
      const known = new Set([...friendsState.friends, ...friendsState.incoming, ...friendsState.outgoing]);
      const q = friendsState.findQ.trim().toLowerCase();
      const found = adminData.users.filter((u) => !known.has(u.id) && (!q || `${u.name} ${u.username}`.toLowerCase().includes(q))).slice(0, 6);
      const old = panel.querySelector('.row, .empty');
      if (old) old.parentElement.querySelectorAll(':scope > .row, :scope > .empty').forEach((n) => n.remove());
      if (found.length) {
        panel.insertAdjacentHTML('beforeend', found.map((u) => `<div class="row" style="min-height:48px">
          <span class="ava" style="width:32px;height:32px;border-radius:50%;background:var(--raised);color:var(--muted);display:grid;place-content:center;font-size:12px;font-weight:600">${esc(u.name[0])}</span>
          <span class="who"><b>${esc(u.name)}</b><span>@${esc(u.username)}</span></span>
          <span class="spacer" style="flex:1"></span>
          <button class="btn" data-add="${u.id}">Добавить</button>
        </div>`).join(''));
        bindView();
      } else {
        panel.insertAdjacentHTML('beforeend', `<div class="empty">${q ? 'Никого не нашлось — попробуйте другое имя.' : 'Все пользователи каталога уже у вас в друзьях или в заявках.'}</div>`);
      }
    });
  }

  if (view === 'item') {
    const i = items.find((x) => x.id === state.route.id);
    if (!i) return;
    const bump = (n) => { i.progress = Math.max(0, Math.min(i.total || Infinity, i.progress + n)); i.last = todayIso; };
    $$('#view [data-act]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.act;
      if (a === '+1') bump(1);
      else if (a === '+5') bump(5);
      else if (a === '-1') bump(-1);
      else if (a === 'watch') { i.progress = i.total; i.last = todayIso; }
      else if (a === 'unwatch') { i.progress = 0; }
      else if (a === 'finish') { i.status = 'done'; i.progress = i.total || i.progress; i.finished = todayIso; }
      save(); render();
    }));
    $('#statusSel')?.addEventListener('change', (e) => {
      const v = e.target.value;
      i.status = v;
      if (v === 'done') { i.finished = todayIso; if (i.total) i.progress = i.total; }
      else if (i.finished) i.finished = null;
      if (v === 'doing') i.last = todayIso;
      save(); render();
    });
    $('#favBtn')?.addEventListener('click', () => { i.fav = !i.fav; save(); render(); });
    $('#favSwitch')?.addEventListener('change', (e) => { i.fav = e.target.checked; save(); render(); });
    $$('.stars [data-rate]').forEach((b) => b.addEventListener('click', () => {
      const n = +b.dataset.rate; i.rating = i.rating === n ? 0 : n; save(); render();
    }));
    const del = $('#delBtn');
    if (del) {
      let armed = false, t;
      del.addEventListener('click', () => {
        if (!armed) { armed = true; del.textContent = 'Точно удалить? Нажмите ещё раз'; t = setTimeout(() => { armed = false; del.textContent = 'Удалить из полки'; }, 3000); return; }
        clearTimeout(t); items = items.filter((x) => x.id !== i.id); save(); location.hash = '#/library'; render();
      });
    }
    const ta = $('#noteArea'), stamp = $('#noteStamp');
    let tm;
    ta?.addEventListener('input', () => {
      clearTimeout(tm);
      tm = setTimeout(() => { i.notes = ta.value; save(); stamp.textContent = 'Сохранено'; setTimeout(() => { stamp.textContent = ''; }, 1600); }, 400);
    });
  }
}

/* ---------- экспорт / импорт / сброс ---------- */
function exportJson() {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'polkushka-export.json'; a.click();
  URL.revokeObjectURL(a.href);
}
function importJson(e) {
  const file = e.target.files[0]; if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const data = JSON.parse(fr.result);
      if (!Array.isArray(data) || !data.every((x) => x && x.title && x.type)) throw new Error('bad');
      items = data; save(); render();
    } catch { alert('Файл не похож на экспорт Полкушки: нужен JSON-массив позиций.'); }
  };
  fr.readAsText(file);
}
function twoStepReset(e) {
  const b = e.currentTarget;
  if (b.dataset.armed) { localStorage.removeItem(LS); items = SEED.map((x) => ({ ...x })); save(); render(); return; }
  b.dataset.armed = '1'; const old = b.textContent; b.textContent = 'Точно сбросить?';
  setTimeout(() => { delete b.dataset.armed; b.textContent = old; }, 3000);
}

/* ---------- проверки согласованности ---------- */
(function asserts() {
  const s = statsAll();
  console.assert(s.counts.all === items.length, 'сумма по типам = всем позициям');
  const wk = weeklyBins(10);
  const finInRange = (() => {
    const start = monday(TODAY), lo = new Date(start); lo.setDate(lo.getDate() - 7 * 9);
    return items.filter((i) => i.finished && monday(parse(i.finished)) >= lo).length;
  })();
  console.assert(wk.values.reduce((a, b) => a + b, 0) === finInRange, 'недельные корзины = завершённым за 10 недель');
  const mb = monthBins();
  console.assert(mb.values.reduce((a, b) => a + b, 0) === s.doneYear, 'месячные корзины = завершённым за год');
  for (const i of items) console.assert(!i.total || (i.progress >= 0 && i.progress <= i.total), `прогресс в границах: ${i.title}`);
})();

/* ---------- старт ---------- */
window.addEventListener('hashchange', render);
render();
document.fonts?.ready.then(() => { if (document.getElementById('chartWeeks') || document.getElementById('monthsChart')) drawCharts(); });
