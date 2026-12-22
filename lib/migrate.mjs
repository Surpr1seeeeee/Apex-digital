import { catalog, options, templates } from "./seed.mjs";
import { upgrade } from "./schema.mjs";

const lock = (q) => q`select pg_advisory_xact_lock(724303)`; // двое не должны менять базу одновременно

/** Есть ли в базе всё нужное и можно ли этим пользоваться. */
export async function hasTables(db) {
  const [r] = await db`select
    exists(select from pg_attribute where attrelid=to_regclass('public.users') and attname='contact' and not attisdropped)
    and exists(select from pg_attribute where attrelid=to_regclass('public.orders') and attname='meta' and not attisdropped)
    and coalesce(has_table_privilege(to_regclass('public.companies'),'insert'),false)
    and coalesce(has_table_privilege(to_regclass('public.touches'),'insert'),false) as ok`;
  return r.ok;
}
/** Добавляет таблицы и поля. Требует права менять схему. */
export const addTables = (sql) => sql.begin(async (q) => {
  await q`set local lock_timeout='8s'`;
  await lock(q);
  await q.unsafe(upgrade.replace(/^begin;$|^commit;$/gm, ""));
});

/** Начальное наполнение. Пишет только в таблицу records, существующие записи не трогает. */
export const addContent = (sql) => sql.begin(async (q) => {
  await lock(q);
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
export const hasContent = async (db) => !!(await db`select from records where kind='version' and (data->>'n')::int>=3`).length;

/** Контакты, которые сохранили до появления поля users.contact. */
export const moveContacts = (sql) => sql.begin(async (q) => {
  await q`update users u set contact=r.data->>'contact' from records r where r.kind='contacts' and (r.data->>'uid')::int=u.id and u.contact is null`;
  await q`delete from records where kind='contacts'`;
});
