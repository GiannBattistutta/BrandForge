import { z } from "zod";
import { checkPassword, endSession, requireUser } from "@/server/auth";
import { all, one, run } from "@/server/db";
import { body, Fail, limit, route } from "@/server/http";
import { fecharPro } from "@/server/pay";
import { fecharAbertos, stripe } from "@/server/stripe";
/** LGPD: levar os dados e apagar a conta sem pedir para ninguém. */
export const GET = route(async (req) => {
  const u = await requireUser();
  const [projetos, pedidos, sub] = await Promise.all([
    all<{ spec: string }>(`SELECT id, spec, created_at, updated_at FROM projects WHERE user_id = ?`, u.id),
    all(`SELECT o.id, o.project_id, o.package, o.brand, o.cents, o.status, o.created_at, o.paid_at, d.created_at devolucao FROM orders o LEFT JOIN devolucoes d ON d.order_id = o.id WHERE o.user_id = ? ORDER BY o.created_at DESC`, u.id),
    one(`SELECT plan, status, period_end, cancel_at_end FROM subs WHERE user_id = ?`, u.id),
  ]);
  if (new URL(req.url).searchParams.has("levar")) return new Response(JSON.stringify({ conta: { email: u.email, nome: u.name }, projetos: projetos.map((p) => ({ ...p, spec: JSON.parse(p.spec) })), pedidos, assinatura: sub ?? null }, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="meus-dados-brandforge.json"' } });
  return Response.json({ email: u.email, nome: u.name, pedidos, assinatura: sub ?? null }, { headers: { "cache-control": "no-store" } });
});
export const DELETE = route(async (req) => {
  const u = await requireUser();
  await limit(`apagar:${u.id}`, 5, 900);
  const { senha } = await body(req, z.object({ senha: z.string().max(200) }));
  const r = await one<{ pass: string }>(`SELECT pass FROM users WHERE id = ?`, u.id);
  if (!(await checkPassword(senha, r!.pass))) throw new Fail(401, "A senha não confere.");
  await fecharAbertos("user_id", u.id);
  await fecharPro(u.id);
  const sub = await one<{ stripe_sub: string | null; status: string }>(`SELECT stripe_sub, status FROM subs WHERE user_id = ?`, u.id);
  // A cobrança para antes de a conta sumir; se isso falhar, nada é apagado.
  if (sub?.stripe_sub && stripe() && !["canceled", "incomplete_expired"].includes(sub.status)) await stripe()!.subscriptions.cancel(sub.stripe_sub);
  await endSession();
  if (sub?.stripe_sub) await run(`DELETE FROM avisos WHERE chave IN (?, ?)`, `pro:${sub.stripe_sub}`, `assinou:${sub.stripe_sub}`);
  // O pedido fica sem ligação com a pessoa, só para a contabilidade.
  await run(`UPDATE orders SET user_id = NULL, project_id = NULL, brand = '' WHERE user_id = ?`, u.id);
  for (const t of ["sessions", "resets", "subs", "pro_abertos", "projects"]) await run(`DELETE FROM ${t} WHERE user_id = ?`, u.id);
  await run(`DELETE FROM users WHERE id = ?`, u.id);
  return Response.json({ ok: true });
});
