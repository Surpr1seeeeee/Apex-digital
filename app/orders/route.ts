import { current, database } from "../../lib/server";
export async function GET(req: Request) {
  const db = database();
  const me = await current(db);
  if (!me || me.role === "editor") return new Response(null, { status: 401 });
  const oid = Number(new URL(req.url).searchParams.get("id")) || 0;
  const orders =
    await db`select o.*,u.login, (select count(*)::int from messages m where m.oid=o.id and m.author<>${me.id} and m.id>coalesce(r.last_id,0)) as unread from orders o join users u on u.id=o.client left join receipts r on r.oid=o.id and r.uid=${me.id} where o.client=${me.id} or ${me.role === "owner"} order by o.id desc`;
  const active = orders.find((o) => o.id === oid) || orders[0];
  const messages = active
    ? await db`select id,created,content,filename,author=${me.id} as mine,author=${active.client} as client from messages where oid=${active.id} order by id`
    : [];
  return Response.json(
    { orders, messages, selected: active?.id || 0 },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
