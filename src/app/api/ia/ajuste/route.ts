import { z } from "zod";
import { FONTS, LAYOUTS, SHAPES, STYLE_IDS } from "@/engine/types";
import { traduzir } from "@/server/ai";
import { body, ip, limit, route } from "@/server/http";
const curto = z.string().trim().max(40);
/** Um pedido livre do editor vira ordens de uma lista fechada. O nome do logo não vem junto: não é preciso. */
export const POST = route(async (req) => {
  await limit(`ia-ajuste:${ip(req)}`, 40, 3600);
  const { pedido, logo } = await body(req, z.object({ pedido: z.string().trim().min(1).max(200), logo: z.object({ layout: z.enum(LAYOUTS), style: z.enum(STYLE_IDS), shape: z.enum(SHAPES), font: z.enum(FONTS.map((f) => f.id)), simbolo: curto, cor: curto, fundo: curto, frase: z.boolean() }) }));
  return Response.json({ ordem: await traduzir(pedido, logo) });
});
