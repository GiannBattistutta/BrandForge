import { covers } from "@/lib/plans";
import { requireUser } from "@/server/auth";
import { track } from "@/server/db";
import { Fail, limit, route } from "@/server/http";
import { buildZip, FILES, slug, caminho } from "@/server/files";
import { getProject } from "@/server/projects";
export const maxDuration = 60;
/** O arquivo é redesenhado aqui, a partir da receita salva. O navegador nunca envia a arte. */
export const GET = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(), p = await getProject(u, (await params).id);
  if (p.brand) throw new Fail(402, `Esta compra vale para "${p.brand}".`);
  if (p.tier === "gratis") throw new Fail(402, "Escolha um pacote para baixar estes arquivos.");
  await limit(`baixar:${u.id}`, 80, 3600);
  const want = new URL(req.url).searchParams.get("f") ?? "zip";
  const send = (data: Uint8Array, name: string, type: string) => new Response(data as BodyInit, { headers: { "content-type": type, "content-disposition": `attachment; filename="${name}"`, "cache-control": "private, no-store" } });
  void track("baixou");
  if (want === "zip") return send(await buildZip(p.spec, p.tier), `${slug(p.spec.name)}.zip`, "application/zip");
  const f = FILES.find((x) => x.id === want);
  if (!f) throw new Fail(404, "Arquivo não encontrado.");
  if (!covers(p.tier, f.need)) throw new Fail(402, "Este arquivo faz parte de um pacote maior.");
  return send(await f.make(p.spec), `${slug(p.spec.name)}-${caminho(f, p.spec).split("/").pop()}`, f.type);
});
