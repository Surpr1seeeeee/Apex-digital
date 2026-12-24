/** Таблицы первой версии. Нужны только новой пустой базе. */
export const base = `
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
`;

/**
 * Всё, чего не хватает базе первой версии. Если у сайта нет права менять таблицы,
 * этот же текст выполняет владелец базы. Повторный запуск безопасен.
 */
export const upgrade = `begin;
alter table public.users add column if not exists contact text;
alter table public.orders add column if not exists meta jsonb not null default '{}';
create table if not exists public.companies(
 id serial primary key, name text not null, niche text not null default '', city text not null default '',
 telegram text not null default '', instagram text not null default '', phone text not null default '', email text not null default '',
 site text not null default '', note text not null default '', stage int not null default 0 check(stage between 0 and 5),
 owner int references public.users on delete set null, next_at date, oid int references public.orders on delete set null, created timestamptz default now());
create table if not exists public.touches(
 id serial primary key, cid int not null references public.companies on delete cascade,
 uid int references public.users on delete set null, channel text not null, created timestamptz default now());
create index if not exists touches_by_company on public.touches(cid,id);
-- Права на новые таблицы и на удаление завершённых заказов получает тот же пользователь, который уже пишет сообщения.
do $$
declare r record; who text;
begin
  for r in select distinct a.grantee from pg_class c, aclexplode(c.relacl) a
    where c.oid='public.messages'::regclass and a.privilege_type='INSERT' and a.grantee<>c.relowner
  loop
    who := case when r.grantee=0 then 'public' else quote_ident(pg_get_userbyid(r.grantee)) end;
    execute 'grant select,insert,update,delete on public.companies,public.touches to '||who;
    execute 'grant delete on public.orders to '||who;
    execute 'grant usage,select on sequence public.companies_id_seq,public.touches_id_seq to '||who;
  end loop;
end $$;
commit;
`;
