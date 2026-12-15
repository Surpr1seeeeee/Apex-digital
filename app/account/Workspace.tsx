"use client";
import { useState, useRef, useEffect, FormEvent } from "react";
import { send } from "../client";
import {
  ArrowUpRight,
  Plus,
  FileDown,
  Send,
  MessagesSquare,
  FolderOpen,
} from "lucide-react";
import { stages } from "../../lib/content";
type Order = {
  id: number;
  title: string;
  login: string;
  stage: number;
  unread: number;
  created: string;
};
type Message = {
  id: number;
  mine: boolean;
  client: boolean;
  content: string;
  filename?: string;
  created: string;
};
type Data = { orders: Order[]; messages: Message[]; selected: number };
function date(s: string) {
  return new Date(s).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
export default function Workspace({
  login,
  owner,
}: {
  login?: string;
  owner: boolean;
}) {
  const [mode, modeTo] = useState(login ? "list" : "login"),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [data, set] = useState<Data>(),
    [choice, choose] = useState(0),
    [version, refresh] = useState(0),
    [files, showFiles] = useState(false);
  const active = data?.orders.find((o) => o.id === data.selected);
  const thread = useRef<HTMLDivElement>(null);
  const last = data?.messages.at(-1)?.id;
  const password = mode === "password",
    register = mode === "register";
  function change(next: string) {
    modeTo(next);
    warn("");
    showFiles(false);
  }
  useEffect(() => {
    if (!login) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/orders?id=" + choice, { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) {
          location.reload();
          return;
        }
        if (!res.ok) throw Error();
        const next: Data = await res.json();
        if (!cancelled) {
          warn((m) => (m.startsWith("Нет связи") ? "" : m));
          set(next);
          if (!choice && next.selected) choose(next.selected);
        }
      } catch {
        if (!cancelled)
          warn("Нет связи с сервером. Повторим через несколько секунд.");
      }
    }
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 6000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [choice, version, login]);
  useEffect(() => {
    if (!active || !last || mode !== "list") return;
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
    if (active.unread && !files) {
      const f = new FormData();
      f.set("last", String(last));
      send(f, "read", "orders", active.id).then((r) => {
        if (r.ok) refresh((v) => v + 1);
      });
    }
  }, [last, active?.id, mode, files]);
  async function submit(op: string, e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    const form = e?.currentTarget;
    const f = new FormData(form);
    wait(true);
    warn("");
    let result = await send(f, op, "orders", active?.id);
    if (op === "register" && result.ok) result = await send(f, "login");
    wait(false);
    if (result.error) {
      warn(result.error);
      return;
    }
    if (["register", "login", "logout", "password"].includes(op)) {
      location.assign(
        result.role && result.role !== "client" ? "/admin" : "/account",
      );
      return;
    }
    if (op === "order") {
      choose(result.id);
      change("list");
    }
    if (op === "message") form?.reset();
    refresh((v) => v + 1);
  }
  const back = (
    <button type="button" onClick={() => change("list")}>
      ← К заказам
    </button>
  );
  const notice = error && (
    <p className="problem" role="alert">
      {error}
    </p>
  );
  return (
    <div className="workspace">
      <div className="wrap">
        <div className="bar">
          <a href="/" className="logo">
            <img src="/icon.svg" alt="" />
            <span>
              <strong>Apex</strong> Digital
            </span>
          </a>
          {login && (
            <div className="flex items-center gap-4 flex-wrap">
              <b>{login}</b>
              {owner && <a href="/admin">Управление</a>}
              <button onClick={() => change("password")}>Пароль</button>
              <button disabled={busy} onClick={() => submit("logout")}>
                Выйти
              </button>
            </div>
          )}
        </div>
        {!login || password ? (
          <form
            method="post"
            className="frost gate"
            onSubmit={(e) => submit(mode, e)}
          >
            {password ? (
              back
            ) : (
              <div className="switch">
                {["login", "register"].map((k, i) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={mode === k}
                    onClick={() => change(k)}
                  >
                    {i ? "Регистрация" : "Вход"}
                  </button>
                ))}
              </div>
            )}
            <h2>
              {password
                ? "Изменить пароль"
                : register
                  ? "Создать кабинет"
                  : "Личный кабинет"}
            </h2>
            <p>
              {password
                ? "После смены пароля войдите снова."
                : register
                  ? "Для клиентов Apex Digital. Сохраните логин и пароль."
                  : "Заказы, переписка и файлы проекта"}
            </p>
            {password ? (
              <label>
                Текущий пароль
                <input
                  name="old"
                  autoComplete="current-password"
                  type="password"
                  required
                />
              </label>
            ) : (
              <label>
                Логин
                <input
                  name="login"
                  pattern="[A-Za-z0-9_.\-]{3,40}"
                  title="3–40 символов, латиница, цифры, точка, дефис или _"
                  autoComplete="username"
                  required
                />
                {register && (
                  <span>
                    3–40 символов, латиница, цифры, точка, дефис или _
                  </span>
                )}
              </label>
            )}
            <label>
              {password ? "Новый пароль" : "Пароль"}
              <input
                required
                type="password"
                autoComplete={
                  register || password ? "new-password" : "current-password"
                }
                name="password"
                minLength={12}
                maxLength={128}
              />
              {(register || password) && <span>От 12 символов</span>}
            </label>
            {notice}
            <button disabled={busy} className="btn primary">
              {password
                ? "Сохранить"
                : register
                  ? "Зарегистрироваться"
                  : "Войти"}{" "}
              <ArrowUpRight />
            </button>
          </form>
        ) : mode === "order" ? (
          <form
            method="post"
            className="gate frost"
            onSubmit={(e) => submit("order", e)}
          >
            {back}
            <h2>Новый заказ</h2>
            <label>
              Название проекта
              <input name="title" required maxLength={150} />
            </label>
            <label>
              Расскажите о задаче
              <textarea required name="content" maxLength={5000} />
            </label>
            {notice}
            <button className="btn primary" disabled={busy}>
              Отправить заявку
            </button>
          </form>
        ) : (
          <>
            <div className="bar">
              <h2>{owner ? "Заказы клиентов" : "Мои заказы"}</h2>
              {!owner && (
                <button className="btn primary" onClick={() => change("order")}>
                  <Plus /> Новый заказ
                </button>
              )}
            </div>
            {notice}
            {!data ? (
              <p>Загрузка заказов…</p>
            ) : !active ? (
              <div className="frost empty">
                <MessagesSquare size={38} />
                <h3>Пока нет заказов</h3>
                <p>
                  {owner
                    ? "Здесь появятся заявки из кабинетов клиентов."
                    : "Создайте первый заказ, чтобы обсудить задачу с командой и передать файлы."}
                </p>
              </div>
            ) : (
              <div className="orders">
                <aside>
                  {data.orders.map((o) => (
                    <button
                      key={o.id}
                      className="frost"
                      aria-pressed={active.id === o.id}
                      onClick={() => {
                        choose(o.id);
                        change("list");
                      }}
                    >
                      <small>
                        № {o.id} {owner && " · " + o.login}{" "}
                        {o.unread > 0 && " · Новых: " + o.unread}
                      </small>
                      <strong>{o.title}</strong>
                      {stages[o.stage]}
                    </button>
                  ))}
                </aside>
                <section key={active.id} className="frost conversation">
                  <small>
                    Заказ № {active.id} · {date(active.created)}
                  </small>
                  <h3>{active.title}</h3>
                  <div className="stageLabel">
                    Этап {active.stage + 1} из {stages.length} ·{" "}
                    {stages[active.stage]}
                  </div>
                  <div className="tracker">
                    {stages.map((s, i) => (
                      <span key={s} data-reached={i <= active.stage}>
                        <em>{s}</em>
                      </span>
                    ))}
                  </div>
                  {owner && (
                    <form
                      method="post"
                      className="bar"
                      onSubmit={(e) => submit("stage", e)}
                    >
                      <select
                        aria-label="Статус заказа"
                        key={active.stage}
                        defaultValue={active.stage}
                        name="stage"
                      >
                        {stages.map((s, i) => (
                          <option key={s} value={i}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button className="btn" disabled={busy}>
                        Изменить статус
                      </button>
                    </form>
                  )}
                  <div className="switch">
                    <button
                      aria-pressed={!files}
                      onClick={() => showFiles(false)}
                    >
                      <MessagesSquare size={17} /> Чат
                    </button>
                    <button
                      aria-pressed={files}
                      onClick={() => showFiles(true)}
                    >
                      <FolderOpen size={17} /> Файлы
                    </button>
                  </div>
                  <div className="thread" ref={thread} aria-live="polite">
                    {files && !data.messages.some((m) => m.filename) && (
                      <p>Файлы из чата появятся здесь.</p>
                    )}
                    {data.messages
                      .filter((m) => !files || m.filename)
                      .map((m) => (
                        <div
                          className={m.mine ? "bubble own" : "bubble"}
                          key={m.id}
                        >
                          <time>
                            {m.mine
                              ? "Вы"
                              : m.client
                                ? active.login
                                : "Apex Digital"}{" "}
                            · {date(m.created)}
                          </time>
                          {!files && m.content && <p>{m.content}</p>}
                          {m.filename && (
                            <a href={"/orders/" + m.id} download>
                              <FileDown size={18} />
                              {m.filename}
                            </a>
                          )}
                        </div>
                      ))}
                  </div>
                  <form
                    method="post"
                    className="composer"
                    hidden={files}
                    onSubmit={(e) => submit("message", e)}
                  >
                    <textarea
                      aria-label="Сообщение"
                      name="content"
                      placeholder="Напишите сообщение…"
                      maxLength={5000}
                    />
                    <div className="bar">
                      <label>
                        PDF, JPG, PNG, WebP, TXT до 5 МБ
                        <input
                          type="file"
                          name="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp,.txt"
                        />
                      </label>
                      <button className="btn primary" disabled={busy}>
                        Отправить <Send size={17} />
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
