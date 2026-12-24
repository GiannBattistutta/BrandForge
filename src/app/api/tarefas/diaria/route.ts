import { createHash, timingSafeEqual } from "node:crypto";
import { tarefasDoDia } from "@/server/avisos";
import { Fail, route } from "@/server/http";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const resumo = (t: string) => createHash("sha256").update(t).digest();
/** Chamada uma vez por dia pela hospedagem (ver vercel.json), com a senha em `CRON_SECRET`. Sem a senha configurada, o endereço não existe. */
export const GET = route(async (req) => {
  const senha = process.env.CRON_SECRET;
  if (!senha) throw new Fail(404, "Não encontrado.");
  if (!timingSafeEqual(resumo(req.headers.get("authorization") ?? ""), resumo(`Bearer ${senha}`))) throw new Fail(401, "Sem permissão.");
  await tarefasDoDia();
  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
});
