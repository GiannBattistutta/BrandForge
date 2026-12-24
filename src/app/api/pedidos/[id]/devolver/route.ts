import { requireUser } from "@/server/auth";
import { limit, route } from "@/server/http";
import { pedirDevolucao } from "@/server/pay";
export const POST = route(async (_r, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireUser();
  await limit(`devolver:${u.id}`, 10, 3600);
  return Response.json({ pedidoEm: await pedirDevolucao(u, (await params).id) });
});
