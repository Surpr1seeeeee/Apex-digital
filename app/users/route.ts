import { current, database, fullDatabase } from "../../lib/server";
/** Кто зарегистрирован на сайте. Видят только владельцы. */
export async function GET() {
  const db = await database();
  const me = await current(db);
  if (me?.role !== "owner") return Response.json({ error: "Нет доступа" }, { status: me ? 403 : 401 });
  const contact = fullDatabase() ? db`u.contact` : db`(select data->>'contact' from records where kind='contacts' and (data->>'uid')::int=u.id limit 1)`;
  // Раньше дата регистрации не сохранялась: для таких людей отдаём день первого заказа.
  const users = await db`
    select u.id,u.login,u.role,${contact} as contact,s.created,coalesce((s.data->>'team')::boolean,false) as team,
      o.first,coalesce(o.n,0)::int as orders,coalesce(o.active,0)::int as active,o.last_order,m.last,
      exists(select from sessions where uid=u.id and expires>now()) as online
    from users u
      left join lateral (select created,data from records where kind='signups' and (data->>'uid')::int=u.id order by id limit 1) s on true
      left join lateral (select min(created) as first,count(*) as n,count(*) filter (where stage<4) as active,max(id) as last_order from orders where client=u.id) o on true
      left join lateral (select max(created) as last from messages where author=u.id) m on true
    order by u.id desc limit 1000`;
  return Response.json({ users }, { headers: { "Cache-Control": "private, no-store" } });
}
