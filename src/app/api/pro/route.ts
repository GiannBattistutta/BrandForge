import { z } from "zod";
import { requireUser } from "@/server/auth";
import { body, origin, route } from "@/server/http";
import { buyPro } from "@/server/pay";
export const POST = route(async (req) => {
  const u = await requireUser();
  const { plano } = await body(req, z.object({ plano: z.enum(["mensal", "anual"]) }));
  return Response.json({ url: await buyPro(u, plano, origin(req)) });
});
