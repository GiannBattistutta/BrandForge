import { describe, expect, it } from "vitest";
import { adjust } from "@/engine/adjust";
import { APP_KINDS, renderApp } from "@/engine/apps";
import { contrast, ensureContrast, hexToOklch, oklch } from "@/engine/color";
import { toSvg } from "@/engine/geom";
import { nextDuel, nextQuestion, progress, toBrief, understand, type Answers } from "@/engine/interview";
import { renderLogo, renderSymbol } from "@/engine/logo";
import { emptyBrief, propose } from "@/engine/propose";
import { NICHES, nicheOf } from "@/engine/niches";
import { PURPOSES } from "@/engine/purposes";
import { matchIcons } from "@/engine/search";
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
