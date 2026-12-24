import { tipoDeLogo, TIPOS } from "@/lib/tipos";
import { desenhosDe, svgDe } from "@/server/desenhos";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => TIPOS.flatMap((t) => desenhosDe(t).map((d) => ({ tipo: t.slug, nome: `${d.nome}.svg` })));
export async function GET(_req: Request, { params }: { params: Promise<{ tipo: string; nome: string }> }) {
  const { tipo, nome } = await params, t = tipoDeLogo(tipo), d = t && desenhosDe(t).find((x) => `${x.nome}.svg` === nome);
  if (!d) return new Response(null, { status: 404 });
  return new Response(svgDe(d), { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400, stale-while-revalidate=604800" } });
}
