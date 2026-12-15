import { stages } from "../../lib/content";
import { database, current, digest, siteUrl } from "../../lib/server";
import { cookies } from "next/headers";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { z } from "zod";
const derive = promisify(scrypt);
async function verify(pass: string, hash: string) {
  const [salt, key] = hash.split(":");
  return timingSafeEqual(
    Buffer.from(key, "hex"),
    (await derive(pass, salt, 64)) as Buffer,
  );
}
async function hash(pass: string) {
  const salt = randomBytes(16).toString("hex");
  return (
    salt + ":" + ((await derive(pass, salt, 64)) as Buffer).toString("hex")
  );
}
const short = z.string().trim().min(1).max(150),
  body = z.string().trim().min(1).max(5000),
  email = z.email().max(254),
  login = z.string().regex(/^[a-zA-Z0-9_.-]{3,40}$/),
  password = z.string().min(12).max(128);
const schemas = {
  services: z.object({ title: short, body }),
  projects: z.object({
    title: short,
    body,
    category: short,
    tech: short,
    url: z
      .url({ protocol: /^https?$/ })
      .max(500)
      .or(z.literal("")),
    image: z.uuid(),
    featured: z.literal("on").optional(),
  }),
  reviews: z.object({ title: short, body }),
  settings: z.object({
    name: short,
    title: short,
    intro: body,
    about: body,
    steps: body,
    benefits: body,
    status: short,
    email: email.or(z.literal("")),
  }),
  leads: z.object({
    name: short,
    email,
    company: z.string().max(150),
    budget: z.string().max(150),
    body,
  }),
};
function fail(error = "Проверьте поля формы", status = 400) {
  return Response.json({ error }, { status });
}
async function allowed(
  db: ReturnType<typeof database>,
  key: string,
  max: number,
) {
  const [r] =
    await db`insert into limits values(${key},1,now()+interval '10 minutes') on conflict(key) do update set n=case when limits.until_at<now() then 1 else limits.n+1 end,until_at=case when limits.until_at<now() then excluded.until_at else limits.until_at end returning n`;
  return r.n <= max;
}
export async function POST(req: Request) {
  try {
    const worker = process.env.APEX_RUNTIME === "cloudflare";
    const origin = worker
      ? await siteUrl()
      : process.env.SITE_URL || new URL(req.url).origin;
    if (
      req.headers.get("origin") !== origin ||
      req.headers.get("x-apex") !== "1"
    )
      return fail("Источник запроса отклонён", 403);
    if (Number(req.headers.get("content-length") || Infinity) > 5500000)
      return fail("Лимит файла 5 МБ");
    const db = database();
    const f = await req.formData(),
      v = Object.fromEntries(f),
      op = String(v.op),
      kind = String(v.kind),
      id = Number(v.id) || 0;
    const ok = () => Response.json({ ok: true });
    const ip = digest(
      worker
        ? req.headers.get("cf-connecting-ip") || "unknown"
        : process.env.TRUST_PROXY === "1"
          ? req.headers.get("x-real-ip") || "local"
          : "local",
    );
    if (
      ["login", "contact", "view", "register"].includes(op) &&
      !(await allowed(db, op + ip, op === "view" ? 120 : 12))
    )
      return fail("Повторите через 10 минут", 429);
    if (op === "view") {
      await db`insert into traffic default values on conflict(day) do update set views=traffic.views+1`;
      return ok();
    }
    if (op === "contact") {
      await db`insert into records(kind,data) values('leads',${db.json(schemas.leads.parse(v))})`;
      return ok();
    }
    const jar = await cookies();
    if (op === "register") {
      const name = login.parse(v.login);
      const h = await hash(password.parse(v.password));
      const [created] =
        await db`insert into users(login,password,role) values(${name},${h},'client') on conflict(login) do nothing returning id`;
      return created ? ok() : fail("Этот логин уже занят");
    }
    if (op === "login") {
      const [u] =
        await db`select * from users where login=${login.parse(v.login)}`;
      const valid = await verify(
        z.string().max(128).parse(v.password),
        u?.password || "dummy:" + "00".repeat(64),
      );
      if (!u || !valid) return fail("Неверный логин или пароль", 401);
      const token = randomBytes(32).toString("hex");
      await db`delete from sessions where expires<=now()`;
      await db`insert into sessions select ${digest(token)},id,now()+interval '8 hours' from users where id=${u.id} and password=${u.password}`;
      jar.set("sid", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: origin.startsWith("https:"),
        path: "/",
        maxAge: 28800,
      });
      return Response.json({ ok: true, role: u.role });
    }
    const me = await current(db);
    if (!me) return fail("Войдите снова", 401);
    if (op === "logout" || op === "password") {
      if (op === "password") {
        const [u] = await db`select password from users where id=${me.id}`;
        if (!(await verify(String(v.old), u.password)))
          return fail("Неверный текущий пароль");
        const h = await hash(password.parse(v.password));
        await db.begin(async (q) => {
          await q`update users set password=${h} where id=${me.id}`;
          await q`delete from sessions where uid=${me.id}`;
        });
      } else
        await db`delete from sessions where token=${digest(jar.get("sid")!.value)}`;
      jar.delete("sid");
      return ok();
    }
    if (kind === "orders" && ["owner", "client"].includes(me.role)) {
      if (op === "read") {
        const last = z.coerce.number().int().positive().parse(v.last);
        await db`insert into receipts(uid,oid,last_id) select ${me.id},o.id,m.id from orders o join messages m on m.oid=o.id where o.id=${id} and m.id=${last} and (o.client=${me.id} or ${me.role === "owner"}) on conflict(uid,oid) do update set last_id=greatest(receipts.last_id,excluded.last_id)`;
        return ok();
      }
      if (!(await allowed(db, "orders:" + me.id, 60)))
        return fail("Слишком много запросов", 429);
      if (op === "order" && me.role === "client") {
        const title = short.parse(v.title),
          text = body.parse(v.content);
        const [o] =
          await db`with saved as (insert into orders(client,title) values(${me.id},${title}) returning id) insert into messages(oid,author,content) select id,${me.id},${text} from saved returning oid`;
        return Response.json({ id: o.oid });
      }
      if (op === "stage" && me.role === "owner") {
        const stage = z.coerce.number().int().min(0).max(4).parse(v.stage);
        const [changed] =
          await db`with updated as (update orders set stage=${stage} where id=${id} and stage<>${stage} returning id) insert into messages(oid,author,content) select id,${me.id},${"Статус заказа изменён — " + stages[stage]} from updated returning id`;
        return changed
          ? ok()
          : fail("Статус уже установлен или заказ отсутствует");
      }
      if (op !== "message") return fail("Нет доступа", 403);
      const file = f.get("file");
      let bytes: Buffer | null = null,
        name: string | null = null;
      if (file instanceof File && file.size) {
        if (file.size > 5 * 1024 * 1024) return fail("Файл больше 5 МБ");
        name = z
          .string()
          .max(150)
          .regex(/^[^\/\\\x00-\x1f]+\.(png|jpe?g|webp|pdf|txt)$/i)
          .parse(file.name);
        bytes = Buffer.from(await file.arrayBuffer());
      }
      const content = z.string().trim().max(5000).parse(v.content);
      if (!content && !bytes) return fail("Добавьте текст или файл");
      const [sent] =
        await db`insert into messages(oid,author,content,filename,attachment) select id,${me.id},${content},${name},${bytes} from orders where id=${id} and (client=${me.id} or ${me.role === "owner"}) returning id`;
      return sent ? ok() : fail("Заказ недоступен", 404);
    }
    if (me.role === "client") return fail("Нет доступа", 403);
    if (
      me.role !== "owner" &&
      !["services", "projects", "reviews"].includes(kind)
    )
      return fail("Нет доступа", 403);
    if (op === "upload" && kind === "projects") {
      const file = f.get("file");
      if (!(file instanceof File) || file.size > 5242880)
        return fail("Выберите файл до 5 МБ");
      let b: Buffer = Buffer.from(await file.arrayBuffer()),
        mime = "image/webp";
      if (
        file.type === "application/pdf" &&
        b.subarray(0, 5).toString() === "%PDF-"
      )
        mime = file.type;
      else if (
        b.length > 32 &&
        b.toString("hex", 0, 8) === "89504e470d0a1a0a" &&
        b.toString("ascii", 12, 16) === "IHDR"
      )
        mime = "image/png";
      else if (
        b.length > 16 &&
        b.toString("hex", 0, 3) === "ffd8ff" &&
        b.toString("hex", b.length - 2) === "ffd9"
      )
        mime = "image/jpeg";
      else if (
        b.length < 20 ||
        b.toString("ascii", 0, 4) !== "RIFF" ||
        b.toString("ascii", 8, 12) !== "WEBP" ||
        !["VP8 ", "VP8L", "VP8X"].includes(b.toString("ascii", 12, 16)) ||
        b.readUInt32LE(4) + 8 !== b.length
      )
        return fail("Нужен JPG, PNG, WebP или PDF");
      const [row] =
        await db`insert into files(name,mime,body) values(${file.name.slice(0, 150)},${mime},${b}) returning id`;
      return Response.json(row);
    }
    if (kind === "users") {
      if (op === "create")
        await db`insert into users(login,password,role) values(${login.parse(v.login)},${await hash(password.parse(v.password))},'editor')`;
      else if (op === "revoke") await db`delete from sessions where uid=${id}`;
      else if (op === "delete")
        await db`delete from users where id=${id} and role='editor'`;
      else if (op === "rename")
        await db`update users set login=${login.parse(v.login)} where id=${id}`;
      else return fail();
    } else if (kind === "files" && op === "delete") {
      const key = z.uuid().parse(v.file);
      if (
        !(
          await db`delete from files where id=${key} and not exists(select from records where data->>'image'=${key}) returning id`
        ).length
      )
        return fail("Файл используется в проекте");
    } else if (!Object.hasOwn(schemas, kind)) return fail();
    else if (op === "delete" && kind !== "settings")
      await db`delete from records where id=${id} and kind=${kind}`;
    else if (op === "done" && kind === "leads")
      await db`update records set data=data||'{"done":true}'::jsonb where id=${id} and kind='leads'`;
    else if (op === "save" && kind !== "leads") {
      const data = schemas[kind as keyof typeof schemas].parse(v);
      if (
        "image" in data &&
        !(
          await db`select from files where id=${String(data.image)} and mime in ('image/webp','image/png','image/jpeg')`
        ).length
      )
        return fail("Загрузите обложку");
      if (id)
        await db`update records set data=${db.json(data)} where id=${id} and kind=${kind}`;
      else
        await db`insert into records(kind,data) values(${kind},${db.json(data)})`;
    } else return fail();
    return ok();
  } catch (e) {
    return fail(
      e instanceof z.ZodError
        ? "Проверьте формат и длину полей"
        : "Не удалось сохранить. Проверьте данные и уникальность логина.",
    );
  }
}
