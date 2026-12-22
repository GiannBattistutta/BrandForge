import { requireUser } from "@/server/auth";
import { one, run } from "@/server/db";
import { Fail, origin, route } from "@/server/http";
import { simulated, stripe } from "@/server/pay";
export const POST = route(async (req) => {
  const u = await requireUser();
  if (simulated()) { await run(`UPDATE subs SET cancel_at_end = 1 WHERE user_id = ?`, u.id); return Response.json({ url: "/conta" }); }
  if (!stripe() || !u.stripe_customer || !(await one(`SELECT 1 FROM subs WHERE user_id = ?`, u.id))) throw new Fail(404, "Não há assinatura nesta conta.");
  const s = await stripe()!.billingPortal.sessions.create({ customer: u.stripe_customer, return_url: `${origin(req)}/conta`, locale: "pt-BR" });
  return Response.json({ url: s.url });
});
