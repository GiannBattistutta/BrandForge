import { describe, expect, it } from "vitest";
import { adjust } from "@/engine/adjust";
import { APP_KINDS, renderApp } from "@/engine/apps";
import { contrast, ensureContrast, hexToOklch, oklch } from "@/engine/color";
import { toSvg } from "@/engine/geom";
import { nextDuel, nextQuestion, progress, toBrief, tagIdeas, understand, type Answers } from "@/engine/interview";
import { renderLogo, renderSymbol } from "@/engine/logo";
import { emptyBrief, pista, propose } from "@/engine/propose";
import { NICHES, nicheOf } from "@/engine/niches";
import { PURPOSES } from "@/engine/purposes";
import { matchIcons } from "@/engine/search";
import { CARTAO } from "@/engine/logo";
import { boxOf } from "@/engine/geom";
import { initials, pareceRegistro } from "@/engine/marks";
import { corrigirCores, some, tamanhoMinimo, testar } from "@/engine/teste";
import { limpa, semLetra } from "@/engine/text";
import { serverKit } from "@/engine/server-kit";
import { FONTS, GEOS, LAYOUTS, LogoSpecSchema, SHAPES, type LogoSpec } from "@/engine/types";

const kit = serverKit();
const spec = propose({ ...emptyBrief(), name: "Doce Jasmim", purpose: "comida" }, 1)[0];
const finite = (svg: string) => expect(svg).not.toMatch(/NaN|Infinity|undefined/);

