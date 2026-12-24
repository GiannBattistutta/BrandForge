import type { Kit } from "./kit";
import type { LogoSpec } from "./types";
import { contrast, ensureContrast, hexToOklch, isDark, oklch } from "./color";
import { boxOf, circle, fitInto, place, rect, ring, scallop, type Item, type Scene } from "./geom";
import { initials, markItems, paintFor, pareceRegistro, solid, TAG_FONT, type Paint } from "./marks";
import { arcText, limpa, textItems, textWidth } from "./text";

export type Variant = "color" | "dark" | "black" | "white";
export { TAG_FONT };
export const SCRIPT_FONTS = new Set(["pacifico", "yellowtail", "dancing-script", "caveat"]);

export const cased = (s: string, c: LogoSpec["letterCase"]) =>
  c === "upper" ? s.toLocaleUpperCase("pt-BR") : c === "lower" ? s.toLocaleLowerCase("pt-BR") : s;

/** Divide em linhas equilibradas quando o texto passa da largura. Mede a letra de verdade: 12 letras largas
 *  ocupam o dobro de 12 letras estreitas. */
const PENDE = /\s(?:de|da|do|das|dos|e|em|no|na|com|para|&)$/i;
/** "Studio Ana / Beatriz" parte o nome da pessoa: a palavra do ramo fica sozinha em cima. */
const ABRE = /^(?:studio|estúdio|espaço|ateliê|academia|clínica|colégio|escola|escolinha|paróquia|igreja|instituto|barbearia|farmácia|loja|salão)\s+\S/i;
export function quebra(texto: string, larg: (s: string) => number, max: number): string[] {
  const w = texto.split(" "), total = larg(texto);
  if (total <= max || w.length < 2) return [texto];
  const tenta = (n: number) => {
    let best: string[] = [texto], score = Infinity;
    const walk = (start: number, acc: string[]) => {
      if (acc.length === n - 1) {
        const lines = [...acc, w.slice(start).join(" ")];
        // Linha de uma ou duas letras ("de", "Já") fica órfã: só vale se o ganho for grande.
        // "Casa do / Construtor" deixa o "do" pendurado: a ligação desce junto com a palavra dela.
        const m = Math.max(...lines.map(larg)) + (lines.some((l) => l.length <= 3) ? max * 0.5 : 0) + (lines.slice(0, -1).some((l) => PENDE.test(l)) ? max * 0.35 : 0) + (n === 2 && ABRE.test(lines[0]) ? max * 0.3 : 0);
        if (m < score) { score = m; best = lines; }
        return;
      }
      for (let i = start + 1; i <= w.length - (n - 1 - acc.length); i++) walk(i, [...acc, w.slice(start, i).join(" ")]);
    };
    walk(0, []);
    return [best, score] as const;
  };
  const dois = tenta(2), tres = total > max * 2 && w.length > 2 ? tenta(3) : dois;
  const [best, score] = tres[1] < dois[1] * 0.8 ? tres : dois;
  return score < total ? best : [texto];
}

export function variantColors(c: LogoSpec["colors"], v: Variant): LogoSpec["colors"] {
  if (v === "black") return { primary: "#000000", accent: "#000000", text: "#000000", bg: "#ffffff" };
  if (v === "white") return { primary: "#ffffff", accent: "#ffffff", text: "#ffffff", bg: "#000000" };
  if (v === "dark") {
    // Branco sobre vinho, em papel branco, vira vinho; preto sobre amarelo, no escuro, vira amarelo. Só escurecer o branco daria cinza.
    const claro = isDark(c.bg) || (contrast(c.text, "#ffffff") < 1.8 && contrast(c.bg, "#ffffff") >= 1.8), some = (h: string) => contrast(h, claro ? "#ffffff" : "#1c1c1c") < 1.8 && hexToOklch(h).c < 0.03;
    const base = some(c.primary) ? c.bg : c.primary, p = hexToOklch(base), bg = claro ? "#ffffff" : oklch(0.22, Math.min(p.c, 0.06), p.h);
    const primary = ensureContrast(base, bg, 3), q = hexToOklch(primary);
    return { bg, text: claro ? oklch(0.25, Math.min(p.c, 0.07), p.h) : "#ffffff", primary, accent: some(c.accent) ? oklch(claro === q.l > 0.6 ? 0.45 : claro ? 0.74 : 0.7, Math.min(q.c, 0.12), q.h) : ensureContrast(c.accent, bg, 3) };
  }
  return c;
}

