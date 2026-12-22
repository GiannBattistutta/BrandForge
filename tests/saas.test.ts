import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { emptyBrief, propose } from "@/engine/propose";
import { ARQUIVOS } from "@/lib/files-list";
import { covers, FREE_PROJECTS, priceFor, sameBrand } from "@/lib/plans";
import { checkPassword, hashPassword, makeReset, newId, useReset, type User } from "@/server/auth";
import { allow, one, run } from "@/server/db";
import { buildSample, buildZip, FILES, filesFor } from "@/server/files";
import { route } from "@/server/http";
import { applyEvent, applySession, buyPackage, buyPro, markPaid, setPro, simulated } from "@/server/pay";
import { createProject, deleteProject, getProject, listProjects, saveProject } from "@/server/projects";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bf-")), spec = propose({ ...emptyBrief(), name: "Doce Jasmim", tagline: "Bolos de festa", purpose: "comida" }, 1)[0];
const user = async (): Promise<User> => { const id = newId(), email = `${id}@teste.test`; await run(`INSERT INTO users (id, email, pass, created_at) VALUES (?, ?, ?, 0)`, id, email, await hashPassword("senha-de-teste")); return { id, email, name: "", stripe_customer: null }; };
beforeAll(() => { process.env.DATABASE_URL = `file:${path.join(dir, "t.db")}`; process.env.PAYMENTS_MODE = "simulado"; delete process.env.STRIPE_SECRET_KEY; });
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("preços", () => {
  it("upgrade paga só a diferença", () => { expect(priceFor("kit", "gratis")).toBe(4990); expect(priceFor("kit", "logo")).toBe(3000); expect(priceFor("logo", "kit")).toBe(0); expect(priceFor("kit", "pro")).toBe(0); });
  it("deixa corrigir a grafia, não trocar de marca", () => { expect(sameBrand("Doce Jasmim", "Doce Jásmin")).toBe(true); expect(sameBrand("Doce Jasmim", "Doce Jasmine")).toBe(true); expect(sameBrand("Doce Jasmim", "Padaria Real")).toBe(false); expect(sameBrand("Lua", "Rua")).toBe(true); expect(sameBrand("Lua", "Sol")).toBe(false); });
});
describe("arquivos", () => {
  it("a lista da tela é a mesma do servidor", () => expect(ARQUIVOS).toEqual(FILES.map(({ id, label, need }) => ({ id, label, need }))));
  it("cada pacote entrega o que promete e nada além", async () => {
    for (const t of ["logo", "identidade", "kit"] as const) {
      const z = unzipSync(await buildZip(spec, t)), names = Object.keys(z);
      expect(names).toHaveLength(filesFor(t).length + 1);
      expect(FILES.filter((f) => names.includes(`doce-jasmim/${f.path}`)).every((f) => covers(t, f.need))).toBe(true);
      for (const [n, b] of Object.entries(z)) {
        expect(b.length, n).toBeGreaterThan(200);
        if (n.endsWith(".png")) expect((await sharp(b).metadata()).format).toBe("png");
        if (n.endsWith(".pdf")) expect((await PDFDocument.load(b)).getPageCount()).toBeGreaterThan(0);
        if (n.endsWith(".svg")) expect(new TextDecoder().decode(b)).not.toMatch(/<text|<script|href|NaN/);
      }
    }
  }, 60_000);
  it("o PNG do logo tem 3000 px e fundo transparente", async () => { const b = await FILES.find((f) => f.id === "logo-png")!.make(spec), m = await sharp(b).metadata(); expect(m.width).toBe(3000); expect((await sharp(b).ensureAlpha().raw().toBuffer())[3]).toBe(0); });
  it("o cartão sai com 90 × 50 mm mais 3 mm de sangria", async () => { const p = (await PDFDocument.load(await FILES.find((f) => f.id === "cartao-pdf")!.make(spec))).getPage(0).getSize(); expect(p.width * 25.4 / 72).toBeCloseTo(96, 0); expect(p.height * 25.4 / 72).toBeCloseTo(56, 0); });
  it("a amostra é menor que o arquivo pago", async () => { const m = await sharp(await buildSample(spec)).metadata(); expect(m.width).toBeGreaterThanOrEqual(200); expect(m.width).toBeLessThan(3000); });
});
describe("contas e marcas", () => {
  it("senha: aceita a certa, recusa a errada", async () => { const h = await hashPassword("abc12345"); expect(h).not.toContain("abc12345"); expect(await checkPassword("abc12345", h)).toBe(true); expect(await checkPassword("abc12346", h)).toBe(false); });
  it("link de nova senha vale uma vez", async () => { const u = await user(), t = await makeReset(u.id); await useReset(t, "outra-senha"); await expect(useReset(t, "mais-uma-1")).rejects.toThrow(); });
  it("uma pessoa não vê, muda nem apaga a marca de outra", async () => { const a = await user(), b = await user(), id = await createProject(a, spec); await expect(getProject(b, id)).rejects.toThrow(); await expect(saveProject(b, id, spec)).rejects.toThrow(); await deleteProject(b, id); expect((await getProject(a, id)).spec).toEqual(spec); expect(await listProjects(b)).toEqual([]); });
  it("limita rascunhos grátis; marca paga não ocupa vaga", async () => {
    const u = await user(); let id = "";
    for (let i = 0; i < FREE_PROJECTS; i++) id = await createProject(u, spec);
    await expect(createProject(u, spec)).rejects.toMatchObject({ status: 402 });
    await markPaid((await buyPackage(u, id, "logo", "http://x")).split("=")[1], "t");
    await expect(createProject(u, spec)).resolves.toBeTruthy();
    await expect(deleteProject(u, id)).rejects.toMatchObject({ status: 409 });
  });
  it("limite de tentativas", async () => { const r = []; for (let i = 0; i < 4; i++) r.push(await allow("k", 3, 3600)); expect(r).toEqual([true, true, true, false]); });
});
describe("compra", () => {
  it("libera só depois de paga, soma upgrade e acompanha a grafia", async () => {
    const u = await user(), id = await createProject(u, spec), pay = async (p: "logo" | "kit") => markPaid((await buyPackage(u, id, p, "http://x")).split("=")[1], "t");
    await buyPackage(u, id, "logo", "http://x"); expect((await getProject(u, id)).tier).toBe("gratis");
    await pay("logo"); expect((await getProject(u, id)).tier).toBe("logo");
    await expect(buyPackage(u, id, "logo", "http://x")).rejects.toMatchObject({ status: 409 });
    await pay("kit"); expect((await getProject(u, id)).tier).toBe("kit");
    expect(Number((await one<{ cents: number }>(`SELECT cents FROM orders WHERE user_id = ? AND package = 'kit'`, u.id))!.cents)).toBe(3000);
    await saveProject(u, id, { ...spec, name: "Outra Marca" });
    expect(await getProject(u, id)).toMatchObject({ tier: "gratis", brand: "Doce Jasmim" });
    await expect(buyPackage(u, id, "kit", "http://x")).rejects.toMatchObject({ status: 409 });
  });
  it("Pro libera tudo e vence", async () => { const u = await user(), id = await createProject(u, spec); await setPro(u.id, "mensal", "active", Date.now() + 864e5, null); expect((await getProject(u, id)).tier).toBe("pro"); await expect(buyPro(u, "anual", "http://x")).rejects.toMatchObject({ status: 409 }); await setPro(u.id, "mensal", "active", Date.now() - 5 * 864e5, null); expect((await getProject(u, id)).tier).toBe("gratis"); });
  it("aviso da Stripe: exige valor e sessão certos, ignora Pix pendente, aceita repetição, devolve acesso no reembolso", async () => {
    const u = await user(), id = await createProject(u, spec), order = (await buyPackage(u, id, "logo", "http://x")).split("=")[1];
    await run(`UPDATE orders SET session = 'cs_1' WHERE id = ?`, order);
    const s = (o: object) => ({ id: "cs_1", mode: "payment", currency: "brl", amount_subtotal: 1990, payment_status: "paid", payment_intent: `pi_${order}`, metadata: { order }, customer: null, ...o }) as never;
    await applySession(s({ payment_status: "unpaid" })); expect((await getProject(u, id)).tier).toBe("gratis");
    await expect(applySession(s({ amount_subtotal: 1 }))).rejects.toThrow(); await expect(applySession(s({ id: "cs_2" }))).rejects.toThrow();
    await applySession(s({})); await applySession(s({})); expect((await getProject(u, id)).tier).toBe("logo");
    await applyEvent({ type: "charge.refunded", data: { object: { refunded: true, payment_intent: `pi_${order}` } } } as never); expect((await getProject(u, id)).tier).toBe("gratis");
  });
  it("pagamento de mentira some com chave da Stripe ou em produção", () => { expect(simulated()).toBe(true); process.env.STRIPE_SECRET_KEY = "x"; expect(simulated()).toBe(false); delete process.env.STRIPE_SECRET_KEY; process.env.VERCEL_ENV = "production"; expect(simulated()).toBe(false); delete process.env.VERCEL_ENV; });
});
it("rotas recusam pedido vindo de outro site", async () => { const h = route(async () => Response.json({ ok: 1 })), r = (o?: string) => h(new Request("http://localhost:3210/api/x", { method: "POST", headers: { host: "localhost:3210", ...(o ? { origin: o } : {}) } }), {}); expect((await r("http://localhost:3210")).status).toBe(200); expect((await r("https://mal.example")).status).toBe(403); expect((await r()).status).toBe(403); });
