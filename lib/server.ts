import postgres from "postgres";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { createHash } from "node:crypto";
import { addContent, addTables, hasContent, hasTables, moveContacts } from "./migrate.mjs";

const globalDB = globalThis as typeof globalThis & {
  pool?: ReturnType<typeof postgres>;
  /** Когда проверяли базу и всё ли в ней есть. */
  state?: { full: boolean; at: number };
};
type Db = ReturnType<typeof postgres>;

/** Подключение к базе. После обновления сайта первый запрос сам добавляет в базу недостающее. */
export async function database(): Promise<Db> {
  const db = connect(), state = globalDB.state;
  if (state && (state.full || Date.now() - state.at < 30_000)) return db;
  let full = false;
  try {
    full = await hasTables(db);
    if (!full)
      try {
        await addTables(db);
        full = await hasTables(db);
      } catch (e: any) {
        // Нет права менять таблицы (42501): сайт работает без «Компаний», пока их не добавит владелец базы.
        console.error("Database tables:", e.code, e.message);
      }
    if (!(await hasContent(db))) await addContent(db);
    if (full) await moveContacts(db);
  } catch (e: any) {
    full = false;
    console.error("Database content:", e.code, e.message);
  }
  globalDB.state = { full, at: Date.now() };
  return db;
}
/** Все ли таблицы на месте. Вызывать после database(). */
export const fullDatabase = () => !!globalDB.state?.full;

function connect(): Db {
  if (process.env.APEX_RUNTIME !== "cloudflare") {
    return (globalDB.pool ??= postgres(process.env.DATABASE_URL!, {
      prepare: false,
      max: 5,
      onnotice() {},
    }));
  }
  const url = process.env.APEX_DATABASE;
  if (!url) throw Error("Missing APEX_DATABASE");
  const sql = postgres(url, { max: 1, prepare: true, connect_timeout: 10, onnotice() {} });
  after(async () => {
    await sql.end({ timeout: 1 });
  });
  return sql;
}
export const digest = (v: string) =>
  createHash("sha256").update(v).digest("hex");
export async function current(db: Db) {
  const token = digest((await cookies()).get("sid")?.value || "");
  return (
    await db`select id,login,role from users join sessions on uid=id where token=${token} and expires>now()`
  )[0];
}

export async function siteUrl() {
  if (process.env.APEX_RUNTIME !== "cloudflare")
    return process.env.SITE_URL || "http://localhost:3000";
  const host = (await headers()).get("host");
  if (!host) throw Error("Missing host");
  const local = /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host);
  return (local ? "http://" : "https://") + host;
}