/** Tira do desenho o que a letra não tem. A receita salva continua como a pessoa escreveu. */
const legivel = (s: LogoSpec): LogoSpec => ({ ...s, name: limpa(s.name) || s.name, tagline: limpa(s.tagline) });

type Ctx = { spec: LogoSpec; kit: Kit; c: LogoSpec["colors"]; p: Paint };

/** Quanto a linha de baixo precisa descer para não encostar na de cima. A de cima vale como cheia até a linha de base,
 *  de ponta a ponta: em "LARA E / TOMÁS" o acento subia no espaço entre as palavras e virava uma vírgula.
 *  O que desce (ç, g, p) conta traço por traço, porque longe do acento não atrapalha. */
function folga(cima: Item[], baixo: Item[]): number {
  const tracos = (xs: Item[]) => xs.flatMap((x) => x.d.split(/(?=M)/).filter((d) => d.length > 2).map((d) => boxOf([{ d, fill: "" }])));
  const t = boxOf(cima), a = [...tracos(cima), { ...t, h: Math.max(0, -t.y) }];
  return Math.max(0, ...tracos(baixo).flatMap((y) => a.filter((x) => x.x < y.x + y.w + 5 && y.x < x.x + x.w + 5).map((x) => x.y + x.h - y.y)));
}

function nameBlock({ spec, kit, c, p }: Ctx, align: "left" | "center", maxChars: number, textColor = c.text): Item[] {
  const lines = quebra(cased(spec.name, spec.letterCase), (t) => textWidth(kit, spec.font, t, 100, spec.tracking), maxChars * 54);
  const words = spec.name.split(" ").length;
  const accent = p.mono ? textColor : ensureContrast(c.primary, textColor === c.text ? c.bg : c.primary, textColor === c.text ? 3 : 1);
  let items: Item[] = [];
  const rows = lines.map((line, i) => {
    const last = i === lines.length - 1;
    const o = { size: 100, tracking: spec.tracking, fill: textColor };
    let row: Item[];
    if (spec.accentWord && words > 1 && last && textColor === c.text) {
      const at = line.lastIndexOf(" ");
      if (at < 0) row = textItems(kit, spec.font, line, { ...o, fill: accent });
      else {
        const head = line.slice(0, at + 1);
        row = [...textItems(kit, spec.font, head, o), ...place(textItems(kit, spec.font, line.slice(at + 1), { ...o, fill: accent }), 1, textWidth(kit, spec.font, head, 100, spec.tracking) + spec.tracking * 100, 0)];
      }
    } else row = textItems(kit, spec.font, line, o);
    const b = boxOf(row);
    return { row: place(row, 1, -b.x, 0), w: b.w };
  });
  const W = Math.max(...rows.map((r) => r.w)), postas = rows.map((r) => (align === "center" ? place(r.row, 1, (W - r.w) / 2, 0) : r.row));
  const step = Math.max(spec.letterCase === "upper" ? 92 : 104, ...postas.slice(1).map((r, i) => folga(postas[i], r) + 16));
  postas.forEach((r, i) => { items = items.concat(place(r, 1, 0, i * step)); });
  items = items.map((i) => ({ ...i, parte: "nome" as const }));
  const b = boxOf(items);
  const det = p.mono ? textColor : textColor === c.text ? p.b : p.bIn;
  // O ponto termina a última linha. Medido pela mais larga, ele ficava solto no ar.
  const fim = boxOf(postas[postas.length - 1]);
  if (spec.detail === "dot") items.push({ d: circle(fim.x + fim.w + 15, (rows.length - 1) * step - 9, 9), fill: det });
  if (spec.detail === "underline") {
    const y = b.y + b.h + 12, w = b.w;
    items.push({ d: `M${b.x} ${y + 9}Q${b.x + w * 0.5} ${y - 7} ${b.x + w} ${y + 1}Q${b.x + w * 0.5} ${y + 5} ${b.x} ${y + 9}Z`, fill: det });
  }
  if (spec.detail === "bars") {
    // Alinhada à esquerda, uma barra curta parece sublinhar só a primeira letra: ali ela vai de ponta a ponta.
    const centro = align === "center", y = b.y + b.h + (centro ? 14 : 18), w = centro ? Math.max(60, Math.min(b.w * 0.3, 160)) : b.w, h = centro ? 7 : 5;
    items.push({ d: rect(centro ? b.x + (b.w - w) / 2 : b.x, y, w, h, h / 2), fill: det });
  }
  return items;
}

