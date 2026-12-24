import { contrast, daltonico, ensureContrast } from "./color";
import type { Kit } from "./kit";
import { CARTAO, renderLogo } from "./logo";
import { initials, pareceRegistro, solid } from "./marks";
import type { LogoSpec } from "./types";

/** Teste do logo: mede o desenho pronto nos tamanhos em que ele vai ser usado. Nada aqui é opinião sobre beleza. */
export type Nota = "ok" | "cuidado" | "problema";
export type Checagem = { id: "cores" | "daltonismo" | "cartao" | "celular" | "placa" | "bordado" | "registro"; titulo: string; nota: Nota; texto: string; conserto?: { rotulo: string; spec: LogoSpec } };

/** Contraste mínimo: letra pequena, letra grande e símbolo. */
export const LETRA = 4.5;
const SIMBOLO = 1.8;
const TELA = { w: 160, h: 56, minimo: 8 }, PLACA = { w: 200, h: 100, minimo: 10 }, BORDADO = { w: 90, h: 60, nome: 5, frase: 4 };
/** Regra comum de sinalização: 1 cm de letra se lê bem a cerca de 1,2 m. */
const METROS_POR_CM = 1.2;

type Medida = { w: number; h: number; nome: number; frase: number };
const medir = (spec: LogoSpec, kit: Kit): Medida => {
  const s = renderLogo(spec, kit, { pad: 0 }), menor = (p: "nome" | "frase") => Math.min(...s.items.filter((i) => i.parte === p && i.cap).map((i) => i.cap!));
  return { w: s.w, h: s.h, nome: menor("nome"), frase: menor("frase") };
};
const escala = (m: Medida, c: { w: number; h: number }) => Math.min(c.w / m.w, c.h / m.h);
const num = (v: number, casas = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: casas });
/** Reprovado por pouco não pode aparecer igual ao mínimo: "1,4 mm. Abaixo de 1,4 mm..." */
const falta = (v: number) => num(Math.floor(v * 10) / 10);

/** O nome vai escrito sobre a própria cor na placa e no selo cheio; nos outros, sobre o fundo. */
export const sobreCor = (s: LogoSpec) => s.layout === "block" || (s.layout === "badge" && solid(s.shape));
/** As letras são claras e ficam soltas no papel: impresso em folha branca, o nome desaparece. */
export const somePapel = (s: LogoSpec) => !sobreCor(s) && contrast(s.colors.text, "#ffffff") < 1.8;
/** Formas abstratas usam a cor dos detalhes direto no fundo. No desenho comum ela só preenche por dentro do contorno. */
const detalheNoFundo = (s: LogoSpec) => s.mark.type === "geo" && s.layout !== "wordmark" && s.layout !== "block" && !solid(s.shape);
/** As letras do símbolo, quando sozinhas num círculo parecem ©, ® ou ℗. */
const letraNoCirculo = (s: LogoSpec) => { const l = s.mark.type === "monogram" ? s.mark.text || initials(s.name) : ""; return l && !["badge", "block", "wordmark"].includes(s.layout) && pareceRegistro(l, s.shape) ? l.toUpperCase() : ""; };
/** O que some no fundo escolhido, em palavras. Vazio quando está tudo certo. */
export function some(spec: LogoSpec): string[] {
  const c = spec.colors;
  return [!sobreCor(spec) && contrast(c.text, c.bg) < LETRA && "o nome", contrast(c.primary, c.bg) < (c.primary === c.text && !sobreCor(spec) ? LETRA : SIMBOLO) && "a cor principal", detalheNoFundo(spec) && contrast(c.accent, c.bg) < SIMBOLO && "a cor dos detalhes"].filter(Boolean) as string[];
}
/** "O nome e a cor principal somem neste fundo." Vazio quando tudo aparece. */
export const avisoDeCor = (somem: string[]) => (somem.length ? `${somem.join(", ").replace(/, ([^,]*)$/, " e $1").replace(/^./, (l) => l.toUpperCase())} ${somem.length > 1 ? "somem" : "some"} neste fundo.` : "");
export function corrigirCores(spec: LogoSpec): LogoSpec {
  const c = spec.colors;
  return { ...spec, colors: { ...c, text: ensureContrast(c.text, c.bg, LETRA + 0.1), primary: ensureContrast(c.primary, c.bg, c.primary === c.text ? LETRA + 0.1 : 3), ...(detalheNoFundo(spec) ? { accent: ensureContrast(c.accent, c.bg, 3) } : {}) } };
}
const vistoComo = (s: LogoSpec, t: "vermelho" | "verde"): LogoSpec => ({ ...s, colors: { primary: daltonico(s.colors.primary, t), accent: daltonico(s.colors.accent, t), text: daltonico(s.colors.text, t), bg: daltonico(s.colors.bg, t) } });
export const daltonicos = (s: LogoSpec) => vistoComo(s, "verde");
const distingue = (s: LogoSpec) => (["vermelho", "verde"] as const).every((t) => { const c = vistoComo(s, t).colors; return contrast(c.primary, c.bg) >= 1.6 && (sobreCor(s) || contrast(c.text, c.bg) >= 3); });