describe("cor", () => {
  it("vai e volta em OKLCH", () => { const o = hexToOklch("#0b3d2e"); expect(oklch(o.l, o.c, o.h)).toBe("#0b3d2e"); });
  it("garante o contraste pedido em qualquer fundo", () => { for (const bg of ["#ffffff", "#000000", "#808080", "#ffb22e"]) expect(contrast(ensureContrast("#888888", bg, 4.5), bg)).toBeGreaterThanOrEqual(4.5); });
});
describe("desenho", () => {
  it("todas as letras escrevem português", () => { for (const f of FONTS) for (const ch of "ãçéêíõúÁÇÕ&'-0123456789") expect(kit.fonts.get(f.id)!.charToGlyph(ch).index, `${f.id} ${ch}`).toBeGreaterThan(0); });
  it("combina todo formato com toda montagem sem número quebrado", () => {
    for (const layout of LAYOUTS) for (const shape of SHAPES) for (const mark of [spec.mark, { type: "monogram", text: "" }, { type: "none" }] as LogoSpec["mark"][]) finite(toSvg(renderLogo({ ...spec, layout, shape, mark }, kit)));
    for (const kind of GEOS) for (const seed of [0, 7, 9999]) finite(toSvg(renderSymbol({ ...spec, mark: { type: "geo", kind, seed } }, kit)));
  });
  it("aguenta nomes difíceis", () => { for (const name of ["A", "7", "É", "Açaí & Cia.", "Supercalifragilisticexpialidoce do Zé Joã", "日本", "🍕🍕", "<script>alert(1)</script>"]) for (const layout of LAYOUTS) { const s = toSvg(renderLogo({ ...spec, name, layout }, kit)); finite(s); expect(s).not.toMatch(/<script|<text|<image|href/); } });
  it("emoji e outros alfabetos não viram quadrado no logo", () => {
    for (let c = 0x20; c < 0x2100; c++) { const ch = String.fromCodePoint(c).normalize("NFC"); if (ch.trim() && limpa(ch)) for (const f of FONTS) expect(kit.fonts.get(f.id)!.charToGlyph(ch).index, `${f.id} U+${c.toString(16)}`).toBeGreaterThan(0); }
    expect(limpa("Zé 🍕 Pizza")).toBe("Zé Pizza"); expect(limpa("Ac\u0327ai\u0301")).toBe("Açaí"); expect(semLetra("Família 👨‍👩‍👧 ❤️")).toEqual(["👨", "👩", "👧", "❤"]); expect(semLetra("Açaí & Cia. 20/20")).toEqual([]);
    for (const layout of LAYOUTS) expect(toSvg(renderLogo({ ...spec, name: "Zé 🍕 Pizza", layout }, kit))).toBe(toSvg(renderLogo({ ...spec, name: "Zé Pizza", layout }, kit)));
  });
  it("desenho em duas cores não vira mancha quando a segunda cor não aparece", () => {
    const s = { ...spec, mark: { type: "icon", id: "brain", look: "duo" } as const, shape: "circle" as const, layout: "stacked" as const, colors: { primary: "#138f93", accent: "#138f90", text: "#111111", bg: "#ffffff" } };
    expect(renderSymbol(s, kit).items).toHaveLength(2);
  });
  it("não quebra com símbolo que não existe", () => finite(toSvg(renderLogo({ ...spec, mark: { type: "icon", id: "nao-existe", look: "duo" } }, kit))));
  it("faz todas as aplicações", () => { for (const k of APP_KINDS) finite(toSvg(renderApp(k, spec, kit))); });
  it("em uma cor usa só uma cor", () => { for (const layout of LAYOUTS) for (const [v, c] of [["black", "#000000"], ["white", "#ffffff"]] as const) { const cores = new Set(renderLogo({ ...spec, layout, shape: "circle" }, kit, { variant: v }).items.map((i) => i.fill.toLowerCase())); expect([...cores].filter((x) => x !== "#000000" && x !== "#ffffff"), `${layout} ${v}`).toEqual([]); expect(cores.has(c)).toBe(true); } });
  it("recusa receita inválida", () => { expect(LogoSpecSchema.safeParse({ ...spec, name: "   " }).success).toBe(false); expect(LogoSpecSchema.safeParse({ ...spec, colors: { ...spec.colors, bg: "red;}" } }).success).toBe(false); expect(LogoSpecSchema.safeParse({ ...spec, font: "comic" }).success).toBe(false); });
});
describe("propostas", () => {
  for (const p of PURPOSES) it(`${p.id}: variadas, válidas e legíveis`, () => {
    const list = propose({ ...emptyBrief(), name: "Aurora", purpose: p.id }, 12);
    expect(list).toHaveLength(12);
    expect(new Set(list.map((s) => JSON.stringify(s))).size).toBe(12);
    expect(new Set(list.map((s) => s.font)).size).toBeGreaterThanOrEqual(5);
    expect(new Set(list.map((s) => s.layout)).size).toBeGreaterThanOrEqual(3);
    for (const s of list) { expect(LogoSpecSchema.safeParse(s).success).toBe(true); expect(contrast(s.colors.text, s.colors.bg)).toBeGreaterThanOrEqual(4.5); }
  });
  it("repete o mesmo resultado e muda na rodada seguinte", () => { const b = { ...emptyBrief(), name: "Aurora" }; expect(propose(b)).toEqual(propose(b)); expect(propose(b, 12, 1)).not.toEqual(propose(b)); });
  it("futebol não ganha bola de basquete", () => { const icons = matchIcons("time de futebol de várzea", 5); expect(icons).toContain("soccer-ball"); expect(icons).not.toContain("basketball"); });
});
describe("entrevista", () => {
  it("sempre termina, para qualquer resposta às comparações", () => {
    for (const pick of ["a", "b", "ambas", "nenhuma"] as const) {
      let a: Answers = {}, n = 0;
      for (let q = nextQuestion(a); q; q = nextQuestion(a)) {
        expect(++n).toBeLessThan(20);
        if (q === "duel") { const [x, y] = nextDuel(a); expect(x).not.toBe(y); a = { ...a, duels: [...(a.duels ?? []), { a: x, b: y, pick }] }; }
        else a = { ...a, [q]: { about: "", purpose: "loja", name: "Aurora", tagline: "", feel: [], bother: "serio", tie: "tanto-faz", symbol: "tanto-faz", colors: [] }[q] };
      }
      expect(progress(a)).toBe(1);
      expect(propose(toBrief(a), 12)).toHaveLength(12);
    }
  });
  it("não pergunta o que já foi contado", () => {
    const a = understand("Vendo bolos caseiros, a loja se chama Doce Jasmim e quero algo delicado em rosa");
    expect(a).toMatchObject({ name: "Doce Jasmim", purpose: "comida" });
    expect(a.colors).toContain("rosa"); expect(a.feel).toContain("sofisticacao");
    expect(nextQuestion(a)).toBe("tagline");
  });
  it("acha o nome nos jeitos comuns de falar", () => {
    for (const [t, n] of [["faço brigadeiro em casa, chama Doce Afeto, queria algo delicado", "Doce Afeto"], ["sou dentista e quero um logo azul, chama Sorriso Leve", "Sorriso Leve"], ["meu canal vai se chamar Modo Turbo", "Modo Turbo"], ["é uma loja de roupa e chama Lua Nova", "Lua Nova"], ["o nome é Casa Ipê", "Casa Ipê"], ["um podcast com o nome de Sem Filtro", "Sem Filtro"]]) expect(understand(t).name, t).toBe(n);
    expect(understand("quero uma chama de fogo no logo").name).toBeUndefined();
  });
  it("não inventa quando não entende", () => { const a = understand("blá"); expect(a.name).toBeUndefined(); expect(a.purpose).toBeUndefined(); expect(nextQuestion(a)).toBe("purpose"); });
});
describe("achar o nome no texto", () => {
  it("não confunde pedido com nome", () => {
    for (const t of ["abri uma lanchonete e quero chamar atenção", "tenho uma barbearia, algo para chamar a atenção dos clientes", "quero um logo que chama atenção na rua", "preciso chamar mais clientes", "quero chamar os clientes", "nome é difícil de escolher", "me ajuda com nome e cores", "minha pizzaria se chama 🍕🍕"]) expect(understand(t).name, t).toBeUndefined();
  });
  it("continua achando o nome de verdade", () => {
    for (const [t, n] of [["vai chamar Doce Afeto", "Doce Afeto"], ["quero chamar de Lua Nova", "Lua Nova"], ["brigadeiro, chama Doce Afeto", "Doce Afeto"], ["uma loja chamada Gente Fina", "Gente Fina"], ["loja chamada Atenção Total", "Atenção Total"], ["quero chamar de Atenção Total", "Atenção Total"], ["a loja se chama Lua", "Lua"], ["a lanchonete chama Mais Sabor", undefined], ["lanchonete, chama Mais Sabor", "Mais Sabor"], ["quero chamar atenção, chama Barba Boa", "Barba Boa"], ["o nome e Doce Afeto", "Doce Afeto"], ["o nome é Lume", "Lume"]] as const) expect(understand(t).name, t).toBe(n);
  });
  it("frases do dia a dia", () => {
    const certo: [string, string | undefined][] = [["quero o nome em dourado", undefined], ["quero o nome em cima do desenho", undefined], ["quero o nome escrito em azul", undefined], ["logo com o nome em dourado", undefined], ["com o nome bem grande", undefined], ["o nome é curto", undefined], ["o nome é curto, chama Barba Boa", "Barba Boa"],
      ["minha cafeteria se chama Café com Prosa", "Café com Prosa"], ['a loja chama-se "Café com Prosa"', "Café com Prosa"], ["restaurante chamado 'Sabor no Ponto'", "Sabor no Ponto"], ["restaurante chamado Sabor no Ponto", undefined], ["loja chamada Doce Jasmim em Recife", undefined], ["minha loja se chama café com prosa", undefined],
      ["um projeto chamado de Mãos da Vila", "Mãos da Vila"], ["a loja se chama D'Ávila Joias", "D'Ávila Joias"], ["o nome da loja é Bela Rosa", "Bela Rosa"], ["o nome do meu canal é Papo Reto", "Papo Reto"], ["Nome: Bela Rosa", "Bela Rosa"], ["o nome é Grande Família", "Grande Família"], ["com o nome Bela Rosa", "Bela Rosa"], ["com o nome de bela rosa", "bela rosa"],
      ["padaria chamada Pão Quente com cores fortes", "Pão Quente"], ["se chama Pão Quente para vender na feira", "Pão Quente"], ["se chama doce afeto e quero rosa", "doce afeto"], ["MINHA LOJA SE CHAMA DOCE AFETO E QUERO ROSA", "DOCE AFETO"], ["quero nome e cores", undefined], ["nome da loja e slogan", undefined],
      // A frase continua depois do nome.
      ["minha loja se chama Bela Flor e vende roupas femininas", "Bela Flor"], ["a empresa se chama Transportes Silva e faz frete", "Transportes Silva"], ["pizzaria chamada Bella Napoli mas quero mudar o logo", "Bella Napoli"], ["pizzaria chamada Bella Napoli há 10 anos", "Bella Napoli"], ["o nome é Studio 54 e o slogan é corte e estilo", "Studio 54"], ["o nome do canal é Papo Reto e a gente fala de futebol", "Papo Reto"], ["podcast chamado Sem Filtro sobre futebol", "Sem Filtro"], ["bar chamado Boteco do Zé que fica no centro", "Boteco do Zé"], ["MINHA LOJA SE CHAMA BELA FLOR E VENDE ROUPAS", "BELA FLOR"], ["minha loja se chama bela flor e vende roupas", "bela flor"],
      ["peça chamada Bela e a Fera", "Bela e a Fera"], ["loja chamada Café sobre Rodas", "Café sobre Rodas"], ["dupla chamada Eu e Ela", "Eu e Ela"], ["loja chamada Pão e Vinho", "Pão e Vinho"], ["ateliê chamado Corte e Costura da Rita", "Corte e Costura da Rita"], ["minha loja se chama Vende Tudo", "Vende Tudo"], ["a loja se chama A Casa do Pão", "A Casa do Pão"],
      // Quem se apresenta não está dando o nome do logo.
      ["Oi, meu nome é Juliana e tenho uma confeitaria chamada Doce Encanto", "Doce Encanto"], ["meu nome é Marcos, tenho uma oficina chamada Auto Center Marcos", "Auto Center Marcos"], ["Olá, meu nome é Pedro. Quero um logo para minha barbearia", undefined], ["meu nome é Ana Paula e sou manicure", undefined], ["com meu nome: Ana Souza", "Ana Souza"],
      // Chamar gente, chama de fogo, estilo entre aspas e nome que ainda não existe.
      ["uma loja moderna pra chamar público jovem", undefined], ["preciso chamar as mulheres da região", undefined], ["algo que chama o olhar de quem passa", undefined], ["app para chamar motorista", undefined], ["QUERO UM LOGO PRA CHAMAR O PUBLICO JOVEM", undefined], ["logo de churrascaria, chama e brasa", undefined], ["não sei como vai se chamar a loja", undefined], ["o nome vai ser decidido depois", undefined], ["o nome é ainda uma dúvida", undefined], ["o nome é o destaque do logo", undefined],
      ['quero algo "clean" para minha loja', undefined], ['estilo "vintage", loja "Doce Afeto"', "Doce Afeto"], ["faço bolos, chama doce afeto", "doce afeto"], ["vai chamar doce afeto", "doce afeto"], ["quero chamar 'doce afeto'", "doce afeto"]];
    for (const [t, n] of certo) expect(understand(t).name, t).toBe(n);
  });
  it("o lugar da festa não vira o ramo", () => {
    for (const [t, p] of [["festa junina na fazenda", "evento"], ["encontro da família Souza na fazenda", "pessoal"], ["retiro da igreja no sítio", "igreja"], ["salão de festas infantis", "evento"], ["salão de beleza da Ana", "beleza"], ["salão, penteado para festa", "beleza"], ["gado e sementes para a fazenda", "loja"], ["salão para festas", "evento"], ["aluguel de salão pra eventos", "evento"], ["salão para casamentos", "evento"], ["salão de cabeleireiro para eventos", "beleza"], ["festa caipira da escola", "evento"], ["comida caipira", "comida"]]) expect(understand(t).purpose, t).toBe(p);
    expect(tagIdeas("loja", "hotel fazenda")[0]).toBe("pousada"); expect(tagIdeas("loja", "chalé na fazenda")[0]).toBe("pousada"); expect(understand("vendo ovo caipira do sítio").purpose).toBe("comida"); expect(tagIdeas("comida", "frango caipira do sítio")[0]).toBe("ovos caipiras");
  });
  it("nome só com emoji não pula a pergunta do nome", () => { expect(nextQuestion({ about: "", purpose: "comida", name: "🎂🎂" })).toBe("name"); });
  it("casamento na fazenda é casamento", () => {
    for (const t of ["logo para o casamento da Bia e do Caio na fazenda", "casamento no sítio", "bodas de ouro na fazenda"]) { const r = understand(t); expect(r.purpose, t).toBe("casal"); expect(r.icons ?? [], t).not.toEqual(expect.arrayContaining(["tractor"])); expect(r.icons ?? [], t).not.toContain("farm"); }
    expect(understand("agropecuária e produtos da fazenda").purpose).toBe("loja");
  });
});
describe("pedidos em português", () => {
  it("muda só o que foi pedido", () => { const r = adjust(spec, "símbolo maior"); expect(r.did).toHaveLength(1); expect({ ...r.spec, markScale: spec.markScale }).toEqual(spec); });
  it("os atalhos da tela funcionam", () => { for (const t of ["Menos chamativo", "Símbolo maior", "Letra arredondada", "Letra mais fina", "Fundo escuro", "Montar como selo", "Mais espaço"]) { const r = adjust({ ...spec, colors: { primary: "#c02050", accent: "#ff9900", text: "#222222", bg: "#ffffff" }, layout: "horizontal" }, t); expect(r.did.length, t).toBeGreaterThan(0); expect(LogoSpecSchema.safeParse(r.spec).success, t).toBe(true); } });
  it("troca o símbolo pelo objeto pedido e avisa quando não tem", () => {
    const r = adjust(spec, "coloca uma tesoura, fundo escuro e símbolo maior"); expect(r.spec.mark).toMatchObject({ type: "icon", id: "scissors" }); expect(r.did).toHaveLength(3);
    for (const [t, id] of [["quero um cachorro", "dog"], ["bota uma coroa", "crown"], ["troca o símbolo por um cérebro", "brain"], ["com uma caneca", "beer-stein"], ["usa um pincel", "paint-brush"]]) expect(["crown", "crown-simple", id], t).toContain((adjust(spec, t).spec.mark as { id: string }).id);
    expect(adjust(spec, "coloca um ornitorrinco").missed).toBe("ornitorrinco"); expect(adjust(spec, "quero o símbolo maior").missed).toBeUndefined();
  });
  it("avisa quando não entende", () => expect(adjust(spec, "xpto").did).toEqual([]));
});
describe("nichos", () => {
  it("todo símbolo de nicho e de finalidade existe no acervo", () => { for (const x of [...NICHES, ...PURPOSES]) for (const i of x.icons) expect(kit.icons[i], i).toBeTruthy(); });
  it("cada negócio recebe símbolo do próprio ramo", () => {
    for (const [texto, ramo, fora] of [["barbearia Navalha Fina, cara de antigo", "scissors", ["high-heel", "dress", "flower-lotus", "butterfly"]], ["sou advogada", "scales", ["camera", "palette", "code"]], ["dentista infantil", "tooth", ["barbell", "brain"]]] as const) {
      const a = understand(texto), ids = propose({ ...toBrief({ ...a, name: a.name ?? "Aurora" }), about: texto }, 12).flatMap((s) => (s.mark.type === "icon" ? [s.mark.id] : []));
      expect(ids, texto).toContain(ramo); for (const f of fora) expect(ids, texto).not.toContain(f);
    }
  });
  it("palavra de outro ramo não troca o símbolo", () => {
    const de = (name: string, purpose: string, tagline: string) => propose({ ...emptyBrief(), name, tagline, purpose }, 12).flatMap((s) => (s.mark.type === "icon" ? [s.mark.id] : []));
    for (const x of ["engine", "wrench", "van", "car"]) expect(de("Oficina do Saber", "escola", "reforço escolar")).not.toContain(x);
    expect(de("Oficina do João", "loja", "")).toContain("engine");
    expect(de("Comunidade Farol", "igreja", "fé e acolhimento")).not.toContain("quotes");
    expect(matchIcons("sou advogada", 3)).toContain("scales"); expect(matchIcons("psicóloga infantil", 5)).toContain("brain");
  });
  it("palavra curta não casa por engano", () => { expect(nicheOf("quero algo barato")).toBeUndefined(); expect(nicheOf("canela e cia")).toBeUndefined(); expect(nicheOf("um bar na esquina")?.icons).toContain("beer-stein"); });
});

