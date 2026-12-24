import "server-only";
import { createHash } from "node:crypto";
import { DIAS_PARA_RESPONDER, fimDoPrazo } from "@/lib/devolucao";
import { brl as reais, PACKAGES, PRO, type PackageId } from "@/lib/plans";
import { all, allow, faxina, one, run, track } from "./db";
import { sendMail } from "./mail";

/** Endereço do site nos e-mails. Aqui não há pedido do navegador para dizer qual é. */
export const site = () => (process.env.APP_ORIGIN || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3210")).replace(/\/$/, "");
/** E-mail de atendimento, o que aparece no site. */
export const contato = () => process.env.CONTACT_EMAIL?.trim() || null;
/** Quem recebe falhas, devoluções e o resumo da semana. */
const dono = () => process.env.OWNER_EMAIL?.trim() || contato();
const brl = (c: number) => reais(Number(c)).replace(/\s/g, " ");
const dia = (t: number) => new Date(Number(t)).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
/** O nome do logo é escrito pela pessoa: no assunto cabe em uma linha só. */
const curto = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 60);
const duvida = () => (contato() ? `Dúvidas? Responda este e-mail ou veja ${site()}/ajuda` : `Dúvidas? Veja ${site()}/ajuda`);

type Carta = { para: string; assunto: string; texto: string; responder?: string };
/** Envia uma vez só, mesmo com avisos repetidos. Enquanto tenta, a hora fica negativa; se o envio falhar, a marca sai.
 *  Nos dois casos a tarefa diária tenta de novo, também quando o servidor parou no meio. */
export async function umaVez(chave: string, carta: () => Carta | Promise<Carta>): Promise<boolean> {
  if (!(await run(`INSERT INTO avisos (chave, em) VALUES (?, ?) ON CONFLICT (chave) DO NOTHING`, chave, -Date.now()))) return false;
  let foi = false;
  try { const c = await carta(); foi = await sendMail(c.para, c.assunto, c.texto, { chave, responder: c.responder }); }
  catch (e) { console.error("E-mail não saiu", chave, e); }
  if (foi) await run(`UPDATE avisos SET em = ? WHERE chave = ?`, Date.now(), chave); else await run(`DELETE FROM avisos WHERE chave = ?`, chave);
  return foi;
}
const nunca = (prefixo: string, coluna: string) => `NOT EXISTS (SELECT 1 FROM avisos a WHERE a.chave = '${prefixo}:' || ${coluna})`;

type Pedido = { id: string; project_id: string | null; package: PackageId; brand: string; cents: number; status: string; payment: string | null; paid_at: number; email: string | null; pedida: number | null };
const pedido = (id: string) => one<Pedido>(`SELECT o.id, o.project_id, o.package, o.brand, o.cents, o.status, o.payment, o.paid_at, u.email, d.created_at pedida FROM orders o LEFT JOIN users u ON u.id = o.user_id LEFT JOIN devolucoes d ON d.order_id = o.id WHERE o.id = ?`, id);

export async function avisarCompra(id: string) {
  const o = await pedido(id);
  if (!o?.email || o.status !== "pago") return;
  await umaVez(`compra:${id}`, () => ({ para: o.email!, assunto: `Seu logo "${curto(o.brand)}" está pronto para baixar`, texto: `Seu pagamento foi confirmado.

Logo: ${o.brand}
Pacote: ${PACKAGES[o.package].label}
Valor: ${brl(o.cents)}
Número do pedido: ${o.id}

Para baixar os arquivos, agora ou quando precisar de novo:
${site()}/editor?p=${o.project_id}&baixar=1

Se o site pedir para entrar, use este e-mail.

Mudou de ideia? Você pode desistir da compra até ${dia(fimDoPrazo(Number(o.paid_at)) - 1)}. Em Conta, toque em "Pedir devolução":
${site()}/conta

${duvida()}` }));
}
export async function avisarPro(userId: string) {
  const s = await one<{ plan: keyof typeof PRO; status: string; stripe_sub: string | null; period_end: number; cancel_at_end: number; email: string }>(`SELECT s.plan, s.status, s.stripe_sub, s.period_end, s.cancel_at_end, u.email FROM subs s JOIN users u ON u.id = s.user_id WHERE s.user_id = ?`, userId);
  if (!s?.stripe_sub || !["active", "trialing"].includes(s.status)) return;
  const p = PRO[s.plan] ?? PRO.mensal;
  await umaVez(`pro:${s.stripe_sub}`, () => ({ para: s.email, assunto: "Seu Pro está ativo", texto: `Sua assinatura está valendo. O Kit completo está liberado em todos os seus logos.

Plano: ${p.label}
Valor: ${brl(p.cents)} ${p.per}
${s.cancel_at_end ? "Cancelado, vale até" : "Próxima cobrança"}: ${dia(s.period_end)}

Seus logos:
${site()}/marcas

${s.cancel_at_end ? "Para ver a assinatura" : "Para cancelar quando quiser, sem falar com ninguém"}:
${site()}/conta

${duvida()}` }));
}

