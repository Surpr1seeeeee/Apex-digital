import { siteUrl } from "../lib/server";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const origin = await siteUrl();
  return ["", "/portfolio"].map((path) => ({
    url: origin + path,
  }));
}
