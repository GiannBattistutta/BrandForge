import { contrast, ensureContrast, hexToOklch, oklch } from "./color";
import { initials, pareceRegistro, rng } from "./marks";
import { BALLS, chamados, matchIcons, noSentido, palavras } from "./search";
import { NICHES, nicheOf, semErro } from "./niches";
import { lePedido } from "./pedido";
import { SCRIPT_FONTS } from "./logo";
import { HUES, purpose, PURPOSES } from "./purposes";
import { FONTS, STYLE_IDS, type LogoSpec, type StyleId } from "./types";

export type Brief = {
  name: string; tagline: string; purpose: string;
  styles: StyleId[]; colors: string[]; // ids de HUES ou #hex
  about?: string;
  icons: string[]; avoid: string[]; // "icone" | "iniciais" | "abstrato"
  symbol?: "icone" | "iniciais" | "abstrato" | "nome" | "tanto-faz";
};
export const emptyBrief = (): Brief => ({ name: "", tagline: "", purpose: "loja", styles: [], colors: [], icons: [], avoid: [] });

/** Símbolos que só se reconhecem com as linhas internas. */
const NEEDS_LINES = new Set(["brain", "unha", "dog", "shield", "chat-circle", "tire", "steering-wheel", "atom"]);
/** Desenhos abertos: pintados por dentro ou cheios, viram uma mancha. */
const ONLY_LINE = new Set(["code", "infinity", "waves", "chart-line-up", "snowflake", "fingerprint", "wind"]);
export const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261) % 9973;

const RECIPE: Record<StyleId, { shapes: LogoSpec["shape"][]; layouts: LogoSpec["layout"][]; cases: LogoSpec["letterCase"][]; looks: ("fill" | "line" | "duo")[]; tracking: number[]; details: LogoSpec["detail"][]; l: number; c: number }> = {
  limpo: { shapes: ["none", "none", "squircle", "circle"], layouts: ["horizontal", "stacked", "wordmark", "horizontal"], cases: ["original", "lower", "original"], looks: ["fill", "duo", "line"], tracking: [-0.02, 0, 0.01], details: ["none", "dot"], l: 0.52, c: 1 },
  classico: { shapes: ["circle", "ring", "shield", "none"], layouts: ["badge", "stacked", "stacked", "horizontal", "block"], cases: ["upper", "original"], looks: ["fill", "duo"], tracking: [0.02, 0.06], details: ["bars", "none"], l: 0.38, c: 0.7 },
  elegante: { shapes: ["none", "ring", "arch", "none"], layouts: ["stacked", "wordmark", "stacked", "horizontal"], cases: ["original", "upper"], looks: ["line", "line", "duo"], tracking: [0.02, 0.1], details: ["none", "bars"], l: 0.45, c: 0.55 },
  divertido: { shapes: ["circle", "scallop", "none", "squircle"], layouts: ["stacked", "horizontal", "block", "badge"], cases: ["original", "lower", "upper"], looks: ["duo", "fill"], tracking: [0, 0.01], details: ["none", "underline", "dot"], l: 0.6, c: 1.1 },
  marcante: { shapes: ["none", "shield", "hexagon", "squircle"], layouts: ["horizontal", "stacked", "block", "badge"], cases: ["upper", "original"], looks: ["fill", "fill", "duo"], tracking: [-0.01, 0.01], details: ["none", "bars"], l: 0.5, c: 1.1 },
  artesanal: { shapes: ["scallop", "ring", "none", "arch"], layouts: ["badge", "stacked", "stacked", "horizontal"], cases: ["original"], looks: ["duo", "line", "fill"], tracking: [0, 0.01], details: ["underline", "none"], l: 0.46, c: 0.75 },
  tech: { shapes: ["none", "hexagon", "squircle"], layouts: ["horizontal", "horizontal", "stacked", "wordmark"], cases: ["original", "upper", "lower"], looks: ["line", "duo", "fill"], tracking: [0, 0.04], details: ["none", "dot"], l: 0.55, c: 1.1 },
};

