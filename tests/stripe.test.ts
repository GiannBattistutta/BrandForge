import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/** Uma Stripe de mentira, só com o que o app usa: páginas de pagamento e assinaturas na memória. */
type Sessao = { id: string; url: string; status: string; payment_status: string; mode: string; metadata: Record<string, string>; customer: null; subscription?: string; payment_intent?: { id: string; status: string } | null; currency: string; amount_subtotal: number };
type Assinatura = { id: string; status: string; metadata: Record<string, string>; items: { data: { current_period_end: number }[] }; cancel_at_period_end: boolean; cancel_at: null };
const S = vi.hoisted(() => ({ n: 0, sessoes: new Map<string, Record<string, unknown>>(), subs: new Map<string, Record<string, unknown>>() }));
vi.mock("stripe", () => ({ default: class {
  checkout = { sessions: {
    create: async (o: { mode: string; metadata: object; line_items: { price_data: { unit_amount: number } }[] }) => { const id = `cs_${++S.n}`, s = { id, url: `https://pagar.test/${id}`, status: "open", payment_status: "unpaid", mode: o.mode, metadata: o.metadata, customer: null, payment_intent: null, currency: "brl", amount_subtotal: o.line_items[0].price_data.unit_amount }; S.sessoes.set(id, s); return s; },
    expire: async (id: string) => { const s = S.sessoes.get(id)!; if (s.status !== "open") throw new Error("a sessão não está aberta"); s.status = "expired"; return s; },
    retrieve: async (id: string) => S.sessoes.get(id)!,
  } };
  subscriptions = { retrieve: async (id: string) => S.subs.get(id)!, cancel: async (id: string) => { const s = S.subs.get(id)!; s.status = "canceled"; return s; } };
} }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));

import { emptyBrief, propose } from "@/engine/propose";
import { newId, type User } from "@/server/auth";
import { all, one, run } from "@/server/db";
import { applyEvent, applySession, buyPackage, buyPro, fecharPro } from "@/server/pay";
import { createProject, deleteProject, getProject, saveProject } from "@/server/projects";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bf-s-")), spec = propose({ ...emptyBrief(), name: "Doce Jasmim", purpose: "comida" }, 1)[0];
beforeAll(() => { process.env.DATABASE_URL = `file:${path.join(dir, "s.db")}`; process.env.STRIPE_SECRET_KEY = "de-mentira"; });
afterAll(() => { delete process.env.STRIPE_SECRET_KEY; fs.rmSync(dir, { recursive: true, force: true }); });
const user = async (): Promise<User> => { const id = newId(), email = `${id}@teste.test`; await run(`INSERT INTO users (id, email, pass, created_at) VALUES (?, ?, 'x', 0)`, id, email); return { id, email, name: "", stripe_customer: null }; };
const sessao = (url: string) => S.sessoes.get(url.split("/").at(-1)!) as unknown as Sessao;
const paga = (s: Sessao) => { Object.assign(s, { status: "complete", payment_status: "paid", payment_intent: { id: `pi_${s.id}`, status: "succeeded" } }); return s; };
const assina = (s: Sessao, id: string) => { S.subs.set(id, { id, status: "active", metadata: s.metadata, items: { data: [{ current_period_end: Date.now() / 1000 + 864e3 }] }, cancel_at_period_end: false, cancel_at: null } satisfies Assinatura); return Object.assign(paga(s), { subscription: id }); };
const aviso = (type: string, object: unknown) => applyEvent({ type, data: { object } } as never);