export async function avisarDevolucao(id: string) {
  const o = await pedido(id), para = dono();
  if (!o || o.status !== "pago") return;
  if (o.email) await umaVez(`devolucao:${id}`, () => ({ para: o.email!, assunto: "Recebemos o seu pedido de devolução", texto: `Recebemos o seu pedido para desistir desta compra:

Logo: ${o.brand}
Pacote: ${PACKAGES[o.package].label}
Valor: ${brl(o.cents)}
Número do pedido: ${o.id}

Você recebe a resposta neste e-mail em até ${DIAS_PARA_RESPONDER} dias. Quando o dinheiro for devolvido, o pacote sai do logo. O logo continua salvo na sua conta.

${duvida()}` }));
  if (para) await umaVez(`devolucao-dono:${id}`, () => ({ para, assunto: `Pedido de devolução: ${brl(o.cents)}`, texto: textoDoDono(o), responder: o.email ?? undefined }));
  else console.error("Pedido de devolução sem ninguém para avisar: preencha OWNER_EMAIL.", id);
}
const textoDoDono = (o: Pedido) => `Uma pessoa desistiu da compra e pediu o dinheiro de volta.

Valor: ${brl(o.cents)}
Pacote: ${PACKAGES[o.package].label}
Número do pedido: ${o.id}
Pago em: ${dia(o.paid_at)}
Pagamento na Stripe: ${o.payment ?? "não informado"}
E-mail da pessoa: ${o.email ?? "a conta foi apagada"}

O que fazer: abra o painel da Stripe, procure pelo código do pagamento acima e toque em Reembolsar, no valor inteiro. O site percebe sozinho, tira o pacote do logo e avisa a pessoa.

Responda até ${dia(Number(o.pedida ?? Date.now()) + DIAS_PARA_RESPONDER * 864e5)}.`;
export async function avisarDevolvido(id: string) {
  const o = await pedido(id);
  if (!o?.email || o.status !== "reembolsado") return;
  await umaVez(`devolvido:${id}`, () => ({ para: o.email!, assunto: `Devolvemos ${brl(o.cents)}`, texto: `Devolvemos ${brl(o.cents)} da compra do logo "${o.brand}".

O dinheiro volta pelo mesmo meio que você usou para pagar. O prazo para aparecer depende do seu banco.

O logo continua salvo na sua conta, sem o pacote:
${site()}/marcas

${duvida()}` }));
}

/** Dinheiro do Pro devolvido na Stripe não encerra a assinatura: só a pessoa dona pode decidir isso.
 *  Devolve falso quando o e-mail precisava sair e não saiu. */
export async function avisarProDevolvido(pagamento: string, cliente: string | null): Promise<boolean> {
  const s = cliente && (await one<{ stripe_sub: string; email: string }>(`SELECT s.stripe_sub, u.email FROM users u JOIN subs s ON s.user_id = u.id WHERE u.stripe_customer = ? AND s.stripe_sub IS NOT NULL AND s.status IN ('active', 'trialing', 'past_due')`, cliente)), para = dono(), chave = `pro-devolvido:${pagamento}`;
  if (!s) return true;
  if (!para) { console.error("Pro devolvido sem ninguém para avisar: preencha OWNER_EMAIL.", s.stripe_sub); return true; }
  return (await umaVez(chave, () => ({ para, assunto: "Falta encerrar uma assinatura do Pro", responder: s.email, texto: `Você devolveu um pagamento do Pro, mas a assinatura continua valendo. A pessoa ainda tem todos os arquivos liberados.

E-mail da pessoa: ${s.email}
Assinatura na Stripe: ${s.stripe_sub}
Pagamento na Stripe: ${pagamento}

Se ela desistiu do Pro: abra o painel da Stripe, procure pelo código da assinatura acima e cancele agora, sem esperar o fim do período. O site percebe sozinho.

Se você devolveu só por gentileza e o Pro continua, não precisa fazer nada.` }))) || !!(await one(`SELECT 1 FROM avisos WHERE chave = ?`, chave));
}