/** Cores que o próprio desenho pede, da mais para a menos natural. */
const agua = ["turquesa", "azul"], verde = ["verde"], fogo = ["vermelho", "laranja"], amor = ["vermelho", "rosa"], solar = ["laranja", "amarelo"];
const NATURAL: Record<string, string[]> = {
  drop: agua, waves: agua, fish: agua, sailboat: agua, "swimming-pool": agua, snowflake: agua, ondas: agua, leaf: verde, plant: verde, tree: verde, "potted-plant": verde, "tree-evergreen": verde, avocado: verde, folhas: verde,
  fire: fogo, campfire: fogo, heart: amor, sun: solar, "sun-horizon": solar, orange: ["laranja"], "orange-slice": ["laranja"], carrot: ["laranja", "verde"], cherries: ["vermelho", "rosa"],
  morango: ["vermelho", "rosa"], uva: ["roxo"], milho: ["amarelo", "laranja"], abacaxi: ["amarelo", "laranja"], abelha: ["amarelo", "laranja"], tubarao: agua, golfinho: agua, tartaruga: verde, cobra: verde, "beija-flor": ["verde", "turquesa"], tucano: ["amarelo", "laranja"], trigo: ["amarelo", "laranja"], acai: ["roxo"], cuia: verde, batom: amor,
};
/** Bicho, bebê, comida e fogo: recheados de verde ou azul, parecem estragados. */
const DE_COR_QUENTE = new Set(["fire", "campfire", "sun", "sun-horizon", "carrot", "cookie", "coffee-bean", "coffee", "bread", "pizza", "cake", "baby", "dog", "cat", "shrimp", "chef-hat", "bowl-food", "bowl-steam", "cooking-pot", "fork-knife", "hamburger", "beer-stein", "crown", "crown-simple", "trophy", "heart", "star", "orange-slice", "cherries",
  "leao", "lobo", "urso", "touro", "tigre", "raposa", "aguia", "coruja", "galo", "porco", "abelha", "unicornio", "coxinha", "pastel", "brigadeiro", "cupcake", "cachorro-quente", "espetinho", "batata-frita", "coxa-de-frango", "milho", "abacaxi", "morango", "vela", "trigo", "marmita", "tucano"]);
/** Gato, cachorro e coelho amarelos com recheio tijolo parecem machucados: em amarelo saem de uma cor só. */
const BICHO = new Set(["cat", "dog", "rabbit", "paw-print", "horse", "cow", "leao", "lobo", "urso", "touro", "tigre", "raposa", "aguia", "coruja", "galo", "porco", "elefante", "tubarao", "dinossauro", "unicornio", "tucano", "tartaruga", "cobra", "golfinho"]);
const FRIAS = new Set(["verde", "turquesa", "azul", "roxo", "lilas"]);
const pickIcon = (id: string, look: "fill" | "line" | "duo"): LogoSpec["mark"] => ({ type: "icon", id, look: ONLY_LINE.has(id) ? "line" : look === "fill" && NEEDS_LINES.has(id) ? "duo" : look });

/** Aqui a finalidade já tem desenho próprio, e o ramo achado no nome é só assunto. */
const TEM_CARA = new Set(["canal", "musica", "time", "evento", "escola"]);
/** "Mãos Dadas" pede mãos, não oração: estes só aparecem para igreja. */
const DE_FE = new Set(["hands-praying", "church", "cross"]);
/** "Coração de Mãe" é um restaurante com nome de carinho, não um exame. */
const DE_SAUDE = new Set(["heartbeat", "first-aid", "syringe", "stethoscope"]);

/** O que o texto revela do ramo. Frase pronta da nossa lista ("feito à mão") não conta: não diz o que a pessoa faz. */
export const pista = (x: { name: string; tagline: string; purpose: string; about?: string }) => `${purpose(x.purpose).tags.includes(x.tagline) ? "" : x.tagline} ${semSobrenome(x.name, x.purpose)} ${x.about ?? ""}`;