describe("pagamento em aberto", () => {
  it("outra compra ou apagar o logo encerra a página antiga na Stripe", async () => {
    const u = await user(), id = await createProject(u, spec), a = sessao(await buyPackage(u, id, "logo", "x")), b = sessao(await buyPackage(u, id, "kit", "x"));
    expect([a.status, b.status]).toEqual(["expired", "open"]); await deleteProject(u, id); expect(b.status).toBe("expired"); expect(await all(`SELECT 1 FROM orders WHERE project_id = ?`, id)).toEqual([]);
  });
  it("com dinheiro a caminho, para e avisa, e nada é apagado", async () => {
    const u = await user(), id = await createProject(u, spec), s = sessao(await buyPackage(u, id, "logo", "x")); Object.assign(s, { status: "complete", payment_intent: { id: "pi", status: "requires_action" } });
    await expect(buyPackage(u, id, "kit", "x")).rejects.toMatchObject({ status: 409 }); await expect(deleteProject(u, id)).rejects.toMatchObject({ status: 409 });
    await applySession(paga(s) as never); expect((await getProject(u, id)).tier).toBe("logo");
  });
  it("pagamento que não caiu não prende o logo, com o aviso da Stripe ou sem ele", async () => {
    const u = await user(), id = await createProject(u, spec), a = sessao(await buyPackage(u, id, "logo", "x")); Object.assign(a, { status: "complete", payment_intent: { id: "pi", status: "requires_action" } });
    await aviso("checkout.session.async_payment_failed", a); const b = sessao(await buyPackage(u, id, "logo", "x")); expect(b.status).toBe("open");
    Object.assign(b, { status: "complete", payment_intent: { id: "pi", status: "requires_payment_method" } }); await deleteProject(u, id); expect(await one(`SELECT 1 FROM projects WHERE id = ?`, id)).toBeUndefined();
  });
});
describe("Pro", () => {
  it("vale para logo comprado que mudou de nome; sem ele, a regra do nome volta", async () => {
    const u = await user(), id = await createProject(u, spec); await applySession(paga(sessao(await buyPackage(u, id, "logo", "x"))) as never); await saveProject(u, id, { ...spec, name: "Padaria Real" });
    await applySession(assina(sessao(await buyPro(u, "mensal", "x")), "sub_nome") as never); expect(await getProject(u, id)).toMatchObject({ tier: "pro", brand: null });
    S.subs.get("sub_nome")!.status = "canceled"; await aviso("customer.subscription.deleted", { id: "sub_nome" }); expect(await getProject(u, id)).toMatchObject({ tier: "gratis", brand: "Doce Jasmim" });
  });
  it("trocar de plano antes de pagar encerra a página anterior", async () => { const u = await user(), a = sessao(await buyPro(u, "mensal", "x")), b = sessao(await buyPro(u, "anual", "x")); expect([a.status, b.status]).toEqual(["expired", "open"]); await fecharPro(u.id); expect(b.status).toBe("expired"); });
  it("paga e com o aviso perdido: ativa na hora em vez de cobrar de novo", async () => { const u = await user(); assina(sessao(await buyPro(u, "mensal", "x")), "sub_perdida"); await expect(buyPro(u, "anual", "x")).rejects.toMatchObject({ status: 409 }); expect(await one(`SELECT stripe_sub FROM subs WHERE user_id = ?`, u.id)).toMatchObject({ stripe_sub: "sub_perdida" }); });
  it("assinatura repetida para de cobrar, e aviso antigo não derruba a que vale", async () => {
    const calado = vi.spyOn(console, "error").mockImplementation(() => {}), u = await user(), s = sessao(await buyPro(u, "mensal", "x")); await applySession(assina(s, "sub_boa") as never);
    assina({ ...s }, "sub_2"); await aviso("customer.subscription.created", { id: "sub_2" }); expect(S.subs.get("sub_2")!.status).toBe("canceled"); await aviso("customer.subscription.deleted", { id: "sub_2" });
    expect(await one(`SELECT status, stripe_sub FROM subs WHERE user_id = ?`, u.id)).toMatchObject({ status: "active", stripe_sub: "sub_boa" }); calado.mockRestore();
  });
  it("aviso de conta que não existe aqui não cancela nada: a Stripe pode atender outro ambiente", async () => { const calado = vi.spyOn(console, "error").mockImplementation(() => {}); S.subs.set("sub_fora", { id: "sub_fora", status: "active", metadata: { user: "ninguem" }, items: { data: [{ current_period_end: 1 }] } }); await aviso("customer.subscription.updated", { id: "sub_fora" }); expect(S.subs.get("sub_fora")!.status).toBe("active"); calado.mockRestore(); });
});