describe("teste do logo", () => {
  const nomes: [string, string][] = [["Bia & Caio", "15 de agosto"], ["Ferragens do Zeca", "tudo para sua obra"], ["Contaí", ""], ["Unidos da Pracinha", "futebol de várzea do bairro novo"], ["Rosa", "flores"]];
  it("nenhuma proposta nasce com defeito", () => {
    const ruins: string[] = [];
    let total = 0, passaram = 0;
    for (const p of PURPOSES) for (const [name, tagline] of nomes) for (const s of propose({ ...emptyBrief(), name, tagline, purpose: p.id }, 12)) for (const c of testar(s, kit)) {
      total++; if (c.nota === "ok") passaram++;
      if (c.nota === "problema" || c.id === "cartao" && c.nota !== "ok") ruins.push(`${p.id} ${name} ${s.layout} ${c.id}: ${c.texto}`);
    }
    expect(ruins).toEqual([]);
    expect(passaram / total).toBeGreaterThan(0.95);
  }, 60_000);
  it("todo conserto oferecido resolve de verdade", () => {
    let n = 0;
    for (const base of propose({ ...emptyBrief(), name: "Associação dos Moradores da Vila", tagline: "juntos por um bairro melhor para todos nós", purpose: "ong" }, 12))
      for (const s of [base, { ...base, tracking: 0.3, colors: { ...base.colors, primary: "#ffe9a8", text: "#dddddd", bg: "#ffffff" } }, { ...base, mark: { type: "monogram", text: "C" } as const, shape: "circle" as const, layout: "stacked" as const }])
        for (const c of testar(s, kit)) if (c.conserto) { n++; expect(testar(c.conserto.spec, kit).find((x) => x.id === c.id)?.nota ?? "ok", `${s.layout} ${c.id} ${c.conserto.rotulo}`).toBe("ok"); expect(LogoSpecSchema.safeParse(c.conserto.spec).success).toBe(true); }
    expect(n).toBeGreaterThan(10);
  }, 60_000);
  it("avisa quando some no fundo e corrige", () => { const s = { ...spec, layout: "stacked" as const, colors: { primary: "#f4f4f4", accent: "#eeeeee", text: "#eeeeee", bg: "#ffffff" } }; expect(some(s)).toEqual(["o nome", "a cor principal"]); expect(some(corrigirCores(s))).toEqual([]); });
  it("vê quando só a cor dos detalhes some, na forma abstrata", () => { const s = { ...spec, layout: "horizontal" as const, shape: "none" as const, mark: { type: "geo", kind: "elos", seed: 1 } as LogoSpec["mark"], colors: { primary: "#0b3d2e", accent: "#fafafa", text: "#0b3d2e", bg: "#ffffff" } }; expect(some(s)).toEqual(["a cor dos detalhes"]); expect(some(corrigirCores(s))).toEqual([]); expect(some({ ...s, mark: { type: "icon", id: "heart", look: "duo" } as LogoSpec["mark"] })).toEqual([]); });
  it("nenhum conserto cria outro problema nem promete símbolo que não existe", () => {
    let n = 0;
    for (const name of ["Contaí", "Pipa", "Clínica Veterinária Amigo Fiel"]) for (const p of PURPOSES) for (const s of propose({ ...emptyBrief(), name, tagline: "desde sempre com você", purpose: p.id }, 12)) for (const c of testar(s, kit)) {
      const lido = c.texto.match(/com ([\d,]+) mm.*?(?:Abaixo de|pelo menos) ([\d,]+) mm/); if (lido) expect(lido[1], c.texto).not.toBe(lido[2]);
      if (!c.conserto) continue; n++;
      expect(testar(c.conserto.spec, kit).some((x) => x.id === "registro"), `${name} ${p.id}`).toBe(false);
      if (/símbolo/.test(c.conserto.rotulo)) expect(s.mark.type).not.toBe("none");
    }
    expect(n).toBeGreaterThan(5);
  }, 60_000);
  it("ícone de site sem símbolo não vira ©", () => { const f = (shape: LogoSpec["shape"]) => JSON.stringify(renderSymbol({ ...spec, name: "Contaí", layout: "wordmark", mark: { type: "none" }, shape }, kit).items); expect(f("ring")).toBe(f("squircle")); expect(f("circle")).toBe(f("squircle")); });
  it("no papel branco do adesivo e da assinatura nada some", () => {
    const s: LogoSpec = { ...spec, layout: "horizontal", shape: "none", mark: { type: "icon", id: "heart", look: "fill" }, colors: { primary: "#ffffff", accent: "#ffffff", text: "#1a1a1a", bg: "#ff69b4" } };
    for (const k of ["adesivo", "assinatura"] as const) expect(renderApp(k, s, kit).items.filter((i) => i.fill && i.fill !== "#ffffff" && i.fill !== "#d5d8de" && contrast(i.fill, "#ffffff") >= 1.75).length, k).toBeGreaterThan(2);
  });
  it("no adesivo, cor clara vira a mesma cor mais forte, nunca cinza", () => {
    const cinza = (h: string) => hexToOklch(h).c < 0.03, base = { ...spec, mark: { type: "icon", id: "cake", look: "duo" } as LogoSpec["mark"] };
    for (const bg of ["#ffffff", "#ff69b4"]) for (const p of ["#ffc0cb", "#ffe100", "#cfe6f5", "#ffffff"]) for (const layout of ["badge", "block", "horizontal", "stacked"] as const) for (const k of ["adesivo", "assinatura"] as const) {
      if (bg === "#ffffff" && p === "#ffffff") continue;
      const s: LogoSpec = { ...base, layout, shape: layout === "badge" ? "circle" : "none", tagline: "", colors: { primary: p, accent: "#7a1f3d", text: bg === "#ffffff" ? "#1a1a1a" : "#ffffff", bg } };
      const fora = new Set(["#ffffff", "#d5d8de", "#5a606b", "#1a1a1a"]);
      for (const i of renderApp(k, s, kit).items) if (i.fill && !fora.has(i.fill) && contrast(i.fill, "#000000") < 17) expect(cinza(i.fill), `${k} ${layout} ${p} em ${bg}: ${i.fill}`).toBe(false);
    }
  });
  it("uma letra em círculo não vira sinal de copyright", () => {
    expect(pareceRegistro("C", "circle")).toBe(true); expect(pareceRegistro("C", "squircle")).toBe(false);
    for (const name of ["Contaí", "Rosa", "Pipa"]) for (const p of PURPOSES) for (const s of propose({ ...emptyBrief(), name, purpose: p.id }, 12)) expect(testar(s, kit).some((c) => c.id === "registro")).toBe(false);
  });
  it("largura mínima cresce com a frase longa", () => { const curto = tamanhoMinimo({ ...spec, tagline: "" }, kit), longo = tamanhoMinimo({ ...spec, tagline: "bolos e doces finos para a sua festa" }, kit); expect(curto.semFrase).toBeNull(); expect(longo.mm).toBeGreaterThan(curto.mm); expect(longo.semFrase!.mm).toBeLessThan(longo.mm); });
  it("a frase cabe no selo e no cartão", () => { for (const s of propose({ ...emptyBrief(), name: "Ação Única", tagline: "saúde e bem-estar", purpose: "saude" }, 12)) { const r = renderLogo({ ...s, layout: "badge", shape: "circle" }, kit, { pad: 0 }), b = boxOf(r.items); expect(Math.abs(b.w - b.h)).toBeLessThan(2); } expect(CARTAO.minimo).toBeGreaterThan(1); });
});
describe("iniciais", () => {
  it("pula a palavra genérica e evita sigla feia", () => { expect(initials("Studio Aline Prado")).toBe("AP"); expect(initials("Clínica Respirar")).toBe("CR"); expect(initials("Festa da Rua 7")).toBe("FR"); expect(initials("Casa União")).not.toBe("CU"); expect(initials("Contaí")).toBe("C"); });
});
describe("ramos", () => {
  it("reconhece os negócios mais comuns", () => {
    const sem = ["barbearia", "salão de beleza", "manicure", "padaria", "confeitaria", "pizzaria", "hamburgueria", "açaí", "marmita", "churrascaria", "cafeteria", "pet shop", "banho e tosa", "veterinária", "dentista", "psicóloga", "nutricionista", "fisioterapia", "academia", "personal trainer", "advocacia", "contabilidade", "imobiliária", "engenharia civil", "arquitetura", "eletricista", "encanador", "marcenaria", "serralheria", "oficina mecânica", "lava jato", "autoescola", "transportadora", "floricultura", "papelaria", "ótica", "joalheria", "loja de roupas", "costureira", "fotógrafo", "gráfica", "aula de inglês", "creche", "podcast", "energia solar"].filter((t) => !nicheOf(t));
    expect(sem).toEqual([]);
  });
  it("a frase sugerida não puxa o símbolo para outro ramo", () => { const erros = PURPOSES.flatMap((p) => p.tags.flatMap((t) => { const n = nicheOf(pista({ name: "Aurora", tagline: t, purpose: p.id }), p.id); return n && n.purpose !== p.id && !["loja", "profissional"].includes(p.id) ? [`${p.id}: ${t} → ${n.tags[0]}`] : []; })); expect(erros).toEqual([]); });
  it("opções só com o nome são diferentes entre si", () => { const so = propose({ ...emptyBrief(), name: "Aurora", purpose: "beleza" }, 24).filter((s) => s.mark.type === "none"); expect(so.length).toBeGreaterThan(1); expect(new Set(so.map((s) => `${s.font}|${s.layout}|${s.detail}|${s.colors.primary}`)).size).toBe(so.length); });
});