/** Sobrenomes que também são desenho. */
const SOBRENOME = /(?<!\p{L})(?:Coelho|Leão|Lobo|Pinheiro|Machado|Falcão|Gavião|Raposo|Galo|Serra|Castelo|Luz|Reis)(?!\p{L})/giu;
/** O que vem antes de um nome de loja: "Barbearia Leão", "Bar do Lobo". Qualquer outra palavra antes é nome de gente. */
const DE_NEGOCIO = new Set([...NICHES.flatMap((n) => [...n.words, ...n.tags]), ...PURPOSES.flatMap((p) => [...p.words, p.label]), ..."o a os as e do da dos das de grupo espaço cantinho super rei grande novo nova ponto auto moto clube esporte atlético distribuidora mercearia boutique studio estúdio ateliê instituto casa mundo reino toca família irmãos bar café vila rancho sítio fazenda bairro rua velho bravo".split(" ")].flatMap((w) => palavras(w)));
for (const w of ["joao", "maria", "pedro", "jose", "antonio"]) DE_NEGOCIO.delete(w); // "São João" é ramo de festa
/** "Camila Coelho" não quer um coelho no logo; "Pet Shop Coelho" quer. */
export const semSobrenome = (nome: string, uso: string) => uso === "time" || uso === "pet" ? nome : nome.replace(SOBRENOME, (w, onde: number) => { const antes = palavras(nome.slice(0, onde)).at(-1); return uso !== "profissional" && uso !== "saude" && (!antes || DE_NEGOCIO.has(antes)) ? w : ""; });

/** Claridade da cor principal contra o fundo, a partir da qual ela aparece bem. */
export const MIN_COR = 1.8;

/** `calma`: a segunda cor pinta uma área grande, então fica vizinha da primeira. */
export function palette(color: string, style: StyleId, R: () => number, dark = false, calma = false, par?: string, tom?: "claro" | "escuro"): LogoSpec["colors"] {
  const named = HUES.find((x) => x.id === color);
  const base = named ? { h: named.h, c: named.c } : hexToOklch(color);
  const r = RECIPE[style];
  const chroma = Math.max(named?.id === "laranja" && !dark ? 0.13 : 0, Math.min(0.22, base.c * r.c));
  // "Azul marinho" e "rosa bebê": o tom pedido vale no fundo claro. No escuro a cor precisa clarear de qualquer jeito.
  const light = tom && named && !dark && named.id !== "preto" ? (tom === "escuro" ? Math.min(0.34, named.l ?? 1) : named.id === "amarelo" ? 0.86 : 0.74) : named?.l ? (dark && named.l < 0.5 ? 0.62 : named.l) : named?.id === "amarelo" ? 0.8 : named?.id === "preto" ? 0.25 : Math.max(dark ? 0 : named?.min ?? 0, r.l + (R() - 0.5) * 0.08);
  const sorte = R(), quente = base.h > 5 && base.h < 100 && base.c > 0.03;
  // Vermelho com rosa vira chama cor-de-rosa e amarelo com azul vira comida azul: no recheio, cor quente fica com quente.
  const shift = calma ? (quente ? [25, 45, 35, 25] : [25, -30, 45, -40])[Math.floor(sorte * 4)] : [25, -30, 150, 180, 45][Math.floor(sorte * 5)];
  const neutral = base.c < 0.03;
  const bg = dark ? oklch(0.21, Math.min(chroma, base.h > 30 && base.h < 125 ? 0.018 : 0.045), base.h) : "#ffffff";
  // Cor exata digitada pela pessoa é respeitada; só as sugeridas são ajustadas.
  const primary = named ? ensureContrast(oklch(dark ? Math.max(named.id === "vermelho" ? 0.6 : 0.68, light) : light, dark && named.id === "vermelho" ? 0.21 : chroma, base.h), bg, named.id === "amarelo" || tom === "claro" ? MIN_COR : 3) : color;
  let ah = (base.h + shift + 360) % 360, al = dark ? 0.78 : light > 0.55 ? 0.44 : 0.72;
  // Amarelo e laranja escuros viram oliva e marrom: ficam claros ou dão lugar à cor oposta.
  if (al < 0.6 && ah > 40 && ah < 125) { if (light < 0.7) al = 0.8; else ah = (base.h + 180) % 360; }
  // A segunda cor pedida vale mais do que a que a gente inventaria. Quem só pediu preto não quer laranja.
  const seg = par === undefined ? undefined : HUES.find((x) => x.id === par);
  const accent = seg ? ensureContrast(oklch(seg.l && seg.l > 0.5 ? seg.l : seg.id === "amarelo" ? 0.8 : seg.id === "preto" ? (dark ? 0.8 : 0.25) : dark ? 0.74 : Math.max(seg.min ?? 0, 0.55), seg.c * (seg.c > 0.1 ? 0.95 : 1), seg.h), bg, MIN_COR)
    // Dourado, bege e vinho pedem vizinhos de verdade: azul e verde sorteados ao lado deles parecem engano.
    : named?.id === "vinho" ? oklch(0.72, 0.1, 82) : named?.id === "dourado" ? (dark ? oklch(0.88, 0.05, 85) : oklch(0.42, 0.07, 50)) : named?.id === "bege" ? (dark ? oklch(0.7, 0.1, 80) : oklch(0.42, 0.07, 50))
    : neutral ? (par === "" ? oklch(dark ? 0.75 : 0.62, 0.005, base.h) : oklch(0.68, 0.17, 45))
    : calma && quente && base.h > 75 && base.c > 0.12 ? oklch(dark ? 0.66 : 0.52, 0.17, 35) : oklch(al, Math.max(0.1, chroma * 0.9), ah);
  const text = dark ? "#ffffff" : R() > 0.45 && contrast(primary, bg) >= 4.5 ? primary : oklch(0.25, Math.min(0.07, chroma * 0.5), base.h);
  return { primary, accent, text, bg };
}

