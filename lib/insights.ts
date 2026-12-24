import type { database } from "./server";
type Db = Awaited<ReturnType<typeof database>>;

/**
 * Подробности посещений лежат в records одной записью на день: только счётчики, без сведений о людях.
 * Отдельная таблица не нужна, поэтому всё работает и без права менять базу.
 */
type Counts = Record<string, number>;
type Day = { day: string; visitors: number; pages: Counts; sources: Counts; devices: Counts; langs: Counts };
export const pages = ["home", "portfolio", "estimate", "privacy"];
const groups = ["pages", "sources", "devices", "langs"] as const;

/** Адрес, с которого пришли: instagram.com вместо l.instagram.com. */
export function sourceOf(v: unknown) {
  const host = String(v ?? "").toLowerCase().replace(/^(www|m|l|lm|out|web)\./, "");
  return /^[a-z0-9][a-z0-9._-]{0,59}$/.test(host) ? host : "";
}
export async function countView(db: Db, v: { page: string; source: string; device: string; lang: string; first: boolean }) {
  await db`insert into traffic default values on conflict(day) do update set views=traffic.views+1`;
  await db.begin(async (q) => {
    // Счётчик дня меняет один запрос за раз, иначе соседние просмотры затрут друг друга.
    await q`select pg_advisory_xact_lock(724304)`;
    const [row] = await q`select id,data from records where kind='stats' and data->>'day'=current_date::text limit 1`;
    const d: Day = { day: "", visitors: 0, pages: {}, sources: {}, devices: {}, langs: {}, ...row?.data };
    const add = (group: Counts, key: string) => {
      if (!key) return;
      // Чужие названия не должны раздувать запись.
      const name = Object.hasOwn(group, key) || Object.keys(group).length < 40 ? key : "other";
      group[name] = (group[name] ?? 0) + 1;
    };
    add(d.pages, v.page);
    add(d.sources, v.source);
    add(d.devices, v.device);
    add(d.langs, v.lang);
    if (v.first) d.visitors++;
    if (row) await q`update records set data=${q.json(d)} where id=${row.id}`;
    else await q`insert into records(kind,data) select 'stats',${q.json(d)}::jsonb||jsonb_build_object('day',current_date::text)`;
  });
}

/** Отчёт за период и цифры прошлого такого же периода для сравнения. */
export async function report(db: Db, length: number) {
  const rows = await db`
    with days as (select current_date-i as day from generate_series(0,${length * 2 - 1}::int) i),
      marks as (select kind,created::date as day,count(*)::int as n from records where kind in ('leads','signups') and created>=current_date-${length * 2}::int group by 1,2),
      work as (select created::date as day,count(*)::int as n from orders where created>=current_date-${length * 2}::int group by 1)
    select days.day::text as day, coalesce(t.views,0)::int as views, coalesce(l.n,0) as leads, coalesce(s.n,0) as signups, coalesce(w.n,0) as orders
    from days left join traffic t on t.day=days.day
      left join marks l on l.day=days.day and l.kind='leads' left join marks s on s.day=days.day and s.kind='signups' left join work w on w.day=days.day
    order by days.day`;
  const kept = await db`select data from records where kind='stats' and (data->>'day')::date>current_date-${length * 2}::int order by data->>'day'`;
  const [first] = await db`select min(data->>'day') as day from records where kind='stats'`;
  const detail = new Map<string, Day>(kept.map((r) => [r.data.day, r.data]));
  const days = rows.map((r) => ({ day: r.day, views: r.views, visitors: detail.get(r.day)?.visitors ?? 0, leads: r.leads, signups: r.signups, orders: r.orders }));
  const now = days.slice(length), total = (list: typeof days) =>
    Object.fromEntries((["visitors", "views", "leads", "signups", "orders"] as const).map((k) => [k, list.reduce((n, d) => n + d[k], 0)]));
  const top = Object.fromEntries(groups.map((g) => {
    const sum: Counts = {};
    for (const d of now) for (const [k, n] of Object.entries(detail.get(d.day)?.[g] ?? {})) sum[k] = (sum[k] ?? 0) + n;
    return [g, Object.entries(sum).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 12)];
  }));
  return { days: now, total: total(now), before: total(days.slice(0, length)), since: first?.day ?? null, ...top };
}
