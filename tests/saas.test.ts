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
import { all, allow, faxina, one, run } from "@/server/db";
import { buildSample, buildZip, FILES, filesFor } from "@/server/files";
import { route } from "@/server/http";
import { applyEvent, applySession, buyPackage, buyPro, markPaid, setPro, simulated } from "@/server/pay";
import { abrirVotacao, apagarVotacao, verVotacao, votar } from "@/server/votos";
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
  it("a lista da tela é a mesma do servidor", () => expect(ARQUIVOS).toEqual(FILES.map(({ id, label, need, frase }) => ({ id, label, need, ...(frase ? { frase } : {}) }))));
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

describe("compras em aberto", () => {
  const pedido = (url: string) => url.split("=")[1];
  it("apagar o logo encerra a compra que ficou aberta", async () => { const u = await user(), id = await createProject(u, spec), o = pedido(await buyPackage(u, id, "kit", "http://x")); await deleteProject(u, id); await markPaid(o, "t"); expect(await one(`SELECT 1 FROM orders WHERE id = ?`, o)).toBeUndefined(); });
  it("abrir outra compra encerra a anterior", async () => {
    const u = await user(), id = await createProject(u, spec), a = pedido(await buyPackage(u, id, "logo", "http://x")), b = pedido(await buyPackage(u, id, "kit", "http://x"));
    await markPaid(a, "t"); await markPaid(b, "t"); expect(await all(`SELECT package, cents FROM orders WHERE project_id = ? AND status = 'pago'`, id)).toMatchObject([{ package: "kit", cents: 4990 }]);
  });
  it("ninguém encerra a compra de outra pessoa", async () => { const a = await user(), b = await user(), id = await createProject(a, spec), o = pedido(await buyPackage(a, id, "logo", "http://x")); await deleteProject(b, id); expect(await one(`SELECT status FROM orders WHERE id = ?`, o)).toMatchObject({ status: "aberto" }); });
});
describe("faxina", () => {
  it("apaga o que venceu e nunca guarda IP nem e-mail em claro", async () => {
    await allow("login:ana@teste.test", 5, 900); await allow("voto:x:203.0.113.1", 5, 900);
    expect(JSON.stringify(await all(`SELECT key FROM hits`))).not.toMatch(/ana@|203\.0/);
    const { id } = await abrirVotacao([spec, spec]); await votar(id, "aparelho-numero-um", 0);
    await run(`UPDATE polls SET expires_at = 1 WHERE id = ?`, id); await run(`UPDATE hits SET slot = 5`).catch(() => run(`DELETE FROM hits`)); await faxina();
    expect(await one(`SELECT COUNT(*) n FROM polls WHERE id = ?`, id)).toMatchObject({ n: 0 }); expect(await one(`SELECT COUNT(*) n FROM votes WHERE poll_id = ?`, id)).toMatchObject({ n: 0 }); expect(await one(`SELECT COUNT(*) n FROM hits`)).toMatchObject({ n: 0 });
  });
});
describe("votação", () => {
  it("conta um voto por aparelho e deixa trocar", async () => {
    const { id, chave } = await abrirVotacao([spec, { ...spec, layout: "badge" }]);
    expect(chave.length).toBeGreaterThan(20);
    await votar(id, "aparelho-numero-um", 0); await votar(id, "aparelho-numero-dois", 1); await votar(id, "aparelho-numero-um", 1);
    expect((await verVotacao(id)).votos).toEqual([0, 2]);
    await expect(votar(id, "aparelho-numero-um", 2)).rejects.toMatchObject({ status: 400 });
  });
  it("não publica telefone nem dados do cartão", async () => { const { id } = await abrirVotacao([{ ...spec, contact: { name: "Ana", phone: "11 90000-0000" } }, spec]); expect(JSON.stringify(await verVotacao(id))).not.toMatch(/Ana|90000/); });
  it("as rotas conferem origem, lista e chave, e a imagem do link sai pronta", async () => {
    const lista = await import("@/app/api/votos/route"), uma = await import("@/app/api/votos/[id]/route"), og = await import("@/app/v/[id]/opengraph-image");
    const req = (metodo: string, dado?: unknown, de = "http://localhost:3210") => new Request("http://localhost:3210/api/votos", { method: metodo, headers: { origin: de, host: "localhost:3210" }, body: dado && JSON.stringify(dado) } as RequestInit);
    expect((await lista.POST(req("POST", { opcoes: [spec, spec] }, "https://outro.example"), {})).status).toBe(403);
    expect(await (await lista.POST(req("POST", { opcoes: [spec] }), {})).json()).toMatchObject({ error: "Guarde pelo menos dois logos para comparar." });
    const feita = await lista.POST(req("POST", { opcoes: [spec, { ...spec, layout: "stacked" }, { ...spec, layout: "badge", shape: "circle" }] }), {}); expect(feita.status).toBe(201);
    const { id, chave } = await feita.json(), ctx = { params: Promise.resolve({ id }) };
    expect((await (await uma.POST(req("POST", { eleitor: "aparelho-numero-um", escolha: 2 }), ctx)).json()).votos).toEqual([0, 0, 1]);
    expect(await (await uma.GET(req("GET"), ctx)).text()).not.toContain(chave);
    const png = Buffer.from(await (await og.default(ctx)).arrayBuffer()); expect(png.subarray(1, 4).toString()).toBe("PNG"); expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    if (process.env.FOTO) fs.writeFileSync("qa/out/link.png", png);
    expect((await uma.DELETE(req("DELETE", { chave: "x".repeat(24) }), ctx)).status).toBe(404); expect((await uma.DELETE(req("DELETE", { chave }), ctx)).status).toBe(200); expect((await uma.GET(req("GET"), ctx)).status).toBe(404);
    expect((await og.default(ctx)).status).toBe(200);
  });
  it("só quem criou apaga, e os votos vão junto", async () => {
    const { id, chave } = await abrirVotacao([spec, spec]); await votar(id, "aparelho-numero-um", 0);
    await expect(apagarVotacao(id, "chave-errada-chave-errada")).rejects.toMatchObject({ status: 404 });
    await apagarVotacao(id, chave);
    await expect(verVotacao(id)).rejects.toMatchObject({ status: 404 });
    expect(await one(`SELECT COUNT(*) n FROM votes WHERE poll_id = ?`, id)).toMatchObject({ n: 0 });
  });
  it("vence em 30 dias", async () => { const { id } = await abrirVotacao([spec, spec]); await run(`UPDATE polls SET expires_at = ? WHERE id = ?`, Date.now() - 1, id); await expect(verVotacao(id)).rejects.toMatchObject({ status: 404 }); await expect(votar(id, "aparelho-numero-um", 0)).rejects.toMatchObject({ status: 404 }); });
});
