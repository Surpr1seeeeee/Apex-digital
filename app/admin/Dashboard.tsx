"use client";
import { defaults } from "../../lib/content";
import { useState, useEffect } from "react";
import { send } from "../client";
const tabs: Record<string, string> = {
  stats: "Статистика",
  leads: "Заявки",
  services: "Услуги",
  projects: "Проекты",
  reviews: "Отзывы",
  settings: "Сайт",
  files: "Файлы",
  users: "Пользователи",
  password: "Пароль",
};
const fields: Record<string, string[]> = {
  services: ["title", "body"],
  projects: ["title", "body", "category", "tech", "url", "image", "featured"],
  reviews: ["title", "body"],
  settings: [
    "name",
    "title",
    "status",
    "intro",
    "about",
    "benefits",
    "steps",
    "email",
  ],
  users: ["login", "password"],
  password: ["old", "password"],
  files: ["file"],
};
const labels: Record<string, string> = {
  login: "Логин (3–40 символов, латиница, цифры, точка, дефис, _)",
  password: "Пароль (12–128 символов)",
  old: "Текущий пароль",
  title: "Заголовок",
  body: "Текст",
  name: "Компания",
  status: "Статус",
  steps: "Этапы (по одному на строку)",
  benefits: "Преимущества (по одному на строку)",
  intro: "Описание",
  about: "О компании",
  email: "Публичный email",
  category: "Категория",
  tech: "Технологии",
  url: "Ссылка на проект",
  image: "Обложка из раздела «Файлы»",
  featured: "Избранный проект",
  file: "Публичный файл до 5 МБ (изображение или PDF)",
};
export default function Dashboard({
  me,
  records = [],
  files = [],
  users = [],
  stats = [],
}: any) {
  const owner = me?.role === "owner";
  const [tab, set] = useState(owner ? "stats" : "services"),
    [busy, wait] = useState(false);
  useEffect(() => {
    const k = new URLSearchParams(location.search).get("tab");
    if (
      k &&
      Object.hasOwn(tabs, k) &&
      (owner ||
        ["projects", "services", "reviews", "password", "files"].includes(k))
    )
      set(k);
  }, [owner]);
  async function act(op: string, id = 0, data = new FormData()) {
    if (op === "delete" && !confirm("Удалить безвозвратно?")) return;
    wait(true);
    if (op === "upload") {
      const file = data.get("file");
      try {
        if (!(file instanceof File) || file.size > 5242880) throw Error();
        if (file.type !== "application/pdf") {
          if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
            throw Error();
          const image = await createImageBitmap(file);
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          canvas
            .getContext("2d")!
            .drawImage(image, 0, 0, canvas.width, canvas.height);
          image.close();
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/webp", 0.88),
          );
          if (blob && blob.type === "image/webp" && blob.size <= 5242880)
            data.set("file", blob, file.name.replace(/\.[^.]+$/, "") + ".webp");
        }
      } catch {
        wait(false);
        alert("Выберите JPG, PNG, WebP или PDF до 5 МБ.");
        return;
      }
    }
    const result = await send(data, op, op === "upload" ? "projects" : tab, id);
    wait(false);
    if (result.error) return alert(result.error);
    location.reload();
  }
  function form(op: string, keys: string[], caption: string, row: any = {}) {
    return (
      <form
        method="post"
        key={tab + (row.id || 0)}
        onSubmit={(e) => {
          e.preventDefault();
          act(op, row.id, new FormData(e.currentTarget));
        }}
      >
        {keys.map((k) => (
          <label key={k}>
            {tab === "reviews" && k === "title"
              ? "Автор отзыва"
              : k === "login" && op === "login"
                ? "Логин"
                : labels[k]}
            {["body", "intro", "about", "steps", "benefits"].includes(k) ? (
              <textarea
                name={k}
                defaultValue={row.data?.[k] ?? defaults[k]}
                required
                maxLength={5000}
              />
            ) : k === "image" ? (
              <select required name={k} defaultValue={row.data?.image}>
                <option value="">Выберите изображение</option>
                {files
                  .filter((x: any) => x.mime.startsWith("image/"))
                  .map((x: any) => (
                    <option key={x.id} value={x.id}>
                      {x.name} · {x.id.slice(0, 6)}
                    </option>
                  ))}
              </select>
            ) : (
              <input
                name={k}
                defaultChecked={k === "featured" && !!row.data?.featured}
                defaultValue={
                  k === "featured" ? undefined : (row.data?.[k] ?? row[k])
                }
                required={!["email", "url", "featured"].includes(k)}
                type={
                  ["old", "password"].includes(k)
                    ? "password"
                    : k === "featured"
                      ? "checkbox"
                      : ["url", "email", "file"].includes(k)
                        ? k
                        : "text"
                }
                minLength={k === "password" ? 12 : undefined}
                maxLength={k === "password" ? 128 : 150}
              />
            )}
          </label>
        ))}
        <button className="btn primary" disabled={busy}>
          {caption}
        </button>
      </form>
    );
  }
  const button = (op: string, id: number, text: string) => (
    <button className="btn" disabled={busy} onClick={() => act(op, id)}>
      {text}
    </button>
  );
  if (!me)
    return (
      <main className="admin max-w-lg">
        <a href="/">← Apex Digital</a>
        <h2>Вход для команды</h2>
        <a href="/account">Кабинет клиента</a>
        {form("login", fields.users, "Войти")}
      </main>
    );
  const items = records.filter((r: any) => r.kind === tab);
  return (
    <main className="admin">
      <div className="flex justify-between items-center">
        <a href="/">← На сайт</a>
        {owner && <a href="/account">Заказы и чат</a>} {me.login}
        {button("logout", 0, "Выйти")}
      </div>
      <div className="flex gap-2 flex-wrap mt-6">
        {Object.keys(tabs)
          .filter(
            (k) =>
              owner ||
              ["projects", "services", "reviews", "password", "files"].includes(
                k,
              ),
          )
          .map((k) => (
            <button
              className={"btn " + (k === tab ? "primary" : "")}
              key={k}
              onClick={() => {
                set(k);
                history.replaceState(null, "", "?tab=" + k);
              }}
            >
              {tabs[k]}
            </button>
          ))}
      </div>
      <h2>{tabs[tab]}</h2>
      {tab === "stats" && (
        <div className="panel">
          <h3>За последние семь дней</h3>
          {stats.map((s: any) => (
            <div className="grid grid-cols-3" key={s.day}>
              <b>{s.day}</b>
              <span>Просмотры {s.views || 0}</span>
              <span>Заявки {s.leads}</span>
            </div>
          ))}
        </div>
      )}
      {tab === "leads" &&
        (!items.length
          ? "Заявок пока нет"
          : items.map(({ data: d, id, created }: any) => (
              <div className="panel" key={id}>
                <b>
                  {d.name} ·{" "}
                  {new Date(created).toLocaleString("ru-RU", {
                    timeZone: "Europe/Kyiv",
                  })}
                </b>
                <a href={"mailto:" + d.email}>{d.email}</a>
                <p>
                  {d.company} {d.budget}
                </p>
                <p>{d.body}</p>
                {d.done
                  ? "Обработано"
                  : button("done", id, "Отметить обработанной")}
                {button("delete", id, "Удалить")}
              </div>
            )))}
      {tab === "users" && (
        <>
          <h3>Новый редактор</h3>
          {form("create", fields.users, "Создать редактора")}
          {users.map((u: any) => (
            <div key={u.id} className="panel">
              <b>
                {u.role === "owner"
                  ? "Владелец"
                  : u.role === "client"
                    ? "Клиент"
                    : "Редактор"}{" "}
                · Сессий {u.active}
              </b>
              {form("rename", ["login"], "Изменить логин", u)}
              {button("revoke", u.id, "Завершить все сессии")}
              {u.role === "editor" &&
                button("delete", u.id, "Удалить редактора")}
            </div>
          ))}
        </>
      )}
      {tab === "files" && (
        <>
          {form("upload", fields.files, "Загрузить")}
          {files.map((x: any) => (
            <div className="panel" key={x.id}>
              {x.mime.startsWith("image/") && (
                <img className="w-40" src={"/media/" + x.id} alt="" />
              )}
              <a href={"/media/" + x.id} target="_blank">
                {x.name} · {x.id.slice(0, 6)}
              </a>
              {owner && (
                <button
                  onClick={() => {
                    const f = new FormData();
                    f.set("file", x.id);
                    act("delete", 0, f);
                  }}
                >
                  Удалить
                </button>
              )}
            </div>
          ))}
        </>
      )}
      {tab === "password" &&
        form("password", fields.password, "Сменить пароль и выйти")}
      {tab === "settings" &&
        form("save", fields.settings, "Сохранить", items[0])}
      {["services", "projects", "reviews"].includes(tab) && (
        <>
          <details>
            <summary>+ Добавить</summary>
            {form("save", fields[tab], "Опубликовать")}
          </details>
          {items.map((r: any) => (
            <details className="mt-3" key={r.id}>
              <summary>{r.data.title} · Изменить</summary>
              {form("save", fields[tab], "Сохранить", r)}
              {button("delete", r.id, "Удалить")}
            </details>
          ))}
        </>
      )}
    </main>
  );
}
