import { current, database } from "../../lib/server";
import { redirect } from "next/navigation";
import Workspace from "./Workspace";
export const metadata = {
  title: "Кабинет | Apex Digital",
  robots: { index: false, follow: false },
};
export default async function Page() {
  const db = database();
  const me = await current(db);
  if (me?.role === "editor") redirect("/admin");
  return <Workspace login={me?.login} owner={me?.role === "owner"} />;
}