const notas = {
  cores: (s: LogoSpec) => !some(s).length,
  daltonismo: distingue,
  cartao: (_: LogoSpec, m: Medida) => Math.min(m.nome, m.frase) * escala(m, CARTAO) >= CARTAO.minimo - 0.02,
  celular: (_: LogoSpec, m: Medida) => m.nome * escala(m, TELA) >= TELA.minimo,
  placa: (_: LogoSpec, m: Medida) => m.nome * escala(m, PLACA) * METROS_POR_CM >= PLACA.minimo,
  bordado: (_: LogoSpec, m: Medida) => m.nome * escala(m, BORDADO) >= BORDADO.nome,
  registro: (s: LogoSpec) => !letraNoCirculo(s),
};
/** Mudanças possíveis, da menos para a mais invasiva. Nenhuma troca a letra: a pessoa escolheu aquela. */
const mudancas = (s: LogoSpec): [string, Partial<LogoSpec>][] => ([
  ["Aproximar as letras", { tracking: Math.min(s.tracking, 0.02) }],
  ...(s.mark.type === "none" ? [] : [["Colocar o símbolo ao lado", { layout: "horizontal" }], ["Colocar o símbolo em cima", { layout: "stacked" }]]),
  ["Tirar a frase", { tagline: "" }],
] as [string, Partial<LogoSpec>][]).filter(([, p]) => Object.entries(p).some(([k, v]) => s[k as keyof LogoSpec] !== v));

