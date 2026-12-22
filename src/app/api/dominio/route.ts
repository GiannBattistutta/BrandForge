import { plain } from "@/engine/search";
import { ip, limit, route } from "@/server/http";
type Status = "livre" | "ocupado" | "nao-verificado";
/** Falha nunca vira "livre". */
async function look(url: string): Promise<Status> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { accept: "application/rdap+json" }, cache: "no-store" });
    return r.status === 404 ? "livre" : r.ok ? "ocupado" : "nao-verificado";
  } catch { return "nao-verificado"; }
}
export const GET = route(async (req) => {
  await limit(`dominio:${ip(req)}`, 30, 3600);
  const n = plain(new URL(req.url).searchParams.get("nome") ?? "").replace(/&/g, "e").replace(/[^a-z0-9]/g, "").slice(0, 60);
  if (n.length < 2) return Response.json({ dominios: [] });
  const [br, com] = await Promise.all([look(`https://rdap.registro.br/domain/${n}.com.br`), look(`https://rdap.verisign.com/com/v1/domain/${n}.com`)]);
  return Response.json({ dominios: [{ nome: `${n}.com.br`, status: br }, { nome: `${n}.com`, status: com }] });
});
