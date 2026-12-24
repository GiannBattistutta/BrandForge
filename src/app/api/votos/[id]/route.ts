import { z } from "zod";
import { body, ip, limit, route } from "@/server/http";
import { apagarVotacao, verVotacao, votar } from "@/server/votos";
type C = { params: Promise<{ id: string }> };
const Voto = z.object({ eleitor: z.string().min(16).max(64), escolha: z.number().int().min(0).max(9) });
const ver = async (id: string) => { const { opcoes, votos, ate } = await verVotacao(id); return Response.json({ opcoes, votos, ate }, { headers: { "cache-control": "no-store" } }); };
export const GET = route<C>(async (_req, { params }) => ver((await params).id));
export const POST = route<C>(async (req, { params }) => {
  const { id } = await params;
  await verVotacao(id); // Link inventado para aqui, sem ocupar o banco.
  // Num grupo de WhatsApp muita gente sai pela mesma rede: o limite barra robô, não a família.
  await limit(`voto:${id}:${ip(req)}`, 150, 3600);
  const v = await body(req, Voto);
  await votar(id, v.eleitor, v.escolha);
  return ver(id);
});
export const DELETE = route<C>(async (req, { params }) => { await apagarVotacao((await params).id, (await body(req, z.object({ chave: z.string().min(16).max(64) }))).chave); return Response.json({ ok: true }); });
