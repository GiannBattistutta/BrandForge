// Percorre conta, compra, arquivos, Pro e exclusão num servidor local em modo simulado.
// Uso: node qa/api.mjs http://localhost:3210
import { randomBytes } from "node:crypto";
const base = process.argv[2] ?? "http://localhost:3210";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw new Error("Só roda em servidor local.");
let jar = "", bad = 0;
const call = async (path, method = "GET", data) => {
  const r = await fetch(base + path, { method, headers: { origin: base, cookie: jar, ...(data ? { "content-type": "application/json" } : {}) }, body: data && JSON.stringify(data) });
  const c = r.headers.getSetCookie().map((x) => x.split(";")[0]); if (c.length) jar = c.join("; ");
  const buf = Buffer.from(await r.arrayBuffer()); let json = null; try { json = JSON.parse(buf); } catch {}
  return { status: r.status, json, buf, type: r.headers.get("content-type") };
};
const ok = (name, cond, got = "") => { if (!cond) bad++; console.log(cond ? "ok   " : "FALHA", name, cond ? "" : JSON.stringify(got)); };
const spec = { v: 1, name: "Doce Afeto", tagline: "Brigadeiros", purpose: "comida", style: "limpo", layout: "stacked", mark: { type: "none" }, shape: "none", font: "outfit", letterCase: "original", tracking: 0, markScale: 1, gap: 1, detail: "none", accentWord: false, contact: { name: "Ana" }, colors: { primary: "#0b3d2e", accent: "#7fa998", text: "#0b3d2e", bg: "#ffffff" } };
const conta = { email: `qa-${randomBytes(6).toString("hex")}@brandforge.test`, senha: randomBytes(12).toString("hex") };
let r;
r = await call("/api/saude"); ok("saúde", r.status === 200, r.json);
r = await call("/api/passo", "POST", { passos: ["visita"] }); ok("conta a visita", r.status === 200, r.json);
r = await call("/api/passo", "POST", { passos: ["pago"] }); ok("o navegador não conta venda: 400", r.status === 400, r.status);
r = await call("/api/tarefas/diaria"); ok("tarefa do dia fechada para quem não tem a senha", [401, 404].includes(r.status), r.status);
r = await call("/ajuda"); ok("página de ajuda abre", r.status === 200 && r.buf.includes("Desistir da compra"), r.status);
r = await call("/api/projetos"); ok("sem login: 401", r.status === 401, r.status);
const v = { ...spec, layout: "horizontal", mark: { type: "monogram", text: "DA" }, shape: "circle" };
r = await call("/api/votos", "POST", { opcoes: [spec] }); ok("votação com um logo só: 400", r.status === 400, r.json);
r = await call("/api/votos", "POST", { opcoes: [spec, v] }); const vot = r.json ?? {}; ok("abre votação sem login", r.status < 300 && vot.id && vot.chave, r.json);
r = await call(`/api/votos/${vot.id}`, "POST", { eleitor: "aparelho-de-teste-1", escolha: 0 }); ok("vota", r.status === 200 && r.json.votos[0] === 1, r.json);
r = await call(`/api/votos/${vot.id}`, "POST", { eleitor: "aparelho-de-teste-1", escolha: 1 }); ok("trocar o voto não soma dois", r.status === 200 && r.json.votos.join() === "0,1", r.json);
ok("a chave de quem criou não aparece", !r.buf.toString().includes(vot.chave));
r = await call(`/v/${vot.id}`); ok("página da votação abre", r.status === 200 && r.buf.includes("Doce Afeto") && !r.buf.toString().includes(vot.chave), r.status);
{ const img = r.buf.toString().match(/og:image" content="([^"]+)"/)?.[1]; r = img ? await call(new URL(img).pathname + new URL(img).search) : r; ok("imagem do link no WhatsApp", !!img && r.status === 200 && r.type === "image/png", [img, r.status, r.type]); }
r = await call(`/api/votos/${vot.id}`, "DELETE", { chave: "x".repeat(20) }); ok("chave errada não apaga", r.status >= 400, r.status);
r = await call(`/api/votos/${vot.id}`, "DELETE", { chave: vot.chave }); ok("quem criou apaga", r.status === 200, r.json);
r = await call(`/api/votos/${vot.id}`); ok("votação apagada some", r.status === 404 || r.status === 410, r.status);
r = await call("/api/auth/criar", "POST", { email: "ana", senha: "12345678" }); ok("e-mail ruim explica em português", r.status === 400 && /Confira o e-mail/.test(r.json.error), r.json);
r = await call("/api/auth/criar", "POST", { email: conta.email, senha: "123" }); ok("senha curta explica em português", r.status === 400 && /8 caracteres/.test(r.json.error), r.json);
r = await call("/api/auth/criar", "POST", conta); ok("cria conta", r.status === 200, r.json);
try {
  r = await call("/api/projetos", "POST", { ...spec, name: "" }); ok("nome vazio: 400", r.status === 400, r.json); console.log("      mensagem:", r.json?.error);
  r = await call("/api/projetos", "POST", { ...spec, layout: "xx" }); ok("receita inválida: 400", r.status === 400, r.json); console.log("      mensagem:", r.json?.error);
  r = await call("/api/projetos", "POST", spec); const id = r.json?.id; ok("salva marca", r.status === 201 && id, r.json);
  r = await call(`/api/projetos/${id}/arquivos?f=zip`); ok("grátis não baixa: 402", r.status === 402, r.status);
  r = await call(`/api/projetos/${id}/comprar`, "POST", { pacote: "logo" }); const ped = r.json?.url?.split("pedido=")[1]; ok("abre pedido", !!ped, r.json);
  r = await call(`/api/projetos/${id}/arquivos?f=zip`); ok("pedido aberto ainda não libera: 402", r.status === 402, r.status);
  if (ped) { r = await call("/api/teste/pagar", "POST", { pedido: ped }); ok("paga (simulado)", r.status === 200, r.json); }
  r = await call("/api/conta"); ok("a conta mostra a compra, sem devolução", r.json?.pedidos?.[0]?.id === ped && r.json.pedidos[0].devolucao === null, r.json);
  r = await call(`/api/pedidos/${ped}/devolver`, "POST"); const dev = r.json?.pedidoEm; ok("pede devolução", r.status === 200 && dev > 0, r.json);
  r = await call(`/api/pedidos/${ped}/devolver`, "POST"); ok("pedir de novo não muda a data", r.json?.pedidoEm === dev, r.json);
  r = await call("/api/pedidos/nao-existe/devolver", "POST"); ok("devolver pedido que não existe: 404", r.status === 404, r.status);
  r = await call(`/api/projetos/${id}/arquivos?f=logo-svg`); ok("Logo libera SVG", r.status === 200 && r.buf.includes("<svg"), r.status);
  r = await call(`/api/projetos/${id}/arquivos?f=cartao`); ok("Logo não libera cartão: 402", r.status === 402, r.status);
  r = await call(`/api/projetos/${id}`, "PUT", { ...spec, name: "Outra Marca" }); console.log("      trocar a marca paga:", r.status, r.json?.error ?? "salvou");
  r = await call(`/api/projetos/${id}/arquivos?f=logo-svg`); if (r.status !== 200) console.log("      baixar após a troca:", r.status, r.json?.error);
  for (let i = 0; i < 4; i++) r = await call("/api/projetos", "POST", { ...spec, name: `Extra ${i}` });
  r = await call("/api/projetos", "POST", { ...spec, name: "Extra 5" }); console.log("      depois de 1 paga + 4 grátis:", r.status, r.json?.error ?? "salvou");
  r = await call("/api/projetos", "POST", { ...spec, name: "Extra 6" }); ok("limite de rascunhos grátis", r.status === 402 || r.status === 403 || r.status === 409, [r.status, r.json]);
  r = await call("/api/pro", "POST", { plano: "mensal" }); ok("abre Pro", /plano=mensal/.test(r.json?.url), r.json);
  r = await call("/api/teste/pagar", "POST", { plano: "mensal" }); ok("ativa Pro (simulado)", r.status === 200, r.json);
  r = await call("/api/pro", "POST", { plano: "anual" }); ok("não vende Pro duas vezes: 409", r.status === 409, r.status);
  r = await call("/api/projetos", "POST", { ...spec, name: "Cliente do Pro" }); const pid = r.json?.id; ok("Pro salva sem limite", r.status === 201, r.json);
  r = await call(`/api/projetos/${pid}/arquivos?f=verso`); ok("Pro libera o verso do cartão", r.status === 200 && r.type === "image/png", [r.status, r.json]);
  await call(`/api/projetos/${pid}`, "PUT", { ...spec, name: "Cliente do Pro", layout: "badge", shape: "circle" });
  r = await call(`/api/projetos/${pid}/arquivos?f=logo-black-svg`); ok("todo preto sai vazado, em uma tinta só", r.status === 200 && new Set(r.buf.toString().match(/fill="[^"]+"/g)).size === 1, [r.status, r.json]);
  r = await call("/api/conta?levar"); ok("exporta os dados", r.status === 200 && r.json.projetos.length > 3 && r.json.pedidos.length === 1, r.json);
  ok("exportação não traz senha", !/pass|senha|scrypt/i.test(r.buf.toString()));
} finally {
  r = await call("/api/conta", "DELETE", { senha: "errada-de-proposito" }); ok("apagar com senha errada: 401", r.status === 401, r.status);
  r = await call("/api/conta", "DELETE", { senha: conta.senha }); ok("apaga a conta", r.status === 200, r.json);
  r = await call("/api/projetos"); ok("sessão encerrada", r.status === 401, r.status);
  r = await call("/api/auth/entrar", "POST", conta); ok("não entra mais", r.status === 401, r.status);
}
console.log(bad ? `\n${bad} falha(s)` : "\nTudo certo"); process.exit(bad ? 1 : 0);
