import { database } from "../lib/server";
import { defaults } from "../lib/content";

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
export default async function Site({ all = false }: { all?: boolean }) {
  const db = database();
  const rows =
    await db`select id,kind,data from records where kind in ('settings','projects','services','reviews') order by id`;
  const base = "/";
  const get = (k: string) =>
    rows.filter((x) => x.kind === k).map((x) => ({ ...x.data, id: x.id }));
  const [s] = get("settings"),
    projects = get("projects").reverse(),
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
          <Navigation reviews={!!reviews.length} />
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
                      <>
                        Создаём сайты
                        <br />и{" "}
                        <span>
                          цифровые
                          <br />
                          продукты
                        </span>
                      </>
                    ) : (
                      s.title
                    )}
                  </h1>
                  <p>{s.intro}</p>
                  <div className="actions flex gap-4">
                    <a className="btn primary" href="#contact">
                      {"Обсудить проект"} <ArrowUpRight />
                    </a>
                    <a className="btn" href="#services">
                      Наши услуги <ArrowDown />
                    </a>
                  </div>
                </div>
              </div>
            </section>
            <section id="services" className="tint">
              <div className="wrap">
                <h2>Наши услуги</h2>
                <div className="cards">
                  {get("services").map((x, i) => {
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
                          {"Обсудить задачу"} <ArrowRight />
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
              <h2>{all ? "Портфолио" : "Избранные проекты"}</h2>
              {!all && (
                <a className="btn mb-8" href={"/portfolio"}>
                  Все проекты <ArrowRight />
                </a>
              )}
            </div>
            {projects.length ? (
              <Gallery
                all={all}
                items={
                  all
                    ? projects
                    : (selected.length ? selected : projects).slice(0, 4)
                }
              />
            ) : (
              <p>
                Здесь появятся опубликованные проекты. Расскажите о вашей
                задаче, чтобы обсудить подход и сроки.
              </p>
            )}
          </section>
        )}
        {!all && (
          <>
            <section className="wrap blockspace split" id="about">
              <h2>О компании</h2>
              <div>
                <p>{s.about}</p>
                <h3>Что вы получаете</h3>
                <ul className="list-disc pl-6">
                  {String(s.benefits || defaults.benefits)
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
                <h2>Этапы работы</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {String(s.steps || defaults.steps)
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
                <h2>Отзывы клиентов</h2>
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
            <h2>Обсудим проект?</h2>
            {s.email && <a href={"mailto:" + s.email}>{s.email}</a>}
          </div>
          <Contact />
        </section>
      </main>
      <footer className="wrap flex justify-between items-center">
        {logo}
        <a href="#">Наверх ↑</a>
      </footer>
    </>
  );
}
