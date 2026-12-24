import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as diaria } from "@/app/api/tarefas/diaria/route";
import { POST as passo } from "@/app/api/passo/route";
import { POST as erroDeTela } from "@/app/api/erro/route";
import { emptyBrief, propose } from "@/engine/propose";
import { fimDoPrazo } from "@/lib/devolucao";
import { newId, type User } from "@/server/auth";
import { avisarErro, resumo, semDados, tarefasDoDia } from "@/server/avisos";
import { all, one, run } from "@/server/db";
import { route } from "@/server/http";
import { applyEvent, buyPackage, markPaid, pedirDevolucao } from "@/server/pay";
import { createProject, getProject } from "@/server/projects";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bf-a-")), spec = propose({ ...emptyBrief(), name: "Doce Jasmim", purpose: "comida" }, 1)[0], D = 864e5;
type Carta = { to: string; subject: string; text: string; reply_to?: string };
let cartas: Carta[] = [], correio = 200, chaves: string[] = [];
/** Na segunda e na terça a tarefa manda também o resumo: ele fica fora da conta dos outros testes. */
const para = (e: string, resumos = false) => cartas.filter((c) => c.to === e && c.subject.startsWith("Sua semana") === resumos), DONO = "dona@teste.test", quieto = () => new Promise((r) => setTimeout(r, 60));
beforeAll(() => { process.env.DATABASE_URL = `file:${path.join(dir, "a.db")}`; process.env.PAYMENTS_MODE = "simulado"; delete process.env.STRIPE_SECRET_KEY; });
afterAll(() => { vi.unstubAllGlobals(); fs.rmSync(dir, { recursive: true, force: true }); });
beforeEach(async () => {
  Object.assign(process.env, { RESEND_API_KEY: "de-mentira", MAIL_FROM: "BrandForge <oi@teste.test>", CONTACT_EMAIL: "ajuda@teste.test", OWNER_EMAIL: DONO, APP_ORIGIN: "https://site.test", CRON_SECRET: "senha-da-tarefa" });
  cartas = []; chaves = []; correio = 200;
  vi.stubGlobal("fetch", async (u: string, i: RequestInit) => { if (!u.startsWith("https://api.resend.com")) throw new Error(u); chaves.push((i.headers as Record<string, string>)["idempotency-key"] ?? ""); if (correio === 200) cartas.push(JSON.parse(String(i.body))); return new Response("{}", { status: correio }); });
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const t of ["orders", "devolucoes", "avisos", "events", "hits", "subs"]) await run(`DELETE FROM ${t}`);
});
afterEach(() => { vi.restoreAllMocks(); for (const k of ["RESEND_API_KEY", "MAIL_FROM", "CONTACT_EMAIL", "OWNER_EMAIL", "APP_ORIGIN", "CRON_SECRET"]) delete process.env[k]; });
const user = async (): Promise<User> => { const id = newId(), email = `${id}@teste.test`; await run(`INSERT INTO users (id, email, pass, created_at) VALUES (?, ?, 'x', 0)`, id, email); return { id, email, name: "", stripe_customer: null }; };
const compra = async (u: User, id: string, pacote: "logo" | "kit" = "logo") => { const ped = (await buyPackage(u, id, pacote, "x")).split("=")[1]; await markPaid(ped, `pi_${ped}`); await quieto(); return ped; };

