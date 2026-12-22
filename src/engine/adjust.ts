import { ensureContrast, hexToOklch, isDark, oklch } from "./color";
import { variantColors } from "./logo";
import { matchIcons, plain } from "./search";
import { HUES } from "./purposes";
import { FONTS, type LogoSpec } from "./types";

export type Change = { spec: LogoSpec; did: string[]; /** Desenho pedido que o acervo não tem. */ missed?: string };
/** Pedidos em português ("menos chamativo", "letra mais fina") viram mudanças pontuais. O que não foi citado fica igual. */
export function adjust(spec: LogoSpec, request: string): Change {
  const t = ` ${plain(request)} `, did: string[] = [];
  let s: LogoSpec = structuredClone(spec), missed: string | undefined;
  const has = (re: RegExp) => re.test(t);
  const say = (m: string) => did.push(m);
  const font = (ids: string[], m: string) => { const pool = ids.filter((f) => f !== s.font); s.font = pool[0]; say(m); };
  const byMood = (m: string) => FONTS.filter((f) => (f.mood as string[]).includes(m) && f.id !== s.font).map((f) => f.id);

  if (has(/sem (o )?(simbolo|desenho|icone|figura)|tir\w+ (o )?(simbolo|desenho|icone)|so (o )?(nome|as letras)/)) { s.mark = { type: "none" }; s.layout = s.layout === "badge" || s.layout === "block" ? s.layout : "wordmark"; say("tirei o símbolo"); }
  else if (has(/iniciais|monograma/)) { s.mark = { type: "monogram", text: "" }; if (s.shape === "none") s.shape = "circle"; if (s.layout === "wordmark") s.layout = "stacked"; say("troquei o símbolo pelas iniciais"); }
  else if (has(/abstrat|geometric/)) { s.mark = { type: "geo", kind: "petalas", seed: Math.floor(Math.random() * 9999) }; s.shape = "none"; if (s.layout === "wordmark") s.layout = "horizontal"; say("usei uma forma abstrata"); }
  else {
    const m = t.match(/(?:coloc\w+|poe|bota|quero|usa\w*|troc\w+ (?:o |a )?\w+ por|com) (?:um |uma |o |a )?(?:simbolo de |desenho de |icone de |figura de )?([a-z ]{3,30})/);
    // "quero o símbolo maior" fala do símbolo que já existe; "coloca uma tesoura" pede outro.
    const wants = m && !/^(letra|fonte|cor|cores|fundo|nome|simbolo|desenho|icone|circulo|escudo|selo|carimbo|maiuscul\w*|minuscul\w*|cursiv\w*|maior|menor|mais|menos|tudo|algo)$/.test(m[1].split(" ")[0]) && !HUES.some((h) => m[1].startsWith(plain(h.label).slice(0, 4))) ? m[1].trim() : undefined;
    const ic = wants ? (matchIcons(wants.split(" ")[0], 1, true)[0] ?? matchIcons(wants.split(" ").slice(0, 2).join(" "), 1, true)[0]) : undefined;
    if (wants && !ic) missed = wants.split(/ (e|com|no|na|em|bem) /)[0];
    if (ic) { s.mark = { type: "icon", id: ic, look: s.mark.type === "icon" ? s.mark.look : "fill" }; if (s.layout === "wordmark") s.layout = "horizontal"; say("troquei o símbolo"); }
  }
  if (has(/(simbolo|desenho|icone|figura)[a-z ]* maior|(aument|cresc)\w+ (o )?(simbolo|desenho|icone)/)) { s.markScale = Math.min(1.8, s.markScale * 1.25); say("aumentei o símbolo"); }
  if (has(/(simbolo|desenho|icone|figura)[a-z ]* menor|diminu\w+ (o )?(simbolo|desenho|icone)/)) { s.markScale = Math.max(0.5, s.markScale * 0.8); say("diminuí o símbolo"); }
  if (has(/mais espaco|separ|afast|respir/)) { s.tracking = Math.min(0.4, s.tracking + 0.05); s.gap = Math.min(2, s.gap * 1.25); say("abri os espaços"); }
  if (has(/mais (junto|proximo|apertad)|menos espaco|aproxim/)) { s.tracking = Math.max(-0.06, s.tracking - 0.04); s.gap = Math.max(0.3, s.gap * 0.8); say("aproximei as partes"); }
  if (has(/maiuscul/)) { s.letterCase = "upper"; say("pus em maiúsculas"); }
  else if (has(/minuscul/)) { s.letterCase = "lower"; say("pus em minúsculas"); }
  if (has(/cursiv|manuscrit|escrita a mao|caligraf/)) { font(["dancing-script", "pacifico", "yellowtail"], "usei letra cursiva"); s.letterCase = "original"; s.tracking = 0; }
  else if (has(/(letra|fonte)[a-z ]* (mais )?(fin|lev|delicad|elegant)/)) font(byMood("elegante"), "usei uma letra mais fina");
  else if (has(/(letra|fonte)[a-z ]* (mais )?(gross|fort|pesad|gord)|negrito/)) font(["archivo-black", "rubik", "alfa-slab-one"], "usei uma letra mais pesada");
  else if (has(/arredondad|(letra|fonte)[a-z ]* redond/)) font(["fredoka", "quicksand", "baloo-2"], "usei uma letra arredondada");
  else if (has(/(outra|troc\w+ (a )?|mud\w+ (a )?)(letra|fonte)/)) font(byMood(s.style), "troquei a letra");
  if (has(/ao lado|horizontal|deitad/)) { s.layout = "horizontal"; say("pus o símbolo ao lado"); }
  else if (has(/em cima|acima|empilhad|vertical/)) { s.layout = "stacked"; say("pus o símbolo em cima"); }
  else if (has(/carimbo|selo|emblema/)) { s.layout = "badge"; if (s.shape === "none") s.shape = "ring"; say("montei como selo"); }
  if (has(/escudo|brasao/)) { s.shape = "shield"; say("pus num escudo"); }
  else if (has(/(num|em um|dentro de um|com um|no) circulo/)) { s.shape = "circle"; say("pus num círculo"); }
  const c = s.colors;
  const hue = HUES.find((h) => new RegExp(`[^a-z]${plain(h.label).slice(0, -1)}[a-z]{0,2}[^a-z]`).test(t));
  if (has(/fundo (mais )?escur/) && !isDark(c.bg)) { s.colors = variantColors(c, "dark"); say("escureci o fundo"); }
  else if (has(/fundo (mais )?(clar|branc)/) && isDark(c.bg)) { s.colors = variantColors(c, "dark"); say("clareei o fundo"); }
  else if (hue) {
    const l = isDark(c.bg) ? 0.7 : hue.id === "amarelo" ? 0.8 : hue.id === "preto" ? 0.25 : 0.52;
    const primary = ensureContrast(oklch(l, hue.c, hue.h), c.bg, hue.id === "amarelo" ? 1.6 : 3);
    s.colors = { ...c, primary, text: isDark(c.bg) ? c.text : oklch(0.26, Math.min(0.07, hue.c), hue.h) };
    say(`mudei para ${hue.label.toLocaleLowerCase("pt-BR")}`);
  }
  if (has(/menos (chamativ|forte|vibrante|colorid)|mais (discret|suave|sobri|serio)/)) {
    const soften = (x: string) => { const o = hexToOklch(x); return ensureContrast(oklch(o.l, o.c * 0.55, o.h), s.colors.bg, 3); };
    s.colors = { ...s.colors, primary: soften(s.colors.primary), accent: soften(s.colors.accent) }; s.detail = "none";
    say("suavizei as cores");
  }
  if (has(/mais (chamativ|vibrante|colorid|viv|alegre)/)) {
    const boost = (x: string) => { const o = hexToOklch(x); return ensureContrast(oklch(o.l, Math.min(0.24, Math.max(0.12, o.c * 1.5)), o.h), s.colors.bg, 3); };
    s.colors = { ...s.colors, primary: boost(s.colors.primary), accent: boost(s.colors.accent) };
    say("deixei as cores mais vivas");
  }
  return { spec: s, did, ...(missed ? { missed } : {}) };
}