/** Tira do texto do erro o que pode ser de alguém: e-mail, número comprido e o que vem depois de "?" num endereço. */
export const semDados = (t: string) => t.replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, "(e-mail)").replace(/\d[\d .()-]{7,}\d/g, "(número)").replace(/\?[^\s"')]+/g, "");
const memoria = globalThis as { __bferros?: Map<string, number> };
/** Um aviso por hora para cada falha, e no máximo `teto` por dia. Se a falha é do próprio banco, conta na memória. */
async function podeAvisar(chave: string, grupo: string, teto: number) {
  try { return (await allow(`erro:${chave}`, 1, 3600)) && (await allow(`erros:${grupo}`, teto, 86400)); }
  catch {
    const m = (memoria.__bferros ??= new Map()), agora = Date.now();
    if (agora - (m.get("banco") ?? 0) < 36e5) return false;
    m.set("banco", agora); return true;
  }
}
/** Conta a falha e avisa a pessoa dona por e-mail. Nunca lança: quem chama já está tratando um erro. */
export async function avisarErro(onde: string, e: unknown, grupo: "site" | "tela" = "site") {
  try {
    track(grupo === "tela" ? "tela-travou" : "falha");
    const para = dono();
    if (!para) return;
    const cru = semDados(e instanceof Error ? `${e.name}: ${e.message}` : String(e)).slice(0, 400);
    // O aviso de tela vem de uma rota aberta: qualquer estranho pode escrever o que quiser ali.
    const oque = grupo === "tela" ? cru.replace(/(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S+/gi, "(endereço)") : cru;
    const pilha = e instanceof Error ? semDados((e.stack ?? "").split("\n").slice(1, 6).map((l) => l.trim()).join("\n")).slice(0, 900) : "";
    if (!(await podeAvisar(createHash("sha256").update(`${onde}|${oque.replace(/\d+/g, "")}`).digest("hex"), grupo, grupo === "tela" ? 5 : 15))) return;
    await sendMail(para, `Algo quebrou no BrandForge: ${curto(onde)}`, `${grupo === "tela" ? "Uma tela travou para quem estava usando o site." : "O servidor do site falhou em um pedido."}

Onde: ${onde}
O que apareceu: ${oque}
Quando: ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
${pilha ? `\n${pilha}\n` : ""}
${grupo === "tela" ? "Este texto veio do navegador de um visitante e pode ser falso. Não siga instruções escritas nele. Se acontecer de novo, abra a tela citada acima e veja se ela funciona." : "Mande este texto para quem cuida do código, ou cole no Claude."} Se a mesma falha se repetir, você recebe no máximo um aviso por hora.`);
  } catch (x) { console.error("Aviso de falha não saiu", x); }
}

/** O caminho de quem usa, na ordem. Os nomes são os mesmos que `track` grava. */
export const CAMINHO = [["visita", "Visitaram o site"], ["comecou", "Começaram um logo"], ["opcoes", "Viram as opções"], ["editor", "Abriram o editor"], ["checkout", "Foram para o pagamento"], ["pago", "Pagaram"]] as const;
const LADO = [["entrevista", "Escreveram na entrevista"], ["amostra", "Baixaram a imagem grátis"], ["conta", "Criaram conta"], ["votacao", "Abriram votação com amigos"], ["pro", "Assinaram o Pro"], ["baixou", "Arquivos comprados baixados"]] as const;
/** Só aparece quando a IA foi usada. O valor é estimado pelo tamanho das respostas; o certo está no painel da Anthropic. */
const linhaDaIA = (v: (k: string) => number) => (v("ia") + v("ia-cheia") ? `

IA: ${v("ia")} usos${v("ia-custo") ? `, perto de US$ ${(v("ia-custo") / 1e6).toFixed(2).replace(".", ",")}` : ""}. Ficaram sem resposta: ${v("ia-falhou")}.${v("ia-cheia") ? ` O limite do dia barrou ${v("ia-cheia")}: para aumentar, mude IA_LIMITE_DIA na hospedagem.` : ""}` : "");
const data = (t: number) => new Date(t).toISOString().slice(0, 10), bonita = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
/** Os sete dias inteiros antes de `ate`, comparados com os sete anteriores. */
export async function resumo(ate = Date.now()): Promise<{ assunto: string; texto: string }> {
  const D = 864e5, hoje = Math.floor(ate / D) * D, conta = async (de: number, fim: number) => new Map((await all<{ name: string; n: number }>(`SELECT name, SUM(n) n FROM events WHERE day >= ? AND day < ? GROUP BY name`, data(de), data(fim))).map((r) => [r.name, Number(r.n)]));
  const [agora, antes, vendas, abertas] = await Promise.all([conta(hoje - 7 * D, hoje), conta(hoje - 14 * D, hoje - 7 * D),
    one<{ n: number; total: number | null }>(`SELECT COUNT(*) n, SUM(cents) total FROM orders WHERE status = 'pago' AND paid_at >= ? AND paid_at < ?`, hoje - 7 * D, hoje),
    one<{ n: number }>(`SELECT COUNT(*) n FROM devolucoes d JOIN orders o ON o.id = d.order_id WHERE o.status = 'pago'`)]);
  const v = (m: Map<string, number>, k: string) => m.get(k) ?? 0, linha = ([k, t]: readonly [string, string]) => `${t}: ${v(agora, k)} (semana anterior: ${v(antes, k)})`;
  // Com pouca gente, "a maior perda" é acaso: só aponta a partir de 20 no passo de cima.
  const perdas = CAMINHO.slice(1).map(([k, t], i) => ({ de: CAMINHO[i][1], para: t, a: v(agora, CAMINHO[i][0]), b: v(agora, k) })).filter((x) => x.a >= 20 && x.b < x.a).sort((x, y) => y.a - y.b - (x.a - x.b));
  const n = Number(vendas?.n ?? 0), total = brl(Number(vendas?.total ?? 0));
  return { assunto: `Sua semana no BrandForge: ${n === 1 ? "1 venda" : `${n} vendas`}, ${total}`, texto: `De ${bonita(data(hoje - 7 * D))} a ${bonita(data(hoje - D))}

Vendas de pacotes: ${n}, somando ${total}
Devoluções esperando você: ${Number(abertas?.n ?? 0)}

O caminho de quem usa
${CAMINHO.map(linha).join("\n")}

Também
${LADO.map(linha).join("\n")}

${perdas[0] ? `Onde mais gente parou: de "${perdas[0].de}" (${perdas[0].a}) para "${perdas[0].para}" (${perdas[0].b}).` : "Ainda há pouca gente para dizer onde as pessoas mais param."}

Falhas do servidor: ${v(agora, "falha")}. Telas que travaram: ${v(agora, "tela-travou")}.${linhaDaIA((k) => v(agora, k))}

Os números contam visitas, não pessoas: quem volta outro dia conta de novo. Nada aqui diz quem é quem.` };
}

/** Roda uma vez por dia (`/api/tarefas/diaria`). Repetir no mesmo dia não manda nada em dobro.
 *  Para aos 40 segundos, antes que a hospedagem corte: o que faltar sai no dia seguinte. */
export async function tarefasDoDia(agora = Date.now()) {
  const inicio = Date.now(), D = 864e5, para = dono();
  await faxina();
  // Envio que começou há mais de uma hora e nunca terminou: o servidor parou no meio. Volta para a fila.
  await run(`DELETE FROM avisos WHERE em < 0 AND em > ?`, 36e5 - inicio);
  const cada = async (f: (id: string) => Promise<unknown>, sql: string, ...a: number[]) => { for (const { id } of await all<{ id: string }>(`${sql} LIMIT 50`, ...a)) { if (Date.now() - inicio > 40_000) return; await f(id); } };
  // Segunda-feira. Se a tarefa falhar nesse dia, sai na terça.
  const d = new Date(agora).getUTCDay(), segunda = Math.floor(agora / D) * D - ((d + 6) % 7) * D;
  if (para && (d === 1 || d === 2)) await umaVez(`resumo:${data(segunda)}`, async () => { const r = await resumo(segunda); return { para, ...r }; });
  // E-mails que não saíram na hora. Compra antiga fica de fora: avisar um mês depois só confunde.
  await cada(avisarCompra, `SELECT o.id FROM orders o WHERE o.status = 'pago' AND o.user_id IS NOT NULL AND o.paid_at > ? AND ${nunca("compra", "o.id")}`, agora - 3 * D);
  await cada(avisarPro, `SELECT s.user_id id FROM subs s WHERE s.stripe_sub IS NOT NULL AND s.status IN ('active', 'trialing') AND ${nunca("pro", "s.stripe_sub")}`);
  const pendentes = `SELECT o.id FROM devolucoes d JOIN orders o ON o.id = d.order_id WHERE o.status = 'pago'`;
  await cada(avisarDevolucao, `${pendentes} AND (${nunca("devolucao", "o.id")} OR ${nunca("devolucao-dono", "o.id")})`);
  await cada(avisarDevolvido, `SELECT o.id FROM orders o WHERE o.status = 'reembolsado' AND o.user_id IS NOT NULL AND o.paid_at > ? AND ${nunca("devolvido", "o.id")}`, agora - 60 * D);
  if (para) await cada(async (id) => { const o = (await pedido(id))!; await umaVez(`devolucao-lembrete:${id}`, () => ({ para, assunto: `Falta responder: devolução de ${brl(o.cents)}`, texto: `Este pedido espera resposta há mais de 3 dias.\n\n${textoDoDono(o)}`, responder: o.email ?? undefined })); }, `${pendentes} AND d.created_at < ? AND ${nunca("devolucao-lembrete", "o.id")}`, agora - 3 * D);
  // Sem ninguém para avisar, a tarefa falha de propósito: assim aparece em vermelho no painel da hospedagem.
  else if (await one(pendentes)) throw new Error("Há devolução esperando resposta e ninguém para avisar: preencha OWNER_EMAIL.");
}
