import { adjust, type Change } from "./adjust";
import iconTags from "./icon-tags.json";
import { HUES } from "./purposes";
import { limpa } from "./text";
import { LAYOUTS, type LogoSpec } from "./types";

/** Tudo que a IA pode pedir no editor: [assunto, frase]. A frase é uma que `adjust` já entende, com as mesmas conferências
 *  de leitura e contraste. A IA escolhe da lista; quem muda o logo são as regras. */
export const ORDENS = {
  "simbolo-maior": ["tamanho", "símbolo maior"], "simbolo-menor": ["tamanho", "símbolo menor"], "nome-maior": ["tamanho", "nome maior"], "nome-menor": ["tamanho", "nome menor"],
  "sem-simbolo": ["simbolo", "sem símbolo"], iniciais: ["simbolo", "usar as iniciais"], "forma-abstrata": ["simbolo", "forma abstrata"],
  "sem-frase": ["frase", "sem frase"], "mais-espaco": ["espaco", "mais espaço"], "menos-espaco": ["espaco", "menos espaço"],
  maiusculas: ["caixa", "tudo em maiúsculas"], minusculas: ["caixa", "tudo em minúsculas"],
  moderno: ["letra", "mais moderno"], classico: ["letra", "mais clássico"], elegante: ["letra", "mais elegante"], divertido: ["letra", "mais divertido"], marcante: ["letra", "mais marcante"], artesanal: ["letra", "mais artesanal"], tecnologico: ["letra", "mais tecnológico"],
  "letra-fina": ["letra", "letra mais fina"], "letra-grossa": ["letra", "letra mais grossa"], "letra-redonda": ["letra", "letra arredondada"], "letra-cursiva": ["letra", "letra cursiva"],
  "simbolo-ao-lado": ["posicao", "símbolo ao lado"], "simbolo-em-cima": ["posicao", "símbolo em cima"],
  selo: ["forma", "montar como selo"], escudo: ["forma", "num escudo"], circulo: ["forma", "num círculo"], quadrado: ["forma", "num quadrado"], hexagono: ["forma", "num hexágono"], "sem-forma": ["forma", "sem forma"],
  "fundo-escuro": ["fundo", "fundo escuro"], "fundo-claro": ["fundo", "fundo claro"], "fundo-branco": ["fundo", "fundo branco"], "inverter-cores": ["fundo", "inverter as cores"], "preto-e-branco": ["fundo", "preto e branco"],
  "cores-suaves": ["vivacidade", "menos chamativo"], "cores-vivas": ["vivacidade", "mais vibrante"], "cores-escuras": ["claridade", "cores mais escuras"], "cores-claras": ["claridade", "cores mais claras"],
} as const satisfies Record<string, readonly [string, string]>;
export type OrdemId = keyof typeof ORDENS;
export const ONDE = ["logo", "letra", "simbolo", "fundo"] as const;
const NO: Record<(typeof ONDE)[number], string> = { logo: "cor", letra: "letra", simbolo: "símbolo", fundo: "fundo" };

export type Ordem = { mudancas: OrdemId[]; pintar: { onde: (typeof ONDE)[number]; cor: string }[]; tirar: string[]; desenho: string | null; nome: string | null; frase: string | null };
export const temOrdem = (o: Ordem) => o.mudancas.length + o.pintar.length + o.tirar.length > 0 || !!(o.desenho || o.nome || o.frase);
/** O desenho existe no acervo. `in` acharia também "constructor". */
export const temDesenho = (id: string) => Object.hasOwn(iconTags, id);

/** O mesmo que `adjust` diz. O nome do desenho não entra: "pus chave" não diz se é de fenda ou de porta, e a pessoa está vendo. */
export const TROCOU = "troquei o símbolo";
const iguais = (a: LogoSpec, b: LogoSpec) => JSON.stringify(a) === JSON.stringify(b);
export const JA_ASSIM = "O logo já está assim. O que mais você quer mudar?";
/** Diz que fez só se dá para ver. Mudar a cor de um símbolo que o formato esconde é não fazer nada. Nome e frase valem sempre:
 *  num logo em maiúsculas, corrigir "jasmim" para "Jasmim" não aparece, mas é o nome certo que tem que ficar salvo. */
export const conferir = (antes: LogoSpec, r: Change, igual = iguais): Change => (!r.did.length || r.spec.name !== antes.name || r.spec.tagline !== antes.tagline || !igual(r.spec, antes) ? r
  : { ...r, spec: antes, did: [], aviso: r.aviso ?? (LAYOUTS.every((layout) => igual({ ...r.spec, layout }, { ...antes, layout })) ? JA_ASSIM : "Neste formato do logo isso não aparece. Toque em Outro formato e peça de novo.") });
/** Cumpre as ordens uma por uma e diz o que mudou de verdade. `igual` compara o que se vê: nem toda mudança na receita aparece. */
export function cumprir(spec: LogoSpec, o: Ordem, igual = iguais): { spec: LogoSpec; did: string[]; aviso?: string } {
  let s = structuredClone(spec), aviso: string | undefined;
  const did: string[] = [], cor = (id: string) => HUES.find((h) => h.id === id)!.label.toLocaleLowerCase("pt-BR");
  if (o.nome && limpa(o.nome) && o.nome !== s.name) { s.name = o.nome.slice(0, 40).trim(); did.push("mudei o nome"); }
  if (o.frase && limpa(o.frase) && o.frase !== s.tagline) { s.tagline = o.frase.slice(0, 60).trim(); did.push("mudei a frase"); }
  if (o.desenho && temDesenho(o.desenho) && !(s.mark.type === "icon" && s.mark.id === o.desenho)) {
    s.mark = { type: "icon", id: o.desenho, look: s.mark.type === "icon" ? s.mark.look : "fill" }; if (s.layout === "wordmark") s.layout = "horizontal";
    did.push(TROCOU);
  }
  // Uma ordem por assunto: "mais fina" e "mais grossa" juntas dariam uma terceira coisa.
  const vistos = new Set<string>(o.desenho ? ["simbolo"] : []), ordens = o.mudancas.filter((m) => { const a = ORDENS[m][0]; return !vistos.has(a) && !!vistos.add(a); });
  const ehTom = (m: OrdemId) => ["vivacidade", "claridade"].includes(ORDENS[m][0]), de = (onde: string) => [...new Set(o.pintar.filter((p) => p.onde === onde).map((p) => p.cor))];
  // Cada passo refaz o contraste em cima do anterior. Por isso o fundo vem antes das cores que ficam sobre ele, e o tom vem no fim.
  const cores = (["fundo", "logo", "letra", "simbolo"] as const).flatMap((onde) => { const cs = de(onde).slice(0, onde === "logo" ? 2 : 1); return cs.length ? [`${NO[onde]} ${cs.map(cor).join(" e ")}`] : []; });
  const fora = o.tirar.filter((c) => !o.pintar.some((p) => p.cor === c));
  for (const f of [...ordens.filter((m) => !ehTom(m)).map((m) => ORDENS[m][1]), ...cores, ...(fora.length ? [`sem ${fora.map(cor).join(" e ")}`] : []), ...ordens.filter(ehTom).map((m) => ORDENS[m][1])]) {
    const r = conferir(s, adjust(s, f), igual); if (r.did.length) { s = r.spec; did.push(...r.did); } else aviso ??= r.aviso;
  }
  return { spec: s, did: [...new Set(did)], ...(aviso ? { aviso } : {}) };
}
