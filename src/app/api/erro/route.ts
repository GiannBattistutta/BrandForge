import { z } from "zod";
import { avisarErro } from "@/server/avisos";
import { depois } from "@/server/db";
import { body, ip, limit, route } from "@/server/http";
/** Uma tela travou no aparelho de alguém. Chega só o nome da tela e o texto do erro. */
export const POST = route(async (req) => {
  await limit(`erro:${ip(req)}`, 2, 86400);
  const { tela, erro } = await body(req, z.object({ tela: z.string().max(200), erro: z.string().max(300) }));
  // Só a primeira parte do endereço, e só com letras: o resto pode dizer de quem é.
  const nome = /^\/([a-z-]{0,30})/.exec(tela)?.[1] ?? "";
  depois(() => avisarErro(`Tela /${nome}`, erro.replace(/\s+/g, " "), "tela"));
  return Response.json({ ok: true });
});