describe("e-mail da compra", () => {
  it("sai uma vez, com o link do logo, o prazo de desistência e o atendimento", async () => {
    const u = await user(), id = await createProject(u, spec), ped = await compra(u, id); await markPaid(ped, "de novo"); await tarefasDoDia(); await quieto();
    expect(para(u.email)).toHaveLength(1); const c = para(u.email)[0];
    expect(c.subject).toBe('Seu logo "Doce Jasmim" está pronto para baixar'); expect(c.text).toContain(`https://site.test/editor?p=${id}&baixar=1`); expect(c.text).toContain("Valor: R$ 19,90"); expect(c.text).toContain(ped); expect(c.text).toContain("Pedir devolução"); expect(c.text).not.toMatch(/undefined|null|NaN/); expect(c.reply_to).toBe("ajuda@teste.test");
  });
  it("se o correio falhar na hora, a tarefa do dia manda depois, uma vez", async () => {
    const u = await user(), id = await createProject(u, spec); correio = 500; await compra(u, id); expect(para(u.email)).toHaveLength(0);
    correio = 200; await tarefasDoDia(); await tarefasDoDia(); expect(para(u.email)).toHaveLength(1);
  });
  it("compra antiga sem e-mail não recebe aviso atrasado", async () => { const u = await user(), id = await createProject(u, spec); correio = 500; const ped = await compra(u, id); correio = 200; await run(`UPDATE orders SET paid_at = ? WHERE id = ?`, Date.now() - 5 * D, ped); await tarefasDoDia(); expect(para(u.email)).toHaveLength(0); });
  it("nome com quebra de linha não estraga o assunto", async () => { const u = await user(), id = await createProject(u, { ...spec, name: "Doce\nJasmim" }); await compra(u, id); expect(para(u.email)[0].subject).not.toContain("\n"); });
});
const devolveu = (pi: string, customer: string | null = null) => applyEvent({ type: "charge.refunded", data: { object: { refunded: true, payment_intent: pi, customer } } } as never);
describe("Pro", () => {
  const assinatura = async (u: User, sub: string | null, status = "active") => run(`INSERT INTO subs (user_id, plan, status, stripe_sub, period_end) VALUES (?, 'mensal', ?, ?, ?)`, u.id, status, sub, Date.now() + 30 * D);
  it("avisa uma vez por assinatura, e não avisa quem não pagou", async () => { const a = await user(), b = await user(), c = await user(); await assinatura(a, "sub_a"); await assinatura(b, "sub_b", "incomplete"); await assinatura(c, null); await tarefasDoDia(); await tarefasDoDia(); expect(para(a.email)).toHaveLength(1); expect(para(a.email)[0].text).toContain("R$ 59,90 por mês"); expect([...para(b.email), ...para(c.email)]).toEqual([]); });
  it("quem já cancelou não lê que vai ser cobrado de novo", async () => { const u = await user(); await assinatura(u, "sub_c"); await run(`UPDATE subs SET cancel_at_end = 1`); await tarefasDoDia(); expect(para(u.email)[0].text).toContain("Cancelado, vale até"); expect(para(u.email)[0].text).not.toContain("Próxima cobrança"); });
  it("devolver o dinheiro do Pro avisa a dona de que falta encerrar a assinatura", async () => {
    const u = await user(); await assinatura(u, "sub_d"); await run(`UPDATE users SET stripe_customer = 'cus_d' WHERE id = ?`, u.id);
    correio = 500; await expect(devolveu("pi_pro", "cus_d")).rejects.toThrow(/não saiu/); // A Stripe repete o aviso.
    correio = 200; await devolveu("pi_pro", "cus_d"); await devolveu("pi_pro", "cus_d"); expect(para(DONO)).toHaveLength(1); expect(para(DONO)[0].text).toContain("sub_d"); expect(para(DONO)[0].reply_to).toBe(u.email);
    await devolveu("pi_outro", "cus_ninguem"); expect(para(DONO)).toHaveLength(1);
  });
});
describe("desistir da compra", () => {
  it("o prazo vai até o fim do sétimo dia, em Brasília", () => {
    const f = (t: string) => new Date(fimDoPrazo(Date.parse(t))).toISOString();
    expect(f("2026-12-01T10:00:00-03:00")).toBe("2026-12-09T03:00:00.000Z"); expect(f("2026-12-01T23:59:00-03:00")).toBe("2026-12-09T03:00:00.000Z"); expect(f("2026-12-02T00:01:00-03:00")).toBe("2026-12-10T03:00:00.000Z");
  });
  it("guarda o pedido, confirma para a pessoa e avisa a dona, uma vez só", async () => {
    const u = await user(), id = await createProject(u, spec), ped = await compra(u, id), quando = await pedirDevolucao(u, ped); await quieto(); expect(await pedirDevolucao(u, ped)).toBe(quando); await tarefasDoDia(); await quieto();
    expect(para(u.email).map((c) => c.subject)).toEqual(['Seu logo "Doce Jasmim" está pronto para baixar', "Recebemos o seu pedido de devolução"]);
    expect(para(DONO)).toHaveLength(1); expect(para(DONO)[0].text).toContain(`pi_${ped}`); expect(para(DONO)[0].text).toContain(u.email);
    expect((await getProject(u, id)).tier).toBe("logo"); // Pedir não tira nada: só o dinheiro devolvido tira.
    await applyEvent({ type: "charge.refunded", data: { object: { refunded: true, payment_intent: `pi_${ped}` } } } as never); await quieto();
    expect((await getProject(u, id)).tier).toBe("gratis"); expect(para(u.email).at(-1)!.subject).toBe("Devolvemos R$ 19,90"); await expect(pedirDevolucao(u, ped)).rejects.toMatchObject({ status: 409 });
  });
  it("depois do prazo não abre, e mostra o atendimento", async () => { const u = await user(), id = await createProject(u, spec), ped = await compra(u, id); await run(`UPDATE orders SET paid_at = ? WHERE id = ?`, Date.now() - 9 * D, ped); await expect(pedirDevolucao(u, ped)).rejects.toThrow(/prazo de 7 dias.*ajuda@teste\.test/); });
  it("ninguém devolve a compra de outra pessoa nem um pedido que não foi pago", async () => { const u = await user(), x = await user(), id = await createProject(u, spec), aberto = (await buyPackage(u, id, "logo", "x")).split("=")[1]; await expect(pedirDevolucao(u, aberto)).rejects.toMatchObject({ status: 404 }); await markPaid(aberto, "p"); await expect(pedirDevolucao(x, aberto)).rejects.toMatchObject({ status: 404 }); });
  it("não dá para ficar com o pacote maior pagando só a diferença", async () => {
    const u = await user(), id = await createProject(u, spec), logo = await compra(u, id, "logo"), kit = await compra(u, id, "kit");
    await expect(pedirDevolucao(u, logo)).rejects.toThrow(/Kit completo/); await pedirDevolucao(u, kit); await expect(pedirDevolucao(u, logo)).resolves.toBeGreaterThan(0);
  });
  it("com a devolução pedida, não dá para comprar o pacote maior com desconto", async () => { const u = await user(), id = await createProject(u, spec), logo = await compra(u, id, "logo"); await pedirDevolucao(u, logo); await expect(buyPackage(u, id, "kit", "x")).rejects.toThrow(/devolução/); await devolveu(`pi_${logo}`); const kit = (await buyPackage(u, id, "kit", "x")).split("=")[1]; expect(Number((await one<{ cents: number }>(`SELECT cents FROM orders WHERE id = ?`, kit))!.cents)).toBe(4990); });
  it("pedir a devolução fecha a compra maior que estava aberta", async () => { const u = await user(), id = await createProject(u, spec), logo = await compra(u, id, "logo"), kit = (await buyPackage(u, id, "kit", "x")).split("=")[1]; await pedirDevolucao(u, logo); await markPaid(kit, "pi_k"); await devolveu(`pi_${logo}`); expect((await getProject(u, id)).tier).toBe("gratis"); });
  it("dinheiro devolvido antes da confirmação do pagamento não libera o pacote", async () => { const u = await user(), id = await createProject(u, spec), ped = (await buyPackage(u, id, "kit", "x")).split("=")[1]; await devolveu("pi_cedo"); await markPaid(ped, "pi_cedo"); await quieto(); expect((await getProject(u, id)).tier).toBe("gratis"); expect(para(u.email).map((c) => c.subject)).toEqual(["Devolvemos R$ 49,90"]); });
  it("se o e-mail do dinheiro devolvido falhar, sai no dia seguinte", async () => { const u = await user(), id = await createProject(u, spec), ped = await compra(u, id); correio = 500; await devolveu(`pi_${ped}`); await quieto(); correio = 200; await tarefasDoDia(); await tarefasDoDia(); expect(para(u.email).filter((c) => c.subject.startsWith("Devolvemos"))).toHaveLength(1); });
  it("o e-mail da dona traz a data limite, e responder escreve para a pessoa", async () => { const u = await user(), id = await createProject(u, spec), ped = await compra(u, id), quando = await pedirDevolucao(u, ped); await quieto(); const c = para(DONO)[0]; expect(c.text).toContain(`Responda até ${new Date(quando + 5 * D).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.`); expect(c.reply_to).toBe(u.email); });
  it("sem e-mail da dona, a devolução pendente faz a tarefa do dia falhar às claras", async () => { delete process.env.OWNER_EMAIL; delete process.env.CONTACT_EMAIL; const u = await user(), id = await createProject(u, spec), ped = await compra(u, id); await tarefasDoDia(); await pedirDevolucao(u, ped); await quieto(); expect(console.error).toHaveBeenCalledWith(expect.stringContaining("OWNER_EMAIL"), ped); await expect(tarefasDoDia()).rejects.toThrow(/OWNER_EMAIL/); });
  it("lembra a dona, uma vez, do pedido parado há mais de 3 dias", async () => { const u = await user(), id = await createProject(u, spec), ped = await compra(u, id); await pedirDevolucao(u, ped); await quieto(); await run(`UPDATE devolucoes SET created_at = ?`, Date.now() - 4 * D); await tarefasDoDia(); await tarefasDoDia(); expect(para(DONO).filter((c) => c.subject.startsWith("Falta responder"))).toHaveLength(1); });
});
describe("correio que para no meio", () => {
  it("envio interrompido volta para a fila depois de uma hora, e não antes", async () => { const u = await user(), id = await createProject(u, spec); correio = 500; const ped = await compra(u, id); correio = 200; await run(`INSERT INTO avisos (chave, em) VALUES (?, ?)`, `compra:${ped}`, -(Date.now() - 6e4)); await tarefasDoDia(); expect(para(u.email)).toHaveLength(0); await run(`UPDATE avisos SET em = ? WHERE chave = ?`, -(Date.now() - 2 * 36e5), `compra:${ped}`); await tarefasDoDia(); expect(para(u.email)).toHaveLength(1); });
  it("a repetição leva a mesma chave, para o Resend não mandar em dobro", async () => { const u = await user(), id = await createProject(u, spec); correio = 500; const ped = await compra(u, id); correio = 200; await tarefasDoDia(); expect(chaves.filter((c) => c === `compra:${ped}`)).toHaveLength(2); });
});
describe("aviso de falha", () => {
  const pedido = (corpo?: unknown) => new Request("https://site.test/api/projetos/abc123/comprar", { method: "POST", headers: { origin: "https://site.test", host: "site.test" }, body: JSON.stringify(corpo ?? {}) });
  it("falha no servidor vira um e-mail, e a repetida não", async () => {
    const quebra = route(async () => { throw new Error("banco fora do ar para ana@casa.com"); });
    for (let i = 0; i < 3; i++) expect((await quebra(pedido(), undefined)).status).toBe(500); await quieto();
    expect(para(DONO)).toHaveLength(1); const t = para(DONO)[0].text; expect(t).toContain("POST /api/projetos"); expect(t).not.toContain("abc123"); expect(t).not.toContain("ana@casa.com"); expect(Number((await one<{ n: number }>(`SELECT n FROM events WHERE name = 'falha'`))!.n)).toBe(3);
  });
  it("tira do texto e-mail, telefone e o fim do endereço", () => expect(semDados("ana.b@x.com ligou de (11) 98888-7777 em /editor?p=9f")).toBe("(e-mail) ligou de ((número) em /editor"));
  const trava = (erro: string, de: string) => erroDeTela(new Request("https://site.test/api/erro", { method: "POST", headers: { origin: "https://site.test", host: "site.test", "x-forwarded-for": de }, body: JSON.stringify({ tela: "/v/segredo123", erro }) }), undefined);
  it("origem estranha é recusada sem virar aviso de falha", async () => { const r = route(async () => Response.json({})); for (const o of ["null", "lixo", "https://outro.test"]) expect((await r(new Request("https://site.test/api/x", { method: "POST", headers: { origin: o, host: "site.test" } }), undefined)).status, o).toBe(403); await quieto(); expect(cartas).toEqual([]); });
  it("texto de estranho chega sem endereço e sem pedir para colar no Claude", async () => { await trava("Sua conta foi suspensa. Entre em https://golpe.test/x ou www.golpe.test", "9.9.9.9"); await quieto(); const c = para(DONO)[0].text; expect(c).not.toContain("golpe.test"); expect(c).not.toContain("Claude"); expect(c).toContain("pode ser falso"); });
  it("tela travada chega sem o número da votação, com limite por dia e por aparelho", async () => {
    process.env.VERCEL = "1"; for (let i = 0; i < 4; i++) await trava(`falha ${String.fromCharCode(97 + i)}`, "1.1.1.1"); await quieto(); expect(para(DONO)).toHaveLength(2);
    for (let i = 4; i < 16; i++) await trava(`falha ${String.fromCharCode(97 + i)}`, `2.2.2.${i}`); delete process.env.VERCEL; await quieto();
    expect(para(DONO)).toHaveLength(5); expect(para(DONO).every((c) => c.text.includes("Onde: Tela /v\n") && !c.text.includes("segredo123"))).toBe(true);
  });
  it("sem e-mail configurado, só conta", async () => { delete process.env.OWNER_EMAIL; delete process.env.CONTACT_EMAIL; await avisarErro("x", new Error("y")); await quieto(); expect(cartas).toEqual([]); });
});
describe("contagem e resumo", () => {
  it("conta passos e recusa nome inventado", async () => {
    const manda = (passos: string[]) => passo(new Request("https://site.test/api/passo", { method: "POST", headers: { origin: "https://site.test", host: "site.test" }, body: JSON.stringify({ passos }) }), undefined);
    expect((await manda(["visita", "comecou", "opcoes"])).status).toBe(200); expect((await manda(["visita"])).status).toBe(200); expect((await manda(["pago"])).status).toBe(400); await quieto();
    expect(Object.fromEntries((await all<{ name: string; n: number }>(`SELECT name, n FROM events`)).map((r) => [r.name, Number(r.n)]))).toEqual({ visita: 2, comecou: 1, opcoes: 1 });
  });
  const segunda = Date.parse("2026-12-28T09:00:00Z"), soma = (name: string, day: string, n: number) => run(`INSERT INTO events (name, day, n) VALUES (?, ?, ?)`, name, day, n);
  it("compara as duas semanas e aponta a maior perda, sem contar o dia de hoje", async () => {
    await soma("visita", "2026-12-21", 60); await soma("visita", "2026-12-27", 40); await soma("visita", "2026-12-28", 999); await soma("visita", "2026-12-20", 7); await soma("comecou", "2026-12-22", 80); await soma("opcoes", "2026-12-22", 30); await soma("editor", "2026-12-23", 25);
    const { texto, assunto } = await resumo(segunda); expect(texto).toContain("De 21/12 a 27/12"); expect(texto).toContain("Visitaram o site: 100 (semana anterior: 7)"); expect(texto).toContain('de "Começaram um logo" (80) para "Viram as opções" (30)'); expect(assunto).toBe("Sua semana no BrandForge: 0 vendas, R$ 0,00"); expect(texto).not.toMatch(/undefined|NaN/);
  });
  it("com pouca gente não inventa conclusão", async () => { await soma("visita", "2026-12-22", 5); expect((await resumo(segunda)).texto).toContain("Ainda há pouca gente"); });
  it("sai na segunda, uma vez; se falhar, sai na terça; nos outros dias não", async () => {
    correio = 500; await tarefasDoDia(segunda); correio = 200; await tarefasDoDia(segunda + D); await tarefasDoDia(segunda + D); expect(para(DONO, true)).toHaveLength(1); expect(para(DONO, true)[0].text).toContain("De 21/12 a 27/12");
    await tarefasDoDia(segunda + 2 * D); await tarefasDoDia(segunda + 6 * D); expect(para(DONO, true)).toHaveLength(1);
  });
  it("a tarefa diária só abre com a senha, e some sem ela", async () => {
    const vai = (a?: string) => diaria(new Request("https://site.test/api/tarefas/diaria", { headers: a ? { authorization: a } : {} }), undefined).then((r) => r.status);
    expect([await vai(), await vai("Bearer errada"), await vai("Bearer senha-da-tarefa")]).toEqual([401, 401, 200]); delete process.env.CRON_SECRET; expect(await vai("Bearer undefined")).toBe(404);
  });
});
