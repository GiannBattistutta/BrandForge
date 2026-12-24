import { describe, expect, it } from "vitest";
import { understand } from "@/engine/interview";
import { initials } from "@/engine/marks";
import { nicheOf, semErro } from "@/engine/niches";
import { lePedido, palpiteNome } from "@/engine/pedido";
import { emptyBrief, propose } from "@/engine/propose";
import { quebra, renderLogo } from "@/engine/logo";
import { serverKit } from "@/engine/server-kit";
import { contrast, hexToOklch } from "@/engine/color";
import { adjust } from "@/engine/adjust";
import { some } from "@/engine/teste";
import { LogoSpecSchema, type LogoSpec } from "@/engine/types";

const ramo = (t: string) => nicheOf(lePedido(t).limpo)?.words[0];
describe("ler o pedido", () => {
  it("palavra que é cor e coisa: decide pelas vizinhas", () => {
    for (const [t, cores, r] of [["vinho artesanal, cor vinho", "vinho", "vinho"], ["vendo vinho", "", "vinho"], ["vinho e dourado", "vinho,dourado", undefined], ["salão de beleza, vinho", "vinho", "cabelo"], ["bar de vinho, vinho e preto", "vinho,preto", "vinho"], ["quero um logo para suco de laranja", "", "suco"], ["laranja e preto", "laranja,preto", undefined], ["rosas e arranjos", "", "floricultura"], ["chá de rosas", "", "cha"], ["gosto de rosa", "rosa", undefined], ["coral da igreja", "", "jazz"], ["manicure, coral", "laranja", "unha"], ["creme de cabelo", "", "cabelo"], ["preto e ouro", "preto,dourado", undefined], ["ouro e prata", "dourado,cinza", undefined]] as const) {
      expect(String(lePedido(t).cores), t).toBe(cores); expect(ramo(t), t).toBe(r);
    }
  });
  it("o que a pessoa recusou nunca vira pedido", () => {
    for (const [t, sim, nao] of [["material de construção, não quero azul", "", "azul"], ["bolo caseiro, nada de rosa", "", "rosa"], ["gosto de laranja mas não de rosa", "laranja", "rosa"], ["não gosto de vinho nem de laranja", "", "vinho,laranja"]] as const) { const p = lePedido(t); expect(String(p.cores), t).toBe(sim); expect(String(p.semCor), t).toBe(nao); }
    const azul = (h: string) => { const c = hexToOklch(h); return c.c > 0.05 && c.h > 235 && c.h < 285; };
    for (const s of propose({ ...emptyBrief(), name: "Casa do Construtor", purpose: "loja", about: "material de construção, não quero azul" }, 12)) expect(azul(s.colors.primary) || azul(s.colors.accent), s.colors.primary).toBe(false);
  });
  it("cor dentro do nome não é pedido", () => { expect(lePedido("Casa Rosa, loja de roupa").cores).toEqual([]); expect(lePedido("Pousada Ouro Preto").cores).toEqual([]); });
  it("onde vai usar não vira o ramo", () => { expect(understand("família Silva, camiseta pra viagem").purpose).toBe("pessoal"); });
  it("erro de digitação ainda acha o ramo, e palavra certa não é trocada", () => {
    for (const [errado, certo] of [["hamburgeria do bairro", "hamburgueria"], ["barberia", "barbearia"], ["confeitária e doces", "confeitaria"], ["manicuri", "manicure"]]) expect(understand(errado).purpose, errado).toBe(understand(certo).purpose);
    for (const t of ["escola", "familia", "mercado", "cachoeira", "casamento", "cantina"]) expect(semErro(t)).toBe(t);
  });
  it("sugere o nome escrito na frase, e só ele", () => {
    expect(palpiteNome("tenho uma confeitaria chamada Doce Jasmim, rosa e marrom")).toBe("Doce Jasmim"); expect(palpiteNome("quero um logo para minha loja")).toBe(""); expect(palpiteNome("")).toBe("");
  });
});
describe("o que o app reconhece", () => {
  it.each([["lava rapido", "loja", "car-profile"], ["controle de pragas", "loja", "bug-beetle"], ["sex shop", "loja", "heart"], ["motorista de uber", "loja", "car-profile"], ["guincho 24h", "loja", "truck"], ["centro espírita", "igreja", "sun"], ["terreiro de umbanda", "igreja", "sun"], ["chá de panela da Bia", "evento", "cooking-pot"], ["bodas de prata", "casal", "infinity"], ["xaveiro", "loja", "lock-key"], ["delivery de açaí", "comida", "bowl-food"], ["distribuidora de bebidas", "comida", "beer-bottle"], ["gesseiro", "loja", "hard-hat"]])("%s", (t, p, i) => { const a = understand(t); expect(a.purpose).toBe(p); expect(a.icons).toContain(i); expect(a.icons).not.toContain(p === "loja" ? "paw-print" : "game-controller"); });
  it("avisa quando o desenho pedido não existe, com o acento certo", () => { expect(lePedido("academia, quero um dragão").faltou).toBe("dragão"); expect(lePedido("com uma fênix bem forte").faltou).toBe("fênix"); expect(lePedido("quero uma coroa").faltou).toBeUndefined(); expect(lePedido("fazenda, quero um touro").quer).toEqual(["touro"]); expect(lePedido("ateliê, com um beija-flor").quer).toEqual(["bird"]); });
});
describe("o que o conferente achou nos consertos", () => {
  const le = (t: string) => understand(t);
  it("o ramo dito fora do nome ganha do nome", () => { for (const [t, p] of [["igreja Nova Aliança", "igreja"], ["loja de sapatos se chama Pé Direito", "beleza"], ["encontro da família Souza na fazenda", "pessoal"], ["chá de panela da Bia", "evento"], ["minha loja se chama Pizza Mania", "comida"], ["clube de tiro", "time"]]) expect(le(t).purpose, t).toBe(p); });
  it("motoboy continua motoboy e delivery de açaí é açaí", () => { expect(le("motoboy, faço entregas em Campinas").icons).toContain("motorcycle"); expect(le("delivery de açaí").purpose).toBe("comida"); expect(le("delivery de comida").purpose).toBe("comida"); });
  it("palavra de conversa e cor não viram desenho", () => { for (const [t, i] of [["quero passar confiança, contabilidade", "bird"], ["lavanderia, lavar e passar", "bird"], ["igreja, cor verde", "palette"], ["barbearia verde", "plant"], ["peças de barro", "puzzle-piece"]]) expect(le(t).icons ?? [], t).not.toContain(i); expect(le("quero uma pomba na logo da igreja").icons?.[0]).toBe("bird"); });
  it("tênis é calçado na loja, bola na quadra e raquete na mesa", () => {
    expect(le("loja de tênis").icons?.[0]).toBe("sneaker"); expect(le("loja de tênis").icons).not.toContain("tennis-ball");
    for (const s of propose({ ...emptyBrief(), name: "Passo Certo", purpose: "loja", about: "loja de tênis" }, 24)) if (s.mark.type === "icon") expect(s.mark.id).not.toBe("tennis-ball");
    expect(le("aula de tênis").icons?.[0]).toBe("tennis-ball"); expect(le("loja de raquetes de tênis").icons).toContain("racquet");
    expect(le("tênis de mesa").icons?.[0]).toBe("ping-pong"); expect(le("tênis de mesa").icons).not.toContain("tennis-ball");
  });
  it("iniciais de gente ficam; as que envergonham, não", () => { const casos = { "Ana Souza": "AS", "Paula Tavares": "PT", "Carla Vieira": "CV", "ZÉ DA PIZZA": "ZP", "VÓ MARIA": "VM", "JM Transportes": "JM", "Navalha de Ouro": "N", "Boteco 27": "B27", "Casa Única": "C", "Carlos Uchôa": "C", "Sérgio Santos": "S" }; for (const [n, i] of Object.entries(casos)) expect(initials(n), n).toBe(i); });
  it("bicho amarelo sai de uma cor só, e dourado, bege e vinho ganham cor vizinha", () => {
    for (const s of propose({ ...emptyBrief(), name: "Amigo Fiel", purpose: "pet", colors: ["amarelo"] }, 24)) if (s.mark.type === "icon" && ["cat", "dog", "rabbit"].includes(s.mark.id)) expect(s.mark.look, s.mark.id).not.toBe("duo");
    for (const c of ["dourado", "bege", "vinho"]) for (const s of propose({ ...emptyBrief(), name: "Bela Casa", purpose: "loja", colors: [c] }, 12)) { const o = hexToOklch(s.colors.accent); expect(o.h > 30 && o.h < 100, `${c} ${s.colors.accent}`).toBe(true); }
  });
});
describe("pedidos escritos no editor", () => {
  const base: LogoSpec = { ...propose({ ...emptyBrief(), name: "Bela Casa", purpose: "beleza", about: "barbearia" }, 1)[0], layout: "stacked", shape: "none", mark: { type: "icon", id: "scissors", look: "fill" }, colors: { primary: "#c42b29", accent: "#de9210", text: "#3a1410", bg: "#ffffff" } };
  const pede = (t: string) => { const r = adjust(base, t); expect(LogoSpecSchema.safeParse(r.spec).success, t).toBe(true); expect(contrast(r.spec.colors.text, r.spec.colors.bg), t).toBeGreaterThan(2.9); expect(contrast(r.spec.colors.primary, r.spec.colors.bg), t).toBeGreaterThanOrEqual(1.8); return r; };
  const h = (x: string) => hexToOklch(x);
  it("recusar uma cor tira, nunca põe", () => {
    for (const t of ["não quero vermelho", "tira o vermelho", "sem vermelho"]) { const r = pede(t); expect(r.did, t).toEqual(["tirei o vermelho"]); expect(Math.abs(h(r.spec.colors.primary).h - 27), t).toBeGreaterThan(18); }
    expect(pede("não quero azul").spec).toEqual(base); expect(pede("não quero tesoura").spec.mark.type).toBe("monogram");
  });
  it("fundo é fundo, letra é letra, símbolo é símbolo", () => {
    expect(pede("fundo bege").spec.colors.primary).toBe("#c42b29"); expect(h(pede("fundo bege").spec.colors.bg).l).toBeGreaterThan(0.85); expect(h(pede("fundo vinho").spec.colors.bg).l).toBeLessThan(0.45);
    const l = pede("letra dourada").spec.colors; expect(l.primary).toBe("#c42b29"); expect(l.text).not.toBe(base.colors.text); const s = pede("símbolo azul").spec.colors; expect(s.text).toBe(base.colors.text); expect(s.primary).not.toBe("#c42b29");
    expect(pede("azul com fundo bege").did).toEqual(["pus fundo bege", "mudei para azul"]);
  });
  it("respeita o tom e a segunda cor", () => { expect(h(pede("azul marinho").spec.colors.primary).l).toBeLessThan(0.4); expect(h(pede("rosa bebê").spec.colors.primary).l).toBeGreaterThan(0.68); expect(pede("preto e dourado").did).toEqual(["mudei para preto e dourado"]); expect(adjust({ ...base, layout: "block" }, "preto e dourado").did).toEqual(["mudei para preto: este formato mostra uma cor só"]); expect(h(pede("mais escuro").spec.colors.primary).l).toBeLessThan(h(base.colors.primary).l); });
  it("o que o app muda passa no teste do próprio app", () => {
    const opcoes = [...propose({ ...emptyBrief(), name: "Bela Casa", purpose: "loja" }, 12), ...propose({ ...emptyBrief(), name: "Zuca", purpose: "comida", styles: ["divertido"] }, 12)].filter((s) => !some(s).length);
    expect(opcoes.length).toBeGreaterThan(18);
    for (const s of opcoes) for (const t of ["letra dourada", "nome amarelo", "fundo bege", "fundo vinho", "fundo amarelo", "azul com fundo bege", "preto e dourado", "azul e amarelo", "bege", "tira o azul", "não quero verde", "mais claro", "mais escuro", "rosa bebê"]) expect(some(adjust(s, t).spec), `${t} em ${s.layout}/${s.mark.type} ${JSON.stringify(s.colors)}`).toEqual([]);
  });
  it("diz que pôs duas cores só quando as duas aparecem no desenho", () => {
    const kit = serverKit(); let duas = 0;
    for (const s of propose({ ...emptyBrief(), name: "Bela Casa", purpose: "loja" }, 18)) {
      const r = adjust(s, "preto e dourado"), vistas = new Set(renderLogo(r.spec, kit).items.map((i) => i.fill)), dourado = [...vistas].some((x) => { const o = hexToOklch(x); return o.c > 0.05 && o.h > 65 && o.h < 100; }), preto = [...vistas].some((x) => hexToOklch(x).c < 0.03);
      if (r.did[0] === "mudei para preto e dourado") { duas++; expect(dourado && preto, `${s.layout}/${s.mark.type} ${[...vistas]}`).toBe(true); } else expect(r.did[0]).toContain("uma cor só");
    }
    expect(duas).toBeGreaterThan(8);
  });
  it("entende o que as pessoas mais pedem", () => {
    const pares: [string, string][] = [["nome maior", "deixei o nome maior perto do símbolo"], ["tira a frase", "tirei a frase"], ["mais moderno", "usei uma letra mais moderna"], ["inverte as cores", "inverti as cores"], ["preto e branco", "pus em preto e branco"], ["dentro de um quadrado", "pus num quadrado"], ["fundo branco", "pus fundo branco"]];
    const s = { ...base, tagline: "moda", colors: { ...base.colors, bg: "#f3d9ba" } };
    for (const [t, d] of pares) expect(adjust(s, t).did, t).toEqual([d]);
    for (const [t, k] of [["outra cor", "cores"], ["não gostei da letra", "letra"], ["muda o símbolo", "simbolo"], ["outro formato", "formato"]]) { const r = adjust(s, t); expect(r.pede, t).toBe(k); expect(r.spec, t).toEqual(s); }
    for (const t of ["não gostei", "ficou feio", "gostei", "sem fundo", "coloca meu telefone", "com sombra"]) { const r = adjust(s, t); expect(r.aviso, t).toBeTruthy(); expect(r.missed, t).toBeUndefined(); expect(r.spec, t).toEqual(s); }
  });
  it("reclamação pede o contrário, e verbo não é desenho", () => {
    const l = { ...base, colors: { ...base.colors, bg: "#ffffff" } };
    for (const [t, d] of [["letra fina demais", "usei uma letra mais pesada"], ["a letra tá muito grossa", "usei uma letra mais fina"], ["tá colorido demais", "suavizei as cores"], ["símbolo grande demais", "diminuí o símbolo"], ["o fundo ficou claro demais", "escureci o fundo"], ["parece sério demais", "usei uma letra mais divertida"]]) expect(adjust(l, t).did, t).toEqual([d]);
    expect(adjust(l, "a letra tá fina demais e coloca uma tesoura").did).toEqual(["troquei o símbolo", "usei uma letra mais pesada"]);
    for (const t of ["quero que a minha avó consiga ler", "quero chamar atenção", "quero passar confiança", "quero vender mais", "com cara de barato", "não combina com criança"]) { const r = adjust(l, t); expect(r.did, t).toEqual([]); expect(r.missed, t).toBeUndefined(); }
    for (const t of ["quero uma mulher", "quero mar", "quero um símbolo de celular", "coloca garfo", "quero colocar uma flor", "quero um logo com flor", "que tal uma estrela"]) expect(adjust(l, t).did, t).toEqual(["troquei o símbolo"]);
    expect(adjust({ ...l, colors: { bg: "#654297", primary: "#3a5fb0", accent: "#d97b29", text: "#ffffff" } }, "sem azul e verde").did.length).toBeGreaterThan(0);
  });
  it("reclamação no meio de um pedido não vira o contrário dele", () => {
    const l = { ...base, colors: { bg: "#ffffff", primary: "#d84a8d", accent: "#e8a13a", text: "#3a1023" } }, id = (r: ReturnType<typeof adjust>) => (r.spec.mark.type === "icon" ? r.spec.mark.id : r.spec.mark.type);
    for (const [t, d] of [["não quero azul, tá escuro demais", "clareei as cores"], ["a letra tá muito fina e não quero azul", "usei uma letra mais pesada"], ["ficou muito bom só deixa a letra mais grossa", "usei uma letra mais pesada"], ["tá muito bom só deixa mais escuro", "escureci as cores"], ["tá muito escuro muda para azul", "mudei para azul"], ["deixa bem alegre, muito colorido", "deixei as cores mais vivas"], ["ficou muito pouco colorido", "deixei as cores mais vivas"], ["azul seria demais", "mudei para azul"], ["tá muito escuro, sem azul e verde", "clareei as cores"], ["que tal um tom mais escuro", "escureci as cores"], ["que tal deixar o símbolo maior", "aumentei o símbolo"], ["quero mudar a cor para azul", "mudei para azul"]]) expect(adjust(l, t).did, t).toEqual([d]);
    expect(adjust(l, "a letra tá muito fina, muda para preto e branco").did).toEqual(["usei uma letra mais pesada", "pus em preto e branco"]);
    for (const [t, i] of [["coloca uma flor porque tá muito sério", "flower"], ["tira o símbolo que ficou muito infantil", "none"], ["quero trocar o símbolo por uma flor", "flower"], ["quero mudar o desenho para um leão", "leao"], ["quero adicionar uma flor", "flower"], ["quero incluir um coração", "heart"], ["que tal trocar a flor por uma estrela", "star"], ["coloca uma cara de cachorro", "dog"], ["seria bom demais com um leão", "leao"], ["quero burger", "hamburger"]]) expect(id(adjust(l, t)), t).toBe(i);
    expect(adjust(l, "a letra tá muito fina, muda o nome para Pão de Mel").spec.name).toBe("Pão de Mel"); expect(adjust(l, "muda o nome para Clara Demais")).toMatchObject({ did: ["mudei o nome"], spec: { name: "Clara Demais" } }); expect(adjust(l, "muda o nome para Clara Demais").vago).toBeUndefined();
    expect(adjust(l, "muda a frase para Juntos é bom demais").spec.tagline).toBe("Juntos é bom demais"); expect(adjust(l, "a letra tá muito clara").did).toEqual([]);
    const bege = adjust(l, "letra bege").spec; expect(adjust(bege, "tira o bege").did).toEqual(["tirei o bege"]);
  });
  it("recusar a forma tira, nunca põe", () => { for (const t of ["sem escudo", "tira o escudo", "sem selo", "tira o círculo"]) { expect(adjust({ ...base, shape: "shield" }, t).spec.shape, t).toBe("none"); expect(adjust(base, t).spec, t).toEqual(base); } });
  it("trocar o nome não mexe no resto", () => {
    expect(adjust(base, "muda o nome para Casa Azul").spec).toEqual({ ...base, name: "Casa Azul" }); expect(adjust(base, "frase: Feito em casa").spec).toEqual({ ...base, tagline: "Feito em casa" });
    expect(adjust(base, "muda o nome para verde").spec.name).toBe(base.name);
  });
  it("todo pedido deixa uma receita válida e legível", () => {
    const pedidos = ["nome maior", "letra menor", "centraliza", "tira a frase", "mais moderno", "mais elegante", "mais infantil", "mais profissional", "mais antigo", "inverte as cores", "letra de mão", "tira o círculo", "dentro de um quadrado", "redondo", "num escudo", "colorido", "preto e branco", "letra branca", "fundo branco", "fundo escuro", "menos chamativo"];
    const kit = serverKit(), opcoes = propose({ ...emptyBrief(), name: "Bela Casa", tagline: "moda", purpose: "loja" }, 12).filter((s) => !some(s).length);
    for (const s of opcoes) for (const t of pedidos) { const r = adjust(s, t), onde = `${t} em ${s.layout}/${s.mark.type}/${s.shape} ${JSON.stringify(s.colors)}`; expect(LogoSpecSchema.safeParse(r.spec).success, onde).toBe(true); expect(some(r.spec), onde).toEqual([]); expect(renderLogo(r.spec, kit).items.length, onde).toBeGreaterThan(0); }
  });
  it("vinho na taça não pinta o logo", () => { expect(pede("quero uma taça de vinho").spec.colors).toEqual(base.colors); expect(pede("quero um dragão").missed).toBe("dragão"); expect(pede("quero um leão").spec.mark).toMatchObject({ type: "icon", id: "leao" }); });
  it("a entrevista também respeita o tom", () => { for (const s of propose({ ...emptyBrief(), name: "Lima", purpose: "profissional", about: "advocacia, azul marinho", colors: ["azul"] }, 12)) if (s.colors.bg === "#ffffff") expect(h(s.colors.primary).l).toBeLessThan(0.42); });
});
describe("nome no logo", () => {
  const kit = serverKit();
  it("linha nunca termina em palavra solta", () => {
    for (const nome of ["Casa do Construtor", "Barbearia Navalha de Ouro", "Churrasco dos Primos", "Assembleia de Deus Betel", "Coral Vozes da Serra", "Mercado da Ana e Filhos"]) for (const max of [10, 13, 16, 22]) { const ls = quebra(nome, (x) => x.length, max); expect(ls.join(" ")).toBe(nome); for (const l of ls.slice(0, -1)) expect(l, nome).not.toMatch(/(?:^|\s)(?:d[aeo]s?|e|&)$/i); }
  });
  it("sigla que a pessoa já usa fica como está, e sigla ruim não sai", () => { expect(initials("JM Transportes")).toBe("JM"); expect(initials("E.C. Vila Nova")).toBe("EC"); for (const n of ["Casa União", "Pedro Ulisses Tavares Araújo", "Carlos Uchoa"]) expect(["CU", "PUTA", "PUT"]).not.toContain(initials(n)); });
  it("todas as propostas desenham", () => { for (const about of ["cor vinho", "dourado e preto", "lilás", "cinza", "bege e marrom"]) for (const s of propose({ ...emptyBrief(), name: "Bela Casa", purpose: "loja", about, colors: lePedido(about).cores }, 12)) { const r = renderLogo(s, kit); expect(r.items.length).toBeGreaterThan(0); for (const i of r.items) { expect(i.d).not.toMatch(/NaN|Infinity|undefined/); expect(i.fill).toMatch(/^#[0-9a-f]{6}$/i); } } });
});
