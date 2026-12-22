import postgres from "postgres";
import { randomBytes, scryptSync } from "node:crypto";
import { addContent, addTables } from "./lib/migrate.mjs";
import { base } from "./lib/schema.mjs";
if (!process.env.DATABASE_URL) throw Error("DATABASE_URL required");
const sql = postgres(process.env.DATABASE_URL, { prepare: false, onnotice() {} });
const owners = [];
await sql.begin(async (q) => {
  await q.unsafe(base);
  if (!(await q`select id from users`).length) {
    for (let i = 1; i <= 3; i++) {
      const login = "owner" + i,
        password = randomBytes(18).toString("base64url"),
        salt = randomBytes(16).toString("hex");
      await q`insert into users(login,password,role) values(${login},${salt + ":" + scryptSync(password, salt, 64).toString("hex")},'owner')`;
      owners.push({ login, password });
    }
  }
});
await addTables(sql);
await addContent(sql);
if (owners.length) console.table(owners);
else console.log("База готова.");
await sql.end();
