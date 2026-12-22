import { redirect } from "next/navigation";
import { current, database, databaseProblem } from "@/lib/server";
import { telegramReady } from "@/lib/notify";
import Dashboard from "./Dashboard";
export const metadata = { title: "Управление — Apex Digital", robots: { index: false, follow: false } };
export default async function Admin() {
  const db = await database();
  const me = await current(db);
  if (!me) return <Dashboard />;
  if (me.role === "client") redirect("/account");
  const owner = me.role === "owner";
  const problem = databaseProblem();
  if (problem && owner)
    return (
      <main style={{ maxWidth: 640, margin: "0 auto", padding: "96px 24px" }}>
        <h1>База не обновилась</h1>
        <p>Панель откроется, когда сервер добавит в базу новые таблицы. Обновите страницу через минуту. Если сообщение осталось, передайте этот текст разработчику:</p>
        <pre style={{ whiteSpace: "pre-wrap" }}>{problem}</pre>
      </main>
    );
  const records =
    await db`select id,kind,data,created from records where kind in ('options','projects','reviews') or ${owner} order by id desc`;
  const files = await db`select id,name,mime from files order by name`;
  const users = owner
    ? await db`select id,login,role,contact,(select count(*)::int from sessions where uid=id and expires>now()) as active from users order by role desc,id`
    : [];
  const stats = owner
    ? await db`select to_char(day,'DD.MM') as day,coalesce(views,0)::int as views,(select count(*)::int from records where kind='leads' and created::date=day) as leads from (select current_date-i as day from generate_series(0,13) i) dates left join traffic using(day) order by dates.day desc`
    : [];
  return (
    <Dashboard {...JSON.parse(JSON.stringify({ me, records, files, users, stats, bot: telegramReady(), now: Date.now() }))} />
  );
}
