import { cookies } from "next/headers";
import { isLocale, type Locale } from "../../lib/i18n";
import Site from "../PublicPage";

export const dynamic = "force-dynamic";
export default async function Home() {
  const cookieStore = await cookies();
  const value = cookieStore.get("apex_locale")?.value;
  const locale: Locale = isLocale(value) ? value : "ru";
  return <Site all locale={locale} />;
}
export const metadata = { title: "Портфолио — Apex Digital" };
