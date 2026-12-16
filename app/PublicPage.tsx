import { database } from "../lib/server";
import { defaults } from "../lib/content";
import { dictionaries, type Locale } from "../lib/i18n";

import { Navigation, Contact, Gallery } from "./client";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowRight,
  PanelsTopLeft,
  PenTool,
  Bot,
  CodeXml,
  Layers,
  Plus,
} from "lucide-react";
export default async function Site({ all = false, locale = "ru" }: { all?: boolean; locale?: Locale }) {
  const t = dictionaries[locale];
  let rows: any[] = [];
  try {
    const db = database();
    rows =
      await db`select id,kind,data from records where kind in ('settings','projects','services','reviews') order by id`;
  } catch {
    // Базовые данные позволяют странице работать до настройки локальной БД.
  }
  const base = "/";
  const get = (k: string) =>
    rows.filter((x) => x.kind === k).map((x) => ({ ...x.data, id: x.id }));
  const settings = get("settings")[0];
  const s = settings ?? {
    id: 0,
    name: "Apex Digital",
    title: t.heroTitle,
    intro: t.intro,
    about: t.fallbackAbout,
    email: "",
    status: t.status,
  };
  const projects = get("projects").reverse(),
    reviews = get("reviews"),
    selected = projects.filter((x) => x.featured);
  const logo = (
    <a className="logo" href="/">
      <img src={base + "icon.svg"} alt="" />
      <span>
        {s.name === "Apex Digital" ? (
          <>
            <strong>Apex</strong> Digital
          </>
        ) : (
          s.name
        )}
      </span>
    </a>
  );
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          {logo}
          <Navigation reviews={!!reviews.length} locale={locale} t={t} />
        </div>
      </header>
      <main>
        {!all && (
          <>
            <section className="hero">
              <div className="wrap">
                <img
                  className="sculpture"
                  fetchPriority="high"
                  src={base + "a.webp"}
                  alt=""
                />
                <div className="copy">
                  <div className="availability">
                    <i />
                    {s.status}
                  </div>
                  <h1>
                    {s.title === "Создаём сайты и цифровые продукты" ? (
                      locale === "ru" ? (
                        <>
                          {t.heroLine1}
                          <br />и{" "}
                          <span>
                            {t.heroLine2}
                            <br />
                            {t.heroLine3}
                          </span>
                        </>
                      ) : (
                        <>{t.heroTitle}</>
                      )
                    ) : (
                      s.title
                    )}
                  </h1>
                  <p>{s.intro}</p>
                  <div className="actions flex gap-4">
                    <a className="btn primary" href="#contact">
                      {t.discussProject} <ArrowUpRight />
                    </a>
                    <a className="btn" href="#services">
                      {t.ourServices} <ArrowDown />
                    </a>
                  </div>
                </div>
              </div>
            </section>
            <section id="services" className="tint">
              <div className="wrap">
                <h2>{t.ourServices}</h2>
                <div className="cards">
                  {(get("services").length
                    ? get("services")
                    : [
                        { id: 1, title: "Разработка сайтов", body: "Лендинги, корпоративные сайты и интернет-магазины с удобной системой управления." },
                        { id: 2, title: "UI/UX и веб-дизайн", body: "Исследуем путь пользователя, собираем прототип и создаём дизайн-систему." },
                        { id: 3, title: "Боты и автоматизация", body: "Чат-боты для поддержки и продаж, интеграция с CRM и автоматизация заявок." },
                        { id: 4, title: "Программирование", body: "Разрабатываем API, личные кабинеты и внутренние сервисы." },
                        { id: 5, title: "Digital-решения для бизнеса", body: "Связываем сайт, аналитику и рабочие инструменты команды." },
                      ]
                  ).map((x, i) => {
                    const Icon = [PanelsTopLeft, PenTool, Bot, CodeXml, Layers][
                      i % 5
                    ];
                    return (
                      <details key={x.id}>
                        <summary>
                          <b>
                            <Icon />
                          </b>
                          <Plus />
                          <h3>{x.title}</h3>
                        </summary>
                        <p>{x.body}</p>
                        <a href={"#contact"}>
                          {t.discussTask} <ArrowRight />
                        </a>
                      </details>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}
        {(all || !!projects.length) && (
          <section className="wrap blockspace">
            <div className="flex items-center justify-between flex-wrap">
              <h2>{all ? t.portfolio : t.featuredProjects}</h2>
              {!all && (
                <a className="btn mb-8" href={"/portfolio"}>
                  {t.allProjects} <ArrowRight />
                </a>
              )}
            </div>
            {projects.length ? (
              <Gallery
                all={all}
                t={t}
                items={
                  all
                    ? projects
                    : (selected.length ? selected : projects).slice(0, 4)
                }
              />
            ) : (
              <p>{t.emptyProjects}</p>
            )}
          </section>
        )}
        {!all && (
          <>
            <section className="wrap blockspace split" id="about">
              <h2>{t.aboutCompany}</h2>
              <div>
                <p>{s.about}</p>
                <h3>{t.benefits}</h3>
                <ul className="list-disc pl-6">
                  {String(s.benefits || t.defaultBenefits || defaults.benefits)
                    .split("\n")
                    .filter(Boolean)
                    .map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                </ul>
              </div>
            </section>
            <section className="tint" id="process">
              <div className="wrap">
                <h2>{t.stages}</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {String(s.steps || t.defaultSteps || defaults.steps)
                    .split("\n")
                    .filter(Boolean)
                    .map((t, i) => (
                      <div key={t}>
                        <small>0{i + 1}</small>
                        <h3>{t}</h3>
                      </div>
                    ))}
                </div>
              </div>
            </section>
            {!!reviews.length && (
              <section className="wrap blockspace" id="reviews">
                <h2>{t.reviewsTitle}</h2>
                <div className="cards">
                  {reviews.map((r) => (
                    <blockquote key={r.id}>
                      <p>«{r.body}»</p>
                      <h3>{r.title}</h3>
                    </blockquote>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
        <section id="contact" className="wrap blockspace split">
          <div>
            <h2>{t.discussTitle}</h2>
            {s.email && <a href={"mailto:" + s.email}>{s.email}</a>}
          </div>
          <Contact t={t} />
        </section>
      </main>
      <footer className="wrap flex justify-between items-center">
        {logo}
        <a href="#">{t.toTop} ↑</a>
      </footer>
    </>
  );
}
