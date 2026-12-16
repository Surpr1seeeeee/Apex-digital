"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X, LogIn } from "lucide-react";
import { locales, type Dictionary, type Locale } from "../lib/i18n";
export async function send(data: FormData, op: string, kind = "", id = 0, connectionError = "Проверьте подключение и повторите отправку") {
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
    return { error: connectionError };
  }
}
export function LocaleSwitcher({ locale }: { locale: Locale }) {
  function changeLocale(value: Locale) {
    document.cookie = `apex_locale=${value}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }
  return (
    <div className="locale-switcher" aria-label="Language">
      {locales.map((item) => (
        <button
          key={item.value}
          type="button"
          className={locale === item.value ? "active" : ""}
          aria-label={item.label}
          aria-pressed={locale === item.value}
          onClick={() => changeLocale(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function Navigation({ reviews, locale, t }: { reviews: boolean; locale: Locale; t: Dictionary }) {
  const base = "/";
  const [open, set] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => void send(new FormData(), "view"), 250);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <nav className={open ? "open" : ""} onClick={() => set(false)}>
        <a href={base + "#services"}>{t.services}</a>
        <a href="/portfolio">{t.portfolio}</a>
        <a href={base + "#about"}>{t.about}</a>
        <a href={base + "#process"}>{t.process}</a>
        {reviews && <a href={base + "#reviews"}>{t.reviews}</a>}
        <a href="/#contact">{t.contacts}</a>
      </nav>
      <a className="signin" href="/account">
        <LogIn size={18} aria-hidden="true" />
        {t.signIn}
      </a>
      <LocaleSwitcher locale={locale} />
      <a className="btn primary" href={base + "#contact"}>
        {t.discussProject} <ArrowUpRight />
      </a>
      <button
        className="toggle"
        aria-label={t.menu}
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </>
  );
}
export function Contact({ t }: { t: Dictionary }) {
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
        const r = await send(new FormData(f), "contact", "", 0, t.connectionError);
        wait(false);
        set(
          r.error || t.requestSuccess,
        );
        if (r.ok) f.reset();
      }}
    >
      {[
        ["name", t.name],
        ["email", t.email],
        ["company", t.company],
        ["budget", t.budget],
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
        {t.description} *<textarea required name="body" maxLength={5000} />
      </label>
      <button disabled={busy} className="btn primary">
        {t.sendRequest} <ArrowUpRight />
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
export function Gallery({ items, all, t }: { items: any[]; all: boolean; t: Dictionary }) {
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
              {x || t.all}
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
                  {t.openProject} <ArrowUpRight />
                </a>
              )}
            </article>
          ))}
      </div>
    </>
  );
}
