import type { Kit } from "./kit";
import type { LogoSpec, StyleId } from "./types";
import { ensureContrast, hexToOklch, isDark, oklch } from "./color";
import { boxOf, circle, place, rect, ring, scallop, type Item, type Scene } from "./geom";
import { markItems, paintFor, solid, type Paint } from "./marks";
import { arcText, limpa, textItems, textWidth } from "./text";

export type Variant = "color" | "dark" | "black" | "white";
export const TAG_FONT: Record<StyleId, string> = {
  limpo: "outfit", classico: "josefin-sans", elegante: "josefin-sans", divertido: "quicksand",
  marcante: "outfit", artesanal: "josefin-sans", tech: "space-grotesk",
};
export const SCRIPT_FONTS = new Set(["pacifico", "yellowtail", "dancing-script", "caveat"]);

export const cased = (s: string, c: LogoSpec["letterCase"]) =>
  c === "upper" ? s.toLocaleUpperCase("pt-BR") : c === "lower" ? s.toLocaleLowerCase("pt-BR") : s;

/** Divide em linhas equilibradas quando o nome é comprido. */
export function splitLines(name: string, max: number): string[] {
  const w = name.split(" ");
  if (name.length <= max || w.length < 2) return [name];
  const n = name.length > max * 2 && w.length > 2 ? 3 : 2;
  let best: string[] = [name], score = Infinity;
  const walk = (start: number, acc: string[]) => {
    if (acc.length === n - 1) {
      const lines = [...acc, w.slice(start).join(" ")];
      const m = Math.max(...lines.map((l) => l.length));
      const short = lines.some((l) => l.length <= 2) ? 3 : 0; // evita "de" sozinho numa linha
      if (m + short < score) { score = m + short; best = lines; }
      return;
    }
    for (let i = start + 1; i <= w.length - (n - 1 - acc.length); i++) walk(i, [...acc, w.slice(start, i).join(" ")]);
  };
  walk(0, []);
  return best;
}

export function variantColors(c: LogoSpec["colors"], v: Variant): LogoSpec["colors"] {
  if (v === "black") return { primary: "#000000", accent: "#000000", text: "#000000", bg: "#ffffff" };
  if (v === "white") return { primary: "#ffffff", accent: "#ffffff", text: "#ffffff", bg: "#000000" };
  if (v === "dark" && !isDark(c.bg)) {
    const p = hexToOklch(c.primary);
    const bg = oklch(0.22, Math.min(p.c, 0.06), p.h);
    return { bg, text: "#ffffff", primary: ensureContrast(c.primary, bg, 3), accent: ensureContrast(c.accent, bg, 3) };
  }
  if (v === "dark") {
    const p = hexToOklch(c.primary);
    return { bg: "#ffffff", text: oklch(0.25, Math.min(p.c, 0.07), p.h), primary: ensureContrast(c.primary, "#ffffff", 3), accent: ensureContrast(c.accent, "#ffffff", 3) };
  }
  return c;
}

/** Tira do desenho o que a letra não tem. A receita salva continua como a pessoa escreveu. */
const legivel = (s: LogoSpec): LogoSpec => ({ ...s, name: limpa(s.name) || s.name, tagline: limpa(s.tagline) });

type Ctx = { spec: LogoSpec; kit: Kit; c: LogoSpec["colors"]; p: Paint };

function nameBlock({ spec, kit, c, p }: Ctx, align: "left" | "center", maxChars: number, textColor = c.text): Item[] {
  const lines = splitLines(cased(spec.name, spec.letterCase), maxChars);
  const words = spec.name.split(" ").length;
  const accent = p.mono ? textColor : ensureContrast(c.primary, textColor === c.text ? c.bg : c.primary, textColor === c.text ? 3 : 1);
  const step = spec.letterCase === "upper" ? 92 : 104;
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
    return { row: place(row, 1, -b.x, i * step), w: b.w };
  });
  const W = Math.max(...rows.map((r) => r.w));
  for (const r of rows) items = items.concat(align === "center" ? place(r.row, 1, (W - r.w) / 2, 0) : r.row);
  const b = boxOf(items);
  const det = p.mono ? textColor : textColor === c.text ? p.b : p.bIn;
  if (spec.detail === "dot") items.push({ d: circle(b.x + b.w + 15, (rows.length - 1) * step - 9, 9), fill: det });
  if (spec.detail === "underline") {
    const y = b.y + b.h + 12, w = b.w;
    items.push({ d: `M${b.x} ${y + 9}Q${b.x + w * 0.5} ${y - 7} ${b.x + w} ${y + 1}Q${b.x + w * 0.5} ${y + 5} ${b.x} ${y + 9}Z`, fill: det });
  }
  if (spec.detail === "bars") {
    const y = b.y + b.h + 14, w = Math.min(b.w * 0.3, 90), x = align === "center" ? b.x + (b.w - w) / 2 : b.x;
    items.push({ d: rect(x, y, w, 7, 3.5), fill: det });
  }
  return items;
}

