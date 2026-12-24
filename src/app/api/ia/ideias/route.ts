import { z } from "zod";
import { PURPOSES } from "@/engine/purposes";
import { ideias } from "@/server/ai";
import { body, ip, limit, route } from "@/server/http";
const texto = (max: number) => z.string().trim().max(max);
/** Ideias de nome ou de frase. Lista vazia quer dizer: fique com as das regras. */
export const POST = route(async (req) => {
  await limit(`ia-ideias:${ip(req)}`, 40, 3600);
  const d = await body(req, z.object({ tipo: z.enum(["nome", "frase"]), uso: z.enum(PURPOSES.map((p) => p.id)), sobre: texto(800).default(""), nome: texto(40).default(""), palavra: texto(24).default(""), ja: z.array(texto(60)).max(60).default([]) }));
  return Response.json({ ideias: await ideias(d) });
});