/** Menor altura de letra que ainda se lê num cartão de visita, com o logo ocupando a área comum dele. */
export const CARTAO = { w: 60, h: 34, minimo: 1.4 };
type Alinha = "left" | "center";
/** A frase cresce com a largura do nome e quebra em duas linhas antes de ficar miúda.
 *  `piso` é a altura mínima de letra pedida por renderLogo depois de medir o logo inteiro. */
function tagItems({ spec, kit }: Ctx, width: number, fill: string, align: Alinha, piso: number): Item[] {
  if (!spec.tagline) return [];
  const f = TAG_FONT[spec.style], upper = spec.tagline.length <= 30;
  const str = upper ? spec.tagline.toLocaleUpperCase("pt-BR") : spec.tagline, tr = upper ? 0.14 : 0.01;
  const larg = (t: string) => textWidth(kit, f, t, 100, tr);
  const alto = textItems(kit, f, str, { size: 100, tracking: tr, fill })[0]?.cap ?? 70;
  const teto = upper ? 46 : 54, minimo = Math.min(teto, Math.max(upper ? 17 : 21, (piso / alto) * 100));
  const quer = Math.max(minimo, Math.min(teto, Math.max(upper ? 25 : 30, width * (upper ? 0.05 : 0.06))));
  let lines = [str], size = Math.min(quer, (width / larg(str)) * 100);
  if (size < quer * 0.8 && str.length > 18) {
    const duas = quebra(str, larg, larg(str) * 0.5), cabe = Math.min(quer, (width / Math.max(...duas.map(larg))) * 100);
    if (duas.length > 1 && cabe > size * 1.15) { lines = duas; size = cabe; }
  }
  size = Math.max(minimo, size);
  const rows = lines.map((t, i) => { const it = textItems(kit, f, t, { size, tracking: tr, fill }), b = boxOf(it); return { it, b, y: i * size * 1.3 }; });
  const W = Math.max(...rows.map((x) => x.b.w));
  return rows.flatMap(({ it, b, y }) => place(it, 1, (align === "center" ? (W - b.w) / 2 : 0) - b.x, y)).map((i) => ({ ...i, parte: "frase" as const }));
}
function under(base: Item[], tag: Item[], gap: number, align: Alinha): Item[] {
  if (!tag.length) return base;
  const a = boxOf(base), b = boxOf(tag), g = Math.max(gap, (tag[0].cap ?? 0) * 1.05);
  return [...base, ...place(tag, 1, align === "center" ? a.x + (a.w - b.w) / 2 - b.x : a.x - b.x, a.y + a.h + g - b.y)];
}

function badge(ctx: Ctx): Item[] {
  const { spec, kit, c, p } = ctx;
  const full = solid(spec.shape), R = 200, ink = full ? p.on : c.text, items: Item[] = [];
  const font = SCRIPT_FONTS.has(spec.font) ? TAG_FONT[spec.style] : spec.font;
  if (full) items.push({ d: spec.shape === "scallop" ? scallop(0, 0, R * 1.02, 26, 0.05) : circle(0, 0, R), fill: p.a }, { d: ring(0, 0, R - 10, 3), fill: p.on });
  else items.push({ d: ring(0, 0, R, 9), fill: p.a }, { d: ring(0, 0, R - 15, 3), fill: p.a });
  const name = cased(spec.name, spec.letterCase), tr = Math.max(0.03, spec.tracking);
  const unit = textWidth(kit, font, name, 100, tr) / 100;
  const maxArc = spec.tagline ? 3.5 : 4.4;
  // O acento de É e Á sobe além da altura da letra: o nome desce até ele caber dentro do anel.
  const topo = -boxOf(textItems(kit, font, name, { size: 100, fill: ink })).y / 100, teto = full ? 184 : 179;
  const outer = R - 26;
  // A linha de base depende do tamanho; duas passadas bastam para convergir.
  let size = 60;
  for (let i = 0; i < 3; i++) size = Math.min(56, (maxArc * (outer - size * 0.74)) / unit);
  const r = Math.min(outer - size * 0.74, teto - size * topo);
  items.push(...arcText(kit, font, name, { size, tracking: tr, fill: ink, cx: 0, cy: 0, r, top: true }).map((i) => ({ ...i, parte: "nome" as const })));
  const topHalf = (unit * size) / r / 2;
  let botHalf = 0;
  if (spec.tagline) {
    const tf = TAG_FONT[spec.style], t = spec.tagline.toLocaleUpperCase("pt-BR"), longa = t.length > 18, te = longa ? 0.04 : 0.12, u = textWidth(kit, tf, t, 100, te) / 100;
    const rb = outer - 4, room = Math.max(1.2, 2 * Math.PI - topHalf * 2 - 0.7);
    const ts = Math.min(29, (Math.min(longa ? 3 : 2.6, room) * rb) / u);
    botHalf = (u * ts) / rb / 2;
    items.push(...arcText(kit, tf, t, { size: ts, tracking: te, fill: ink, cx: 0, cy: 0, r: rb, top: false }).map((i) => ({ ...i, parte: "frase" as const })));
  }
  const free = Math.PI - topHalf - botHalf;
  // Sem frase, uma fileira de pontos fecha a parte de baixo do selo.
  if (!spec.tagline) for (const k of [-2, -1, 0, 1, 2]) {
    const an = Math.PI / 2 + k * 0.2, rr = outer - 16;
    items.push({ d: circle(rr * Math.cos(an), rr * Math.sin(an), k ? 5 : 8), fill: full ? p.bIn : p.b });
  } else if (free > 0.3) for (const sgn of [-1, 1]) {
    const a = -Math.PI / 2 + sgn * (topHalf + free / 2), rr = outer - 20;
    items.push({ d: circle(rr * Math.cos(a), rr * Math.sin(a), 6), fill: full ? p.bIn : p.b });
  }
  const m = markItems({ ...spec, shape: "none", mark: spec.mark.type === "none" ? { type: "monogram", text: "" } : spec.mark }, kit, full ? { ...p, a: p.on, b: p.bIn, dark: true } : p);
  const inner = (r - 16) * 1.28 * Math.min(1.1, spec.markScale);
  items.push(...place(m, inner / 100, -inner / 2, -inner / 2));
  return items;
}