/** Gera propostas variadas: alterna estilo, letra, símbolo e montagem para não repetir a mesma ideia. */
export function propose(brief: Brief, count = 12, round = 0): LogoSpec[] {
  const p = purpose(brief.purpose);
  const R = rng(hash(brief.name + brief.purpose) + 101 + round * 977);
  const shuffle = <T,>(xs: readonly T[]) => [...xs].map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const lido = lePedido(brief.about ?? ""), evita = lido.semDesenho, semCor = new Set(lido.semCor);
  const dito0 = pista({ ...brief, about: lido.limpo }), n0 = nicheOf(dito0, p.id), dito = n0 || !lido.limpo ? dito0 : pista({ ...brief, about: semErro(lido.limpo) });
  const niche = n0 ?? nicheOf(dito, p.id);
  const usual = niche?.purpose === p.id && niche.styles ? niche.styles : p.styles;
  const styles = brief.styles.length ? brief.styles : usual;
  const others = usual.filter((s) => !styles.includes(s));
  // Nome de duas pessoas em "pessoal" é um casal, mesmo que ninguém diga.
  const casal = p.id === "pessoal" && !niche && /^\S+ (?:e|&) \S+$/i.test(brief.name.trim());
  const geral = casal ? purpose("casal") : p;
  // Primeiro o que a pessoa pediu, depois o ramo dela, depois o que combina com as palavras.
  const near = matchIcons(noSentido(dito, p.id), 8).filter((i) => (p.id === "igreja" || !DE_FE.has(i)) && (p.id === "saude" || !DE_SAUDE.has(i) || niche?.icons.includes(i))).slice(0, 6);
  // "Papo de Boteco" é um podcast: o copo do nome divide o lugar com o microfone.
  const ramo = !niche ? [] : niche.purpose !== p.id && TEM_CARA.has(p.id) ? niche.icons.slice(0, 3).flatMap((x, i) => [x, p.icons[i]]) : niche.icons;
  // "Barbearia Leão" quer ver um leão. Em nome de pessoa não vale: o doutor Coelho não quer um coelho na placa.
  const nome = p.id === "profissional" || p.id === "saude" ? [] : chamados(noSentido(semSobrenome(brief.name, p.id), p.id)).filter((i) => p.id === "igreja" || !DE_FE.has(i)).slice(0, 2);
  const doRamoJa = [...near.filter((i) => ramo.includes(i)), ...ramo.slice(0, 2)];
  // O time dos Lobos não quer um leão no escudo: o bicho citado é a mascote, e os outros saem.
  const mascotes = p.id === "pet" ? [] : [...lido.quer, ...chamados(`${semSobrenome(brief.name, p.id)} ${brief.about ?? ""}`)].filter((i) => BICHO.has(i));
  const intruso = (i: string) => mascotes.length > 0 && BICHO.has(i) && !mascotes.includes(i);
  const certos = [...new Set([...brief.icons, ...doRamoJa.slice(0, 1), ...nome, ...doRamoJa, ...near.filter((i) => geral.icons.includes(i)), ...near.slice(0, niche ? 2 : 6), ...ramo])].filter((i) => !evita.has(i) && !intruso(i));
  const resto = shuffle(geral.icons.filter((i) => !evita.has(i) && !intruso(i) && !certos.includes(i) && !(certos.some((w) => BALLS.has(w)) && BALLS.has(i))));
  /** Com poucos símbolos certos, eles voltam com outra cara e só um em cada três vem do repertório geral. */
  const icone = (n: number) => {
    if (!resto.length || certos.length >= 4) return certos[(n + round * 2) % certos.length];
    if (certos.every((i) => geral.icons.includes(i))) { const xs = [...certos, ...resto]; return xs[(n + round * 5) % xs.length]; }
    // Um só desenho certo se reveza com os gerais; senão a tela inteira vira o mesmo touro.
    if (certos.length === 1) return n % 2 ? resto[((n >> 1) + round * 2) % resto.length] : certos[0];
    return n % 3 === 2 ? resto[(Math.floor(n / 3) + round * 2) % resto.length] : certos[(n - Math.floor(n / 3)) % certos.length];
  };
  const perto = (hs: number[]) => hs.map((h) => HUES.reduce((a, b) => (Math.abs(b.h - h) < Math.abs(a.h - h) && b.c > 0.1 ? b : a)).id).filter((c) => !semCor.has(c));
  const doRamo = perto(niche?.hues ?? geral.hues), geralHues = perto(geral.hues);
  const colors = brief.colors.length ? brief.colors : shuffle(doRamo.length > 1 ? doRamo : [...new Set([...doRamo, ...geralHues, ...["azul", "verde"].filter((c) => !semCor.has(c))])]);
  /** Cor recusada também não entra no detalhe: tenta outra combinação. */
  const foraDaPaleta = (hex: string) => { const o = hexToOklch(hex); return o.c > 0.05 && [...semCor].some((c) => { const h = HUES.find((x) => x.id === c); return h && h.c > 0.1 && Math.abs(((o.h - h.h + 540) % 360) - 180) < 24; }); };
  const geos = shuffle(geral.geos);
  const conhece = certos.length > 0, letras = initials(brief.name);
  const fontPool = Object.fromEntries(STYLE_IDS.map((s) => [s, shuffle(FONTS.filter((f) => f.mood.includes(s)).map((f) => f.id))])) as Record<StyleId, string[]>;
  const used = new Set<string>(), recentes: string[] = [], out: LogoSpec[] = [], usedFonts = new Map<string, number>();
  const kinds: ("icone" | "iniciais" | "abstrato" | "nome")[] =
    brief.symbol && brief.symbol !== "tanto-faz"
      ? brief.symbol === "nome" ? ["nome", "nome", "iniciais"] : [brief.symbol, brief.symbol, brief.symbol, "nome"]
      // Quem não disse a profissão recebe mais letra do que desenho: um símbolo qualquer afirmaria a profissão errada.
      : p.id === "profissional" && !conhece ? ["iniciais", "nome", "icone", "iniciais", "abstrato", "nome"]
      : conhece || p.id === "pet" ? ["icone", "icone", "iniciais", "icone", "icone", "nome"]
      : p.id === "app" || p.id === "casal" || casal ? ["icone", "abstrato", "icone", "iniciais", "icone", "nome"]
      : ["icone", "icone", "iniciais", "icone", "abstrato", "nome"];
  const allowed = kinds.filter((k) => !brief.avoid.includes(k));
  const kindList = allowed.length ? allowed : (["nome"] as const);
  let iconAt = 0, geoAt = round * 2, nomeAt = round, claraAt = round, escuraAt = round + 1;
  for (let i = 0; out.length < count && i < count * 10; i++) {
    // Cada volta na lista de tipos anda um passo nas outras listas: sem isso, estilo, cor e tipo ficam presos em pares.
    const volta = Math.floor(i / kindList.length);
    // Uma em cada sete é surpresa: um estilo vizinho que a pessoa não pediu.
    const style = i % 7 === 5 && others.length ? others[volta % others.length] : styles[(i + volta) % styles.length];
    const r = RECIPE[style], kind = kindList[i % kindList.length];
    const font = fontPool[style].reduce((a, b) => ((usedFonts.get(b) ?? 0) < (usedFonts.get(a) ?? 0) ? b : a));
    const script = SCRIPT_FONTS.has(font), dark = out.length % 5 === 3;
    let layout = kind === "nome" ? (["wordmark", "block"] as const)[nomeAt % 2] : r.layouts[(i + volta + round) % r.layouts.length];
    if (kind !== "nome" && layout === "wordmark") layout = "horizontal";
    // No selo o texto corre na curva: nome longo, frase longa ou nome de três letras não cabem bem.
    if (layout === "badge" && (script || brief.name.length > 22 || brief.name.length < 4 || brief.tagline.length > 28)) layout = "stacked";
    let shape = r.shapes[Math.floor(R() * r.shapes.length)];
    if (kind === "iniciais" && shape === "none") shape = (["circle", "squircle", "hexagon"] as const)[i % 3];
    if (kind === "abstrato" && layout !== "badge") shape = "none";
    if (layout === "horizontal" && (shape === "shield" || shape === "arch")) shape = "squircle";
    if (layout === "badge" && shape !== "ring" && R() > 0.6) shape = "ring";
    if (layout === "badge" && shape === "none") shape = "circle";
    if ((kind === "iniciais" || kind === "nome") && layout !== "badge" && pareceRegistro(letras, shape)) shape = "squircle";
    let letterCase = r.cases[Math.floor(R() * r.cases.length)];
    if (script || (letterCase === "lower" && brief.purpose === "profissional")) letterCase = "original";
    const mark: LogoSpec["mark"] =
      kind === "nome" ? { type: "none" } : kind === "iniciais" ? { type: "monogram", text: "" }
      : kind === "abstrato" ? { type: "geo", kind: geos[geoAt++ % geos.length], seed: (hash(brief.name) + i * 37 + round * 11) % 9999 }
      : pickIcon(icone(iconAt++), r.looks[Math.floor(R() * r.looks.length)]);
    const at = dark ? escuraAt : claraAt;
    let color = colors[(at + Math.floor(at / colors.length)) % colors.length];
    // Água vermelha e coração verde parecem erro: sem pedido de cor, o símbolo puxa a cor dele em metade das vezes.
    const natural = !brief.colors.length && out.length % 2 === 0 && (mark.type === "icon" ? NATURAL[mark.id] : mark.type === "geo" ? NATURAL[mark.kind] : undefined);
    if (natural) color = natural.find((c) => colors.includes(c)) ?? natural.find((c) => !semCor.has(c)) ?? color;
    const nomeSo = layout === "wordmark", enfeites = nomeSo ? [...new Set(r.details)] : r.details;
    if (mark.type === "icon" && mark.look === "duo" && ((FRIAS.has(color) && DE_COR_QUENTE.has(mark.id)) || (color === "amarelo" && BICHO.has(mark.id)))) mark.look = NEEDS_LINES.has(mark.id) ? "line" : "fill";
    if (mark.type === "icon" && mark.id === "fork-knife") mark.look = "fill";
    let detail: LogoSpec["detail"] = nomeSo ? enfeites[(nomeAt >> 1) % enfeites.length] : layout === "stacked" || layout === "horizontal" ? (brief.tagline ? "none" : r.details[Math.floor(R() * r.details.length)]) : "none";
    if (detail === "bars" && nomeSo && !brief.tagline) detail = "none";
    // Duas cores pedidas aparecem juntas; uma só em preto ou cinza não ganha laranja de presente.
    const par = brief.colors.length > 1 ? brief.colors.filter((c) => c !== color)[Math.floor(at / 2) % (brief.colors.length - 1)] : brief.colors.length === 1 ? "" : undefined;
    const pinta = () => palette(color, style, R, dark, mark.type === "geo" || (mark.type === "icon" && mark.look === "duo"), par, lido.tons[color]);
    let colors_ = pinta();
    for (let k = 0; semCor.size && k < 8 && foraDaPaleta(colors_.accent); k++) colors_ = pinta();
    if (semCor.size && foraDaPaleta(colors_.accent)) colors_ = { ...colors_, accent: colors_.primary };
    // Amarelo solto no branco some: ganha uma forma por trás ou vai para o fundo escuro.
    if (color === "amarelo" && !dark && layout !== "badge" && layout !== "block") { if (mark.type === "geo") colors_ = palette(color, style, R, true, true, par); else if (mark.type === "icon" && (shape === "none" || shape === "ring")) shape = "circle"; }
    // Frase pequena em branco sobre a cor pede uma cor mais fechada. No laranja, a tinta é que escurece.
    if (!dark && brief.tagline && !brief.colors.some((c) => c.startsWith("#")) && color !== "amarelo" && color !== "laranja" && (layout === "block" || (layout === "badge" && shape !== "ring"))) colors_ = { ...colors_, primary: ensureContrast(colors_.primary, "#ffffff", 4.5) };
    const spec: LogoSpec = {
      v: 1, name: brief.name, tagline: brief.tagline, purpose: brief.purpose, style, layout, mark, shape, font, letterCase,
      tracking: script ? 0 : r.tracking[Math.floor(R() * r.tracking.length)], markScale: 1, gap: 1, detail,
      accentWord: brief.name.includes(" ") && (layout === "horizontal" || nomeSo) && R() > 0.55,
      colors: colors_,
    };
    // Parecido demais com um dos seis anteriores: mesma montagem, forma, cor e tipo de símbolo.
    const cara = `${layout}|${shape}|${color}|${mark.type}`, key = `${font}|${layout}|${mark.type}|${"id" in mark ? mark.id : "kind" in mark ? mark.kind : ""}`;
    if (used.has(key) || (recentes.includes(cara) && i < count * 6)) continue;
    used.add(key); recentes.push(cara); if (recentes.length > 6) recentes.shift();
    if (kind === "nome") nomeAt++;
    if (dark) escuraAt++; else claraAt++;
    usedFonts.set(font, (usedFonts.get(font) ?? 0) + 1);
    out.push(spec);
  }
  return out;
}

/** Montagens diferentes entre si mostram melhor o que dá para fazer do que várias parecidas. */
export function variados(all: LogoSpec[], n: number): LogoSpec[] {
  const seen = new Set<string>(), pick = all.filter((s) => { const k = `${s.layout}${s.mark.type}`; return !seen.has(k) && seen.add(k); });
  return [...pick, ...all.filter((s) => !pick.includes(s))].slice(0, n);
}
