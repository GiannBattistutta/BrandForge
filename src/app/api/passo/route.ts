import { z } from "zod";
import { track } from "@/server/db";
import { body, ip, limit, route } from "@/server/http";
/** Soma um na contagem do dia. Não recebe nem guarda quem foi. */
export const POST = route(async (req) => {
  await limit(`passo:${ip(req)}`, 60, 3600);
  const { passos } = await body(req, z.object({ passos: z.array(z.enum(["visita", "comecou", "opcoes", "editor"])).min(1).max(4) }));
  for (const p of new Set(passos)) track(p);
  return Response.json({ ok: true });
});
