import { z } from "zod";
import { requireUser } from "@/server/auth";
import { one } from "@/server/db";
import { body, Fail, route } from "@/server/http";
import { markPaid, setPro, simulated } from "@/server/pay";
export const POST = route(async (req) => {
  if (!simulated()) throw new Fail(404, "Não encontrado.");
  const u = await requireUser(), b = await body(req, z.object({ pedido: z.string().max(40).optional(), plano: z.enum(["mensal", "anual"]).optional() }));
  if (b.plano) { await setPro(u.id, b.plano, "active", Date.now() + (b.plano === "anual" ? 365 : 30) * 864e5, null); return Response.json({ url: "/conta?pro=1" }); }
  const o = await one<{ project_id: string }>(`SELECT project_id FROM orders WHERE id = ? AND user_id = ?`, b.pedido ?? "", u.id);
  if (!o) throw new Fail(404, "Pedido não encontrado.");
  await markPaid(b.pedido!, "simulado");
  return Response.json({ url: `/editor?p=${o.project_id}&compra=${b.pedido}` });
});
