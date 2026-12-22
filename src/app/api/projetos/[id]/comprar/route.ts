import { z } from "zod";
import { requireUser } from "@/server/auth";
import { body, limit, origin, route } from "@/server/http";
import { buyPackage } from "@/server/pay";
export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireUser();
  await limit(`comprar:${u.id}`, 20, 3600);
  const { pacote } = await body(req, z.object({ pacote: z.enum(["logo", "identidade", "kit"]) }));
  return Response.json({ url: await buyPackage(u, (await params).id, pacote, origin(req)) });
});
