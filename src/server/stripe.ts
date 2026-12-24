import "server-only";
import Stripe from "stripe";
import { all, run } from "./db";
import { Fail } from "./http";

let client: Stripe | null = null;
export const stripe = () => (process.env.STRIPE_SECRET_KEY ? (client ??= new Stripe(process.env.STRIPE_SECRET_KEY)) : null);
/** Pagamento de mentira só existe quando pedido por escrito e sem chave da Stripe. */
export const simulated = () => !process.env.STRIPE_SECRET_KEY && process.env.PAYMENTS_MODE === "simulado" && process.env.VERCEL_ENV !== "production";

/** Encerra as compras que ninguém terminou. Sem isso, dá para pagar duas vezes pelo mesmo logo, ou pagar
 *  por um logo já apagado. Se o dinheiro está a caminho (Pix esperando o banco), para tudo e avisa. */
export async function fecharAbertos(por: "project_id" | "user_id", id: string) {
  for (const o of await all<{ id: string; session: string | null }>(`SELECT id, session FROM orders WHERE ${por} = ? AND status = 'aberto'`, id)) {
    if (o.session && stripe()) {
      const s = stripe()!.checkout.sessions;
      try { await s.expire(o.session); }
      catch (e) {
        const x = await s.retrieve(o.session, { expand: ["payment_intent"] }).catch(() => { throw e; }), pi = x.payment_intent;
        // Terminada sem dinheiro e sem chance de receber (boleto vencido, Pix recusado): não prende mais nada.
        const morta = x.status === "expired" || (x.status === "complete" && x.payment_status === "unpaid" && !!pi && typeof pi === "object" && ["canceled", "requires_payment_method"].includes(pi.status));
        if (!morta) throw new Fail(409, "Há um pagamento em andamento para este logo. Espere a confirmação e tente de novo.");
      }
    }
    await run(`DELETE FROM orders WHERE id = ? AND status = 'aberto'`, o.id);
  }
}
