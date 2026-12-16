import { cookies } from "next/headers";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { isLocale } from "../lib/i18n";
export const metadata = {
  title: "Apex Digital — разработка сайтов и цифровых продуктов",
  description:
    "Дизайн интерфейсов, разработка сайтов, боты и автоматизация для бизнеса.",
};
export default async function Layout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const value = cookieStore.get("apex_locale")?.value;
  const lang = isLocale(value) ? value : "ru";
  return (
    <html lang={lang === "uk" ? "uk" : lang}>
      <body>{children}</body>
    </html>
  );
}
