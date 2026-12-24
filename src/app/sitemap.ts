import type { MetadataRoute } from "next";
import { TIPOS } from "@/lib/tipos";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const site = (process.env.APP_ORIGIN || "http://localhost:3210").replace(/\/$/, "");
  return ["", "/criar", "/entrevista", "/planos", "/ajuda", "/logo-para", ...TIPOS.map((t) => `/logo-para/${t.slug}`), "/termos", "/privacidade"].map((p) => ({ url: `${site}${p}` }));
}
