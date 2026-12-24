import "server-only";
import type Stripe from "stripe";
import { PACKAGES, PRO, priceFor, type PackageId } from "@/lib/plans";
import { newId, type User } from "./auth";
import { one, run, track } from "./db";
import { Fail } from "./http";
import { getProject, proActive } from "./projects";
import { fecharAbertos, simulated, stripe } from "./stripe";
export { simulated, stripe };

const ready = () => { if (!stripe() && !simulated()) throw new Fail(503, "As compras ainda não estão abertas. Seu logo fica salvo na conta."); };

export async function buyPackage(u: User, projectId: string, pkg: PackageId, base: string): Promise<string> {
  ready();
  const p = await getProject(u, projectId, true);
  if (p.brand) throw new Fail(409, `Esta compra vale para "${p.brand}". Para outro nome, crie um logo novo.`);
  const cents = priceFor(pkg, p.tier);
  if (!cents || (await proActive(u.id))) throw new Fail(409, "Você já tem acesso a estes arquivos.");
  await fecharAbertos("project_id", projectId);
  const id = newId();
  await run(`INSERT INTO orders (id, user_id, project_id, package, brand, cents, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'aberto', ?)`, id, u.id, projectId, pkg, p.spec.name, cents, Date.now());
  void track("checkout");
  if (simulated()) return `/pagamento-teste?pedido=${id}`;
  const s = await stripe()!.checkout.sessions.create({
    mode: "payment", locale: "pt-BR", client_reference_id: id, metadata: { order: id },
    ...(u.stripe_customer ? { customer: u.stripe_customer } : { customer_email: u.email }),
    line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: cents, product_data: { name: `BrandForge ${PACKAGES[pkg].label}: ${p.spec.name}` } } }],
    success_url: `${base}/editor?p=${projectId}&compra=${id}`, cancel_url: `${base}/editor?p=${projectId}&baixar=1`,
  });
  if (!(await run(`UPDATE orders SET session = ? WHERE id = ?`, s.id, id))) {
    // Outra compra do mesmo logo começou no meio desta e tomou o lugar dela.
    await stripe()!.checkout.sessions.expire(s.id).catch(() => {});
    throw new Fail(409, "Outra compra deste logo acabou de ser aberta. Tente de novo.");
  }
  return s.url!;
}
/** Encerra a página de pagamento do Pro que ficou aberta. Se ela já foi paga e o aviso não chegou, ativa agora. */
export async function fecharPro(userId: string) {
  const a = await one<{ session: string }>(`SELECT session FROM pro_abertos WHERE user_id = ?`, userId);
  if (!a) return;
  if (stripe()) {
    const s = stripe()!.checkout.sessions;
    try { await s.expire(a.session); }
    catch (e) {
      const x = await s.retrieve(a.session).catch(() => { throw e; });
      if (x.status === "open") throw e;
      if (x.status === "complete") await applySession(x);
    }
  }
  await run(`DELETE FROM pro_abertos WHERE user_id = ? AND session = ?`, userId, a.session);
}
export async function buyPro(u: User, plan: keyof typeof PRO, base: string): Promise<string> {
  ready();
  if (!(await proActive(u.id))) await fecharPro(u.id);
  if (await proActive(u.id)) throw new Fail(409, "Seu Pro já está ativo.");
  if (simulated()) return `/pagamento-teste?plano=${plan}`;
  const p = PRO[plan];
  const s = await stripe()!.checkout.sessions.create({
    mode: "subscription", locale: "pt-BR", client_reference_id: u.id, metadata: { user: u.id, plan },
    subscription_data: { metadata: { user: u.id, plan } },
    ...(u.stripe_customer ? { customer: u.stripe_customer } : { customer_email: u.email }),
    line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: p.cents, recurring: { interval: p.interval }, product_data: { name: `BrandForge ${p.label}` } } }],
    success_url: `${base}/conta?pro=1`, cancel_url: `${base}/planos`,
  });
  await run(`INSERT INTO pro_abertos (user_id, session) VALUES (?, ?) ON CONFLICT (user_id) DO UPDATE SET session = excluded.session`, u.id, s.id);
  return s.url!;
}
export async function markPaid(orderId: string, payment: string | null) {
  // A condição no status deixa a operação segura contra avisos repetidos.
  if (await run(`UPDATE orders SET status = 'pago', payment = ?, paid_at = ? WHERE id = ? AND status = 'aberto'`, payment, Date.now(), orderId)) void track("pago");
}
export async function setPro(userId: string, plan: string, status: string, end: number, sub: string | null, cancel = false) {
  await run(`INSERT INTO subs (user_id, plan, status, stripe_sub, period_end, cancel_at_end) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET plan = excluded.plan, status = excluded.status, stripe_sub = excluded.stripe_sub, period_end = excluded.period_end, cancel_at_end = excluded.cancel_at_end`, userId, plan, status, sub, end, cancel ? 1 : 0);
}
async function syncSub(sub: Stripe.Subscription) {
  const user = sub.metadata.user;
  if (!user) return;
  const viva = !["canceled", "incomplete_expired"].includes(sub.status);
  if (!(await one(`SELECT 1 FROM users WHERE id = ?`, user))) { if (viva) console.error(`Assinatura sem conta, confira na Stripe: ${sub.id}`); return; }
  const atual = await one<{ stripe_sub: string | null }>(`SELECT stripe_sub FROM subs WHERE user_id = ?`, user);
  if (atual?.stripe_sub && atual.stripe_sub !== sub.id && (await proActive(user))) {
    // Já há uma assinatura valendo: a repetida para de cobrar, e o aviso de uma antiga não derruba a atual.
    if (viva) { await stripe()!.subscriptions.cancel(sub.id); console.error(`Assinatura repetida cancelada, veja se cabe devolver o valor: ${sub.id}`); }
    return;
  }
  const end = Math.max(...sub.items.data.map((i) => i.current_period_end)) * 1000;
  await setPro(user, sub.metadata.plan ?? "mensal", sub.status, end, sub.id, sub.cancel_at_period_end || sub.cancel_at != null);
}
export async function applySession(s: Stripe.Checkout.Session) {
  const customer = typeof s.customer === "string" ? s.customer : s.customer?.id;
  if (s.mode === "subscription") {
    if (customer && s.metadata?.user) await run(`UPDATE users SET stripe_customer = ? WHERE id = ?`, customer, s.metadata.user);
    if (s.subscription) await syncSub(await stripe()!.subscriptions.retrieve(typeof s.subscription === "string" ? s.subscription : s.subscription.id));
    await run(`DELETE FROM pro_abertos WHERE session = ?`, s.id);
    return;
  }
  const order = s.metadata?.order;
  if (!order || s.payment_status !== "paid") return; // Pix fica pendente até o banco confirmar.
  const o = await one<{ cents: number }>(`SELECT cents FROM orders WHERE id = ? AND session = ?`, order, s.id);
  if (!o || s.currency !== "brl" || s.amount_subtotal !== Number(o.cents)) throw new Error(`Pedido não confere: ${order}`);
  await markPaid(order, typeof s.payment_intent === "string" ? s.payment_intent : (s.payment_intent?.id ?? null));
}
export async function applyEvent(e: Stripe.Event) {
  switch (e.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": return applySession(e.data.object);
    // O banco recusou ou o prazo passou: o pedido some, e a pessoa pode comprar de novo.
    case "checkout.session.async_payment_failed": { const s = e.data.object; if (s.metadata?.order) await run(`DELETE FROM orders WHERE id = ? AND session = ? AND status = 'aberto'`, s.metadata.order, s.id); return; }
    // O estado é relido na Stripe porque os avisos podem chegar fora de ordem.
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": return syncSub(await stripe()!.subscriptions.retrieve(e.data.object.id));
    case "charge.refunded":
      if (e.data.object.refunded && e.data.object.payment_intent) await run(`UPDATE orders SET status = 'reembolsado' WHERE payment = ?`, String(e.data.object.payment_intent));
  }
}
/** Na volta do pagamento, consulta a Stripe na hora em vez de esperar o aviso dela. */
export async function refreshOrder(u: User, id: string): Promise<string> {
  const o = await one<{ status: string; session: string | null }>(`SELECT status, session FROM orders WHERE id = ? AND user_id = ?`, id, u.id);
  if (!o) throw new Fail(404, "Pedido não encontrado.");
  if (o.status === "aberto" && o.session && stripe()) await applySession(await stripe()!.checkout.sessions.retrieve(o.session));
  return (await one<{ status: string }>(`SELECT status FROM orders WHERE id = ?`, id))!.status;
}