function block(base: Ctx, piso: number): Item[] {
  // Frase pequena precisa de mais contraste que um símbolo: se o branco não basta, escreve com a cor mais escura.
  const { spec, kit } = base, { primary, text, bg } = base.c;
  const melhor = [base.p.on, text, bg, "#16181d"].reduce((x, y) => (contrast(y, primary) > contrast(x, primary) ? y : x));
  const on = base.p.mono || !spec.tagline || contrast(base.p.on, primary) >= 4.5 ? base.p.on : melhor;
  const p = { ...base.p, on, bIn: base.p.bIn === base.p.on ? on : base.p.bIn }, ctx = { ...base, p };
  let inner = nameBlock(ctx, "center", 14, p.on);
  const linhas = boxOf(inner).h > 130 || !!spec.tagline;
  inner = under(inner, tagItems(ctx, boxOf(inner).w, p.on, "center", piso), 20, "center");
  let b = boxOf(inner);
  if (spec.mark.type !== "none") {
    const mono = spec.mark.type === "monogram";
    const s = Math.max(mono ? 124 : 108, Math.min(b.h * 0.95, 160), b.w * 0.16) * spec.markScale;
    // Inicial solta ao lado do nome parece erro de digitação ("JC JÚLIA E CAIO"): ela vai num quadro vazado.
    const m = mono ? [...fitInto(markItems({ ...spec, shape: "none" }, kit, { ...p, a: p.on, b: p.bIn, dark: true }), { x: 22, y: 22, w: 56, h: 56 }), { d: rect(0, 0, 100, 100, 24) + rect(6, 6, 88, 88, 19, true), fill: p.on }]
      : markItems({ ...spec, shape: "none" }, kit, { ...p, a: p.on, b: p.bIn, dark: true });
    inner = [...place(m, s / 100, b.x - s - 32 * spec.gap, b.y + b.h / 2 - s / 2), ...inner];
    b = boxOf(inner);
  }
  const px = 46, py = linhas ? 42 : 38;
  const w = b.w + px * 2, h = b.h + py * 2;
  const radius = { limpo: 22, classico: 0, elegante: 4, divertido: Math.min(h / 2, 80), marcante: 6, artesanal: 30, tech: 12 }[spec.style];
  const out: Item[] = [{ d: rect(b.x - px, b.y - py, w, h, radius), fill: p.a }];
  if (spec.style === "classico" || spec.style === "elegante") {
    const i = 9, t = 2.5, x = b.x - px + i, y = b.y - py + i, W = w - i * 2, H = h - i * 2;
    for (const d of [rect(x, y, W, t), rect(x, y + H - t, W, t), rect(x, y, t, H), rect(x + W - t, y, t, H)]) out.push({ d, fill: p.on });
  }
  return [...out, ...inner];
}

