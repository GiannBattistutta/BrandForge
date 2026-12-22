import { z } from "zod";
import { interpret } from "@/server/ai";
import { track } from "@/server/db";
import { body, ip, limit, route } from "@/server/http";
export const POST = route(async (req) => {
  await limit(`ia:${ip(req)}`, 20, 3600);
  const { texto } = await body(req, z.object({ texto: z.string().trim().min(1).max(800, "Resuma em até 800 letras.") }));
  void track("entrevista");
  return Response.json(await interpret(texto));
});