function tagItems({ spec, kit }: Ctx, width: number, fill: string): Item[] {
  if (!spec.tagline) return [];
  const f = TAG_FONT[spec.style], upper = spec.tagline.length <= 30;
  const str = upper ? spec.tagline.toLocaleUpperCase("pt-BR") : spec.tagline, tr = upper ? 0.14 : 0.01;
  const w = textWidth(kit, f, str, 100, tr);
  const size = Math.min(upper ? 25 : 30, Math.max(17, (width / w) * 100));
  return textItems(kit, f, str, { size, tracking: tr, fill });
}
function under(base: Item[], tag: Item[], gap: number, align: "left" | "center"): Item[] {
  if (!tag.length) return base;
  const a = boxOf(base), b = boxOf(tag);
  return [...base, ...place(tag, 1, align === "center" ? a.x + (a.w - b.w) / 2 - b.x : a.x - b.x, a.y + a.h + gap - b.y)];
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
  const outer = R - 26;
  // A linha de base depende do tamanho; duas passadas bastam para convergir.
  let size = 60;
  for (let i = 0; i < 3; i++) size = Math.min(56, (maxArc * (outer - size * 0.74)) / unit);
  const r = outer - size * 0.74;
  items.push(...arcText(kit, font, name, { size, tracking: tr, fill: ink, cx: 0, cy: 0, r, top: true }));
  const topHalf = (unit * size) / r / 2;
  let botHalf = 0;
  if (spec.tagline) {
    const tf = TAG_FONT[spec.style], t = spec.tagline.toLocaleUpperCase("pt-BR"), u = textWidth(kit, tf, t, 100, 0.12) / 100;
    const rb = outer - 4, room = Math.max(1.2, 2 * Math.PI - topHalf * 2 - 0.7);
    const ts = Math.min(25, (Math.min(2.6, room) * rb) / u);
    botHalf = (u * ts) / rb / 2;
    items.push(...arcText(kit, tf, t, { size: ts, tracking: 0.12, fill: ink, cx: 0, cy: 0, r: rb, top: false }));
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

function block(ctx: Ctx): Item[] {
  const { spec, kit, p } = ctx;
  let inner = nameBlock(ctx, "center", 14, p.on);
  inner = under(inner, tagItems(ctx, boxOf(inner).w, p.on), 20, "center");
  let b = boxOf(inner);
  if (spec.mark.type !== "none") {
    const s = Math.max(84, Math.min(b.h * 0.95, 150)) * spec.markScale;
    const m = place(markItems({ ...spec, shape: "none" }, kit, { ...p, a: p.on, b: p.bIn, dark: true }), s / 100, b.x - s - 30 * spec.gap, b.y + b.h / 2 - s / 2);
    inner = [...m, ...inner];
    b = boxOf(inner);
  }
  const px = 46, py = 38;
  const w = b.w + px * 2, h = b.h + py * 2;
  const radius = { limpo: 22, classico: 0, elegante: 4, divertido: h / 2, marcante: 6, artesanal: 30, tech: 12 }[spec.style];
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
  let items: Item[];
  const hasMark = spec.mark.type !== "none";
  if (spec.layout === "badge") items = badge(ctx);
  else if (spec.layout === "block") items = block(ctx);
  else if (spec.layout === "wordmark" || !hasMark) {
    const center = spec.layout === "stacked";
    items = nameBlock(ctx, center ? "center" : "left", 22);
    items = under(items, tagItems(ctx, boxOf(items).w, soft), 24, center ? "center" : "left");
  } else if (spec.layout === "horizontal") {
    let txt = nameBlock(ctx, "left", 13);
    txt = under(txt, tagItems(ctx, boxOf(txt).w, soft), 22, "left");
    const b = boxOf(txt), s = Math.max(118, Math.min(b.h * 1.12, 230)) * spec.markScale;
    const m = markItems(spec, kit, p), mb = boxOf(m), k = s / 100;
    items = [...place(m, k, b.x - (mb.x + mb.w) * k - s * 0.24 * spec.gap, b.y + b.h / 2 - (mb.y + mb.h / 2) * k), ...txt];
  } else {
    let txt = nameBlock(ctx, "center", 15);
    txt = under(txt, tagItems(ctx, boxOf(txt).w, soft), 22, "center");
    const b = boxOf(txt), s = Math.max(150, Math.min(b.w * 0.44, 250)) * spec.markScale;
    const m = markItems(spec, kit, p), mb = boxOf(m), k = s / 100;
    items = [...place(m, k, b.x + b.w / 2 - (mb.x + mb.w / 2) * k, b.y - s * 0.2 * spec.gap - (mb.y + mb.h) * k), ...txt];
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
  const mark = spec.mark.type === "none" || spec.layout === "wordmark" ? ({ type: "monogram", text: "" } as const) : spec.mark;
  return frame(markItems({ ...spec, mark, shape: spec.layout === "badge" || spec.layout === "block" ? "none" : spec.shape }, kit, p), opt.pad ?? 0.08, opt.bg ? c.bg : null);
}
