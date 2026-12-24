import { z } from "zod";
import { LogoSpecSchema } from "@/engine/types";
import { track } from "@/server/db";
import { body, ip, limit, route } from "@/server/http";
import { abrirVotacao, MAX_OPCOES } from "@/server/votos";
const Pedido = z.object({ opcoes: z.array(LogoSpecSchema).min(2, "Guarde pelo menos dois logos para comparar.").max(MAX_OPCOES, `Escolha até ${MAX_OPCOES} logos.`) });
export const POST = route(async (req) => {
  await limit(`votacao:${ip(req)}`, 20, 3600);
  const r = await abrirVotacao((await body(req, Pedido)).opcoes);
  void track("votacao");
  return Response.json(r, { status: 201 });
});
