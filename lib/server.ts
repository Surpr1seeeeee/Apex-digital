import postgres from "postgres";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { createHash } from "node:crypto";
import { isReady, migrate } from "./migrate.mjs";

const globalDB = globalThis as typeof globalThis & {
  pool?: ReturnType<typeof postgres>;
  ready?: boolean;
  problem?: string;
};
type Db = ReturnType<typeof postgres>;

/** Подключение к базе. После обновления сайта первый запрос сам добавляет в базу недостающее. */
export async function database(): Promise<Db> {
  const db = connect();
  if (globalDB.ready) return db;
  try {
    if (!(await isReady(db))) {
      if (!(await db`select from users limit 1`).length) throw Error("В базе нет пользователей. Сначала выполните setup.mjs.");
      await migrate(db);
    }
    globalDB.ready = true;
    globalDB.problem = undefined;
  } catch (e: any) {
    // Страницы, которым хватает прежней базы, продолжают работать. Следующий запрос попробует снова.
    globalDB.problem = [e.code, e.message].filter(Boolean).join(": ");
    console.error("Database update failed:", globalDB.problem);
  }
  return db;
}
export const databaseProblem = () => globalDB.problem;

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
