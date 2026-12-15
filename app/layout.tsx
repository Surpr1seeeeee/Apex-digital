import "@fontsource-variable/manrope/index.css";
import "./style.css";
export const metadata = {
  title: "Apex Digital — разработка сайтов и цифровых продуктов",
  description:
    "Дизайн интерфейсов, разработка сайтов, боты и автоматизация для бизнеса.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