/** Desenha o logo a partir da receita. Mesma entrada, mesmo desenho, no navegador e no servidor. */
export function renderLogo(receita: LogoSpec, kit: Kit, opt: { variant?: Variant; pad?: number; bg?: boolean } = {}): Scene {
  const spec = legivel(receita);
  const v = opt.variant ?? "color";
  const c = variantColors(spec.colors, v);
  const p = paintFor(c, v === "black" || v === "white" ? v : undefined);
  const ctx: Ctx = { spec, kit, c, p };
  const soft = c.text;
  const hasMark = spec.mark.type !== "none", dentro = spec.shape === "none" ? 1 : 1.35;
  // O nome é desenhado uma vez; só a frase muda entre as voltas.
  let feito: Item[] | null = null;
  const nomear = (lado: Alinha, max: number) => (feito ??= nameBlock(ctx, lado, max));
  const montar = (piso: number): Item[] => {
    if (spec.layout === "badge") return badge(ctx);
    if (spec.layout === "block") return block(ctx, piso);
    if (spec.layout === "wordmark" || !hasMark) {
      const lado = spec.layout === "stacked" ? "center" : "left", nome = nomear(lado, 20);
      return under(nome, tagItems(ctx, boxOf(nome).w, soft, lado, piso), 24, lado);
    }
    const lado = spec.layout === "horizontal" ? "left" : "center", nome = nomear(lado, lado === "left" ? 13 : 15);
    const txt = under(nome, tagItems(ctx, boxOf(nome).w, soft, lado, piso), 22, lado), b = boxOf(txt);
    const m = markItems(spec, kit, p), mb = boxOf(m);
    if (lado === "left") {
      const s = Math.max(118 * dentro, Math.min(b.h * 1.12, 230), Math.min(b.w * 0.17 * dentro, 230)) * spec.markScale, k = s / 100;
      return [...place(m, k, b.x - (mb.x + mb.w) * k - s * 0.24 * spec.gap, b.y + b.h / 2 - (mb.y + mb.h / 2) * k), ...txt];
    }
    const s = Math.max(150, Math.min(b.w * 0.44, 230 * dentro)) * spec.markScale, k = s / 100;
    return [...place(m, k, b.x + b.w / 2 - (mb.x + mb.w / 2) * k, b.y - s * 0.2 * spec.gap - (mb.y + mb.h) * k), ...txt];
  };
  let items = montar(0);
  // Mede o logo pronto e aumenta a frase até ela se ler num cartão. Aumentar muda o tamanho total; três voltas bastam.
  if (spec.tagline && spec.layout !== "badge") for (let i = 0; i < 3; i++) {
    const b = boxOf(items), preciso = CARTAO.minimo * 1.03 * Math.max(b.w / CARTAO.w, b.h / CARTAO.h);
    if ((items.find((x) => x.parte === "frase")?.cap ?? Infinity) >= preciso) break;
    items = montar(preciso);
  }
  return frame(items, opt.pad ?? 0.08, opt.bg ? c.bg : null);
}

export function frame(items: Item[], pad: number, bg: string | null): Scene {
  const b = boxOf(items), q = Math.max(b.w, b.h) * pad;
  return { w: b.w + q * 2, h: b.h + q * 2, items: place(items, 1, q - b.x, q - b.y), bg };
}

/** Só o símbolo, para avatar, favicon e carimbo. Sem símbolo, usa as iniciais. */
export function renderSymbol(spec: LogoSpec, kit: Kit, opt: { variant?: Variant; pad?: number; bg?: boolean } = {}): Scene {
  const v = opt.variant ?? "color", c = variantColors(spec.colors, v);
  const p = paintFor(c, v === "black" || v === "white" ? v : undefined);
  // Sem símbolo escolhido, entram as iniciais. Sozinhas num círculo, C e R virariam © e ®.
  const reserva = spec.mark.type === "none" || spec.layout === "wordmark", mark = reserva ? ({ type: "monogram", text: "" } as const) : spec.mark;
  const shape = spec.layout === "badge" || spec.layout === "block" ? "none" : reserva && pareceRegistro(initials(spec.name), spec.shape) ? "squircle" : spec.shape;
  return frame(markItems({ ...spec, mark, shape }, kit, p), opt.pad ?? 0.08, opt.bg ? c.bg : null);
}
