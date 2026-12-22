import { catalog, options, templates } from "./seed.mjs";

/** Номер последнего изменения базы. Добавили новое ниже — увеличьте число. */
export const VERSION = 3;

/** База уже подходит этой версии сайта? Если таблиц ещё нет, запрос завершится ошибкой. */
export const isReady = async (db) =>
  !!(await db`select from records where kind='version' and (data->>'n')::int>=${VERSION}`).length;

/**
 * Приводит базу к текущей версии. Только добавляет: пользователи, заказы и переписка остаются.
 * Всё в одной транзакции, поэтому при ошибке база остаётся прежней.
 */
export const migrate = (sql, first) => sql.begin(async (q) => {
  await q`set local lock_timeout='8s'`;
  // Два первых посетителя не должны обновлять базу одновременно.
  await q`select pg_advisory_xact_lock(724303)`;
  await q.unsafe(`
create table if not exists users(id serial primary key, login text unique not null, password text not null, role text not null check(role in ('owner','editor')));
alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check(role in ('owner','editor','client'));
create table if not exists orders(
 id serial primary key, client int not null references users, title text not null,
 stage int not null default 0 check(stage between 0 and 4), created timestamptz default now());
create index if not exists orders_by_client on orders(client);
create table if not exists messages(
 id serial primary key, oid int not null references orders on delete cascade,
 author int not null references users, content text not null, filename text,
 attachment bytea, created timestamptz default now());
create index if not exists messages_by_order on messages(oid,id);
create table if not exists receipts(
 uid int references users on delete cascade, oid int references orders on delete cascade,
 last_id int not null, primary key(uid,oid));
create table if not exists sessions(token text primary key, uid int references users on delete cascade, expires timestamptz not null);
create table if not exists records(id serial primary key, kind text not null, data jsonb not null, created timestamptz default now());
create unique index if not exists singleton on records(kind) where kind='settings';
create table if not exists files(id uuid primary key default gen_random_uuid(),name text, mime text, body bytea);
create table if not exists limits(key text primary key,n int,until_at timestamptz);
create table if not exists traffic(day date default current_date primary key,views bigint default 1);
alter table users add column if not exists contact text;
alter table orders add column if not exists meta jsonb not null default '{}';
create table if not exists companies(
 id serial primary key, name text not null, niche text not null default '', city text not null default '',
 telegram text not null default '', instagram text not null default '', phone text not null default '', email text not null default '',
 site text not null default '', note text not null default '', stage int not null default 0 check(stage between 0 and 5),
 owner int references users on delete set null, next_at date, oid int references orders on delete set null, created timestamptz default now());
create table if not exists touches(
 id serial primary key, cid int not null references companies on delete cascade,
 uid int references users on delete set null, channel text not null, created timestamptz default now());
create index if not exists touches_by_company on touches(cid,id);
`);
  if (first) await first(q);
  // Наполнение второй версии сайта добавляется один раз, существующие записи не трогаем.
  if (!(await q`select from records where kind='version'`).length) {
    await q`insert into records(kind,data) select 'settings',${q.json({ name: "Apex Digital" })} where not exists(select from records where kind='settings')`;
    const [old] = await q`select data from records where kind='settings'`;
    // Тексты, которые владелец менял в первой версии, были русскими. Переносим их в русскую версию.
    const before = {
      heroTitle: ["title", "Создаём сайты и цифровые продукты"],
      heroText: ["intro", "Проектируем интерфейсы, разрабатываем сайты и автоматизируем процессы для вашего бизнеса."],
      aboutText: ["about", "Apex Digital — команда дизайнеров и разработчиков. Работаем напрямую с вами от первой схемы до запуска. Показываем промежуточные версии и передаём исходники вместе с инструкциями."],
      status: ["status", "Открыты для новых проектов"],
    };
    const ru = {};
    for (const [key, [field, initial]] of Object.entries(before))
      if (old.data[field] && old.data[field] !== initial) ru[key] = old.data[field];
    await q`update records set data=data||${q.json({ texts: { ru }, prices: true })} where kind='settings'`;
    for (const item of catalog)
      await q`insert into records(kind,data) select 'projects',${q.json(item)} where not exists(select from records where kind='projects' and data->>'title'=${item.title})`;
    for (const item of options) await q`insert into records(kind,data) values('options',${q.json(item)})`;
    // Старые отметки «обработано» становятся последним этапом доски заявок.
    await q`update records set data=data||'{"stage":3}' where kind='leads' and data->>'done'='true'`;
    await q`insert into records(kind,data) values('version',${q.json({ n: 2 })})`;
  }
  // Шаблоны сообщений для раздела «Компании», тоже один раз.
  if (await q`select from records where kind='version' and (data->>'n')::int<3`.then((r) => r.length)) {
    for (const item of templates) await q`insert into records(kind,data) values('templates',${q.json(item)})`;
    await q`update records set data='{"n":3}' where kind='version'`;
  }
});
