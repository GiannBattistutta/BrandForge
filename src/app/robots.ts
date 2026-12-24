import type { MetadataRoute } from "next";
export const dynamic = "force-dynamic";
/** Sem endereço público definido é cópia de teste: fica fora do Google. As telas da pessoa pedem isso sozinhas (`noindex`). */
export default function robots(): MetadataRoute.Robots {
  const site = process.env.APP_ORIGIN?.replace(/\/$/, "");
  return site ? { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${site}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
