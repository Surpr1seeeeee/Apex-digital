import { current, database } from "../../lib/server";
import { report } from "../../lib/insights";
/** Аналитика сайта для приложения команды. Видят только владельцы. */
export async function GET(req: Request) {
  const db = await database();
  const me = await current(db);
  if (me?.role !== "owner") return Response.json({ error: "Нет доступа" }, { status: me ? 403 : 401 });
  const asked = Number(new URL(req.url).searchParams.get("days"));
  return Response.json(await report(db, [7, 30, 90].includes(asked) ? asked : 30), { headers: { "Cache-Control": "private, no-store" } });
}