export function testar(spec: LogoSpec, kit: Kit): Checagem[] {
  const m = medir(spec, kit), temFrase = Number.isFinite(m.frase);
  /** Primeira mudança que resolve este teste sem estragar outro que já passava. */
  const antes = (Object.keys(notas) as (keyof typeof notas)[]).filter((k) => notas[k](spec, m)), feitas: { rotulo: string; s: LogoSpec; n: Medida }[] = [], lista = mudancas(spec);
  const conserto = (id: "cartao" | "celular" | "placa" | "bordado") => {
    for (let i = 0; i < lista.length; i++) {
      // Cada mudança é desenhada uma vez só, mesmo servindo a vários testes.
      const [rotulo, p] = lista[i], s = { ...spec, ...p }, { n } = (feitas[i] ??= { rotulo, s, n: medir(s, kit) });
      if (notas[id](s, n) && antes.every((k) => notas[k](s, n))) return { rotulo, spec: s };
    }
  };
  const out: Checagem[] = [];
  const somem = some(spec);
  out.push({ id: "cores", titulo: "Aparece no fundo", nota: somem.length ? "problema" : "ok", texto: somem.length ? avisoDeCor(somem) : "O nome e o símbolo têm contraste com o fundo.", ...(somem.length ? { conserto: { rotulo: "Corrigir cores", spec: corrigirCores(spec) } } : {}) });

  const vê = distingue(spec);
  let cor: LogoSpec | undefined;
  if (!vê) for (const alvo of [3, 4.5, 6, 8]) { const c = spec.colors, s = { ...spec, colors: { ...c, primary: ensureContrast(c.primary, c.bg, alvo), text: ensureContrast(c.text, c.bg, Math.max(LETRA, alvo)) } }; if (distingue(s) && !some(s).length) { cor = s; break; } }
  out.push({ id: "daltonismo", titulo: "Para quem é daltônico", nota: vê ? "ok" : "cuidado", texto: vê ? "O desenho continua visível para quem confunde vermelho e verde." : "Quem confunde vermelho e verde quase não vê o desenho neste fundo.", ...(cor ? { conserto: { rotulo: "Reforçar as cores", spec: cor } } : {}) });

  const menor = Math.min(m.nome, m.frase) * escala(m, CARTAO), cartao = notas.cartao(spec, m);
  out.push({ id: "cartao", titulo: "No cartão de visita", nota: cartao ? "ok" : "cuidado", texto: `A menor letra fica com ${cartao ? num(menor) : falta(menor)} mm. ${cartao ? "Dá para ler no papel." : `Abaixo de ${num(CARTAO.minimo)} mm fica difícil de ler.`}`, conserto: cartao ? undefined : conserto("cartao") });

  const px = m.nome * escala(m, TELA), cel = notas.celular(spec, m);
  out.push({ id: "celular", titulo: "No topo do site, no celular", nota: cel ? "ok" : "cuidado", texto: cel ? "O nome continua legível bem pequeno." : `O nome fica com só ${num(px, 0)} pixels de altura. Nesse tamanho, use só o símbolo.`, conserto: cel ? undefined : conserto("celular") });

  const metros = m.nome * escala(m, PLACA) * METROS_POR_CM, longe = notas.placa(spec, m);
  out.push({ id: "placa", titulo: "Numa placa de 2 metros", nota: longe ? "ok" : "cuidado", texto: `O nome se lê bem a uns ${num(metros, 0)} metros.${longe ? "" : " Para a rua, é pouco."}`, conserto: longe ? undefined : conserto("placa") });

  const nomeMm = m.nome * escala(m, BORDADO), borda = notas.bordado(spec, m), fraseMm = temFrase ? m.frase * escala(m, BORDADO) : Infinity;
  out.push({ id: "bordado", titulo: "Bordado na camisa", nota: borda ? "ok" : "cuidado", texto: borda ? (fraseMm < BORDADO.frase ? "O nome borda bem. A frase fica miúda para a linha: borde sem ela." : "As letras têm tamanho para a linha.") : `As letras do nome ficam com ${falta(nomeMm)} mm. Bordadeiras pedem pelo menos ${BORDADO.nome} mm.`, conserto: borda ? undefined : conserto("bordado") });

  const letras = letraNoCirculo(spec);
  if (letras)
    out.push({ id: "registro", titulo: "Parece outro sinal", nota: "problema", texto: `A letra ${letras} dentro de um círculo parece o sinal ${{ C: "©", R: "®", P: "℗" }[letras]}.`, conserto: { rotulo: "Trocar por um quadrado", spec: { ...spec, shape: "squircle" } } });
  return out;
}

/** Menor largura em que tudo ainda se lê, no papel e na tela. Vai no guia. */
export function tamanhoMinimo(spec: LogoSpec, kit: Kit) {
  const de = (m: Medida) => { const cap = Math.min(m.nome, m.frase); return { mm: Math.max(10, Math.ceil((CARTAO.minimo / cap) * m.w)), px: Math.max(40, Math.ceil(((TELA.minimo / cap) * m.w) / 10) * 10) }; };
  const inteiro = de(medir(spec, kit));
  return { ...inteiro, semFrase: spec.tagline ? de(medir({ ...spec, tagline: "" }, kit)) : null };
}
