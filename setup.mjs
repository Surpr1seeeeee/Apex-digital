import postgres from "postgres";
import { randomBytes, scryptSync } from "node:crypto";
if (!process.env.DATABASE_URL) throw Error("DATABASE_URL required");
const sql = postgres(process.env.DATABASE_URL, { prepare: false });
const owners = [];
await sql.begin(async (q) => {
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
`);
  if (!(await q`select id from users`).length) {
    for (let i = 1; i <= 3; i++) {
      const login = "owner" + i,
        password = randomBytes(18).toString("base64url"),
        salt = randomBytes(16).toString("hex");
      await q`insert into users(login,password,role) values(${login},${salt + ":" + scryptSync(password, salt, 64).toString("hex")},'owner')`;
      owners.push({ login, password });
    }
    await q`insert into records(kind,data) values('settings',${q.json({ name: "Apex Digital", title: "Создаём сайты и цифровые продукты", intro: "Проектируем интерфейсы, разрабатываем сайты и автоматизируем процессы для вашего бизнеса.", about: "Apex Digital — команда дизайнеров и разработчиков. Работаем напрямую с вами от первой схемы до запуска. Показываем промежуточные версии и передаём исходники вместе с инструкциями.", email: "", status: "Открыты для новых проектов" })})`;
    for (const [title, body] of [
      [
        "Разработка сайтов",
        "Лендинги, корпоративные сайты и интернет-магазины с удобной системой управления.",
      ],
      [
        "UI/UX и веб-дизайн",
        "Исследуем путь пользователя, собираем прототип и создаём дизайн-систему.",
      ],
      [
        "Боты и автоматизация",
        "Чат-боты для поддержки и продаж, интеграция с CRM и автоматизация заявок.",
      ],
      [
        "Программирование",
        "Разрабатываем API, личные кабинеты и внутренние сервисы.",
      ],
      [
        "Digital-решения для бизнеса",
        "Связываем сайт, аналитику и рабочие инструменты команды.",
      ],
    ])
      await q`insert into records(kind,data) values('services',${q.json({ title, body })})`;
  }
});
console.table(owners);
await sql.end();
