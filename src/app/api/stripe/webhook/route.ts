import { avisarErro } from "@/server/avisos";
import { depois } from "@/server/db";
import { applyEvent, stripe } from "@/server/pay";
export async function POST(req: Request) {
  const s = stripe(), secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return new Response("não configurado", { status: 503 });
  let event;
  try { event = await s.webhooks.constructEventAsync(await req.text(), req.headers.get("stripe-signature") ?? "", secret); }
  catch { return new Response("assinatura inválida", { status: 400 }); }
  try { await applyEvent(event); return new Response("ok"); }
  catch (e) { console.error("Aviso da Stripe falhou", event.id, e); const { type } = event; depois(() => avisarErro(`Aviso da Stripe (${type})`, e)); return new Response("tentar de novo", { status: 500 }); }
}
