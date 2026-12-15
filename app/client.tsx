"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X, LogIn } from "lucide-react";
export async function send(data: FormData, op: string, kind = "", id = 0) {
  data.set("op", op);
  data.set("kind", kind);
  data.set("id", String(id));
  try {
    return await (
      await fetch("/api", {
        method: "POST",
        headers: { "x-apex": "1" },
        body: data,
      })
    ).json();
  } catch {
    return { error: "Проверьте подключение и повторите отправку" };
  }
}
export function Navigation({ reviews }: { reviews: boolean }) {
  const base = "/";
  const [open, set] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => void send(new FormData(), "view"), 250);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <nav className={open ? "open" : ""} onClick={() => set(false)}>
        <a href={base + "#services"}>Услуги</a>
        <a href="/portfolio">Портфолио</a>
        <a href={base + "#about"}>О нас</a>
        <a href={base + "#process"}>Этапы работы</a>
        {reviews && <a href={base + "#reviews"}>Отзывы</a>}
        <a href="/#contact">Контакты</a>
      </nav>
      <a className="signin" href="/account">
        <LogIn size={18} aria-hidden="true" />
        Войти
      </a>
      <a className="btn primary" href={base + "#contact"}>
        Обсудить проект <ArrowUpRight />
      </a>
      <button
        className="toggle"
        aria-label="Меню"
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </>
  );
}
export function Contact() {
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      method="post"
      className="grid sm:grid-cols-2 gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget;
        wait(true);
        const r = await send(new FormData(f), "contact");
        wait(false);
        set(
          r.error || "Спасибо! Заявка принята. Ответим по электронной почте.",
        );
        if (r.ok) f.reset();
      }}
    >
      {[
        ["name", "Имя"],
        ["email", "Email"],
        ["company", "Компания"],
        ["budget", "Бюджет и валюта"],
      ].map(([k, l], i) => (
        <label key={k}>
          {l}
          {i < 2 ? " *" : ""}
          <input
            required={i < 2}
            type={i === 1 ? "email" : "text"}
            name={k}
            maxLength={150}
          />
        </label>
      ))}
      <label className="sm:col-span-2">
        Описание проекта *<textarea required name="body" maxLength={5000} />
      </label>
      <button disabled={busy} className="btn primary">
        Отправить заявку <ArrowUpRight />
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
export function Gallery({ items, all }: { items: any[]; all: boolean }) {
  const [cat, set] = useState("");
  return (
    <>
      {all && (
        <div className="flex gap-2 flex-wrap mb-6">
          {["", ...new Set(items.map((x) => x.category))].map((x) => (
            <button
              className={"btn " + (cat === x ? "primary" : "")}
              key={x}
              data-filter={x}
              onClick={() => set(x)}
            >
              {x || "Все"}
            </button>
          ))}
        </div>
      )}
      <div className="grid md:grid-cols-2 gap-8">
        {items
          .filter((x) => !cat || x.category === cat)
          .map((x) => (
            <article key={x.id} data-category={x.category}>
              <img
                loading="lazy"
                className="aspect-video w-full rounded-3xl object-cover mb-5"
                src={"/media/" + x.image}
                alt={x.title}
              />
              <small>{x.category}</small>
              <h3>{x.title}</h3>
              <p>{x.body}</p>
              <p>{x.tech}</p>
              {x.url && (
                <a
                  className="btn mt-4"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={x.url}
                >
                  Открыть проект <ArrowUpRight />
                </a>
              )}
            </article>
          ))}
      </div>
    </>
  );
}
