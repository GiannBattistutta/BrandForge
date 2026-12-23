import { contrast, ensureContrast, hexToOklch, oklch } from "./color";
import { rng } from "./marks";
import { BALLS, matchIcons, noSentido } from "./search";
import { nicheOf } from "./niches";
import { SCRIPT_FONTS } from "./logo";
import { HUES, purpose } from "./purposes";
import { FONTS, GEOS, STYLE_IDS, type LogoSpec, type StyleId } from "./types";

export type Brief = {
  name: string; tagline: string; purpose: string;
  styles: StyleId[]; colors: string[]; // ids de HUES ou #hex
  about?: string;
  icons: string[]; avoid: string[]; // "icone" | "iniciais" | "abstrato"
  symbol?: "icone" | "iniciais" | "abstrato" | "nome" | "tanto-faz";
};
export const emptyBrief = (): Brief => ({ name: "", tagline: "", purpose: "loja", styles: [], colors: [], icons: [], avoid: [] });

/** Símbolos que só se reconhecem com as linhas internas. */
const NEEDS_LINES = new Set(["brain", "dog"]);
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

const pickIcon = (id: string, look: "fill" | "line" | "duo"): LogoSpec["mark"] => ({ type: "icon", id, look: look === "fill" && NEEDS_LINES.has(id) ? "duo" : look });

export function palette(color: string, style: StyleId, R: () => number, dark = false): LogoSpec["colors"] {
  const named = HUES.find((x) => x.id === color);
  const base = named ? { h: named.h, c: named.c } : hexToOklch(color);
  const r = RECIPE[style];
  const chroma = Math.min(0.22, base.c * r.c);
  const light = named?.id === "amarelo" ? 0.8 : named?.id === "preto" ? 0.25 : r.l + (R() - 0.5) * 0.08;
  const shift = [25, -30, 150, 180, 45][Math.floor(R() * 5)];
  const neutral = base.c < 0.03;
  const bg = dark ? oklch(0.21, Math.min(chroma, base.h > 30 && base.h < 125 ? 0.018 : 0.045), base.h) : "#ffffff";
  // Cor exata digitada pela pessoa é respeitada; só as sugeridas são ajustadas.
  const primary = named ? ensureContrast(oklch(dark ? Math.max(0.68, light) : light, chroma, base.h), bg, named.id === "amarelo" ? 1.6 : 3) : color;
  const accent = neutral ? oklch(0.68, 0.17, 45) : oklch(dark ? 0.78 : light > 0.55 ? 0.44 : 0.72, Math.max(0.1, chroma * 0.9), (base.h + shift + 360) % 360);
  const text = dark ? "#ffffff" : R() > 0.45 && contrast(primary, bg) >= 4.5 ? primary : oklch(0.25, Math.min(0.07, chroma * 0.5), base.h);
  return { primary, accent, text, bg };
}

/** Gera propostas variadas: alterna estilo, letra, símbolo e montagem para não repetir a mesma ideia. */
export function propose(brief: Brief, count = 12, round = 0): LogoSpec[] {
  const p = purpose(brief.purpose);
  const R = rng(hash(brief.name + brief.purpose) + 101 + round * 977);
  const shuffle = <T,>(xs: readonly T[]) => [...xs].map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const niche = nicheOf(`${brief.tagline} ${brief.name} ${brief.about ?? ""}`);
  const usual = niche?.purpose === p.id && niche.styles ? niche.styles : p.styles;
  const styles = brief.styles.length ? brief.styles : usual;
  const others = usual.filter((s) => !styles.includes(s));
  // Primeiro o que a pessoa pediu, depois o que combina com as palavras dela, depois o repertório da finalidade.
  const near = matchIcons(noSentido(`${brief.tagline} ${brief.name} ${brief.about ?? ""}`, p.id), 6);
  const wanted = [...new Set([...brief.icons, ...near])];
  const icons = niche ? [...new Set([...wanted, ...niche.icons])] : wanted.length >= 3 ? wanted : [...wanted, ...shuffle(p.icons.filter((i) => !wanted.includes(i) && !(wanted.some((w) => BALLS.has(w)) && BALLS.has(i))))];
  const colors = brief.colors.length ? brief.colors : shuffle((niche?.hues ?? p.hues).map((h) => HUES.reduce((a, b) => (Math.abs(b.h - h) < Math.abs(a.h - h) && b.c > 0.1 ? b : a)).id));
  const geos = shuffle(GEOS);
  const fontPool = Object.fromEntries(STYLE_IDS.map((s) => [s, shuffle(FONTS.filter((f) => f.mood.includes(s)).map((f) => f.id))])) as Record<StyleId, string[]>;
  const used = new Set<string>(), out: LogoSpec[] = [], usedFonts = new Map<string, number>();
  const kinds: ("icone" | "iniciais" | "abstrato" | "nome")[] =
    brief.symbol && brief.symbol !== "tanto-faz"
      ? brief.symbol === "nome" ? ["nome", "nome", "iniciais"] : [brief.symbol, brief.symbol, brief.symbol, "nome"]
      : ["icone", "abstrato", "icone", "iniciais", "icone", "nome"];
  const allowed = kinds.filter((k) => !brief.avoid.includes(k));
  const kindList = allowed.length ? allowed : (["nome"] as const);
  let iconAt = round * (wanted.length >= 3 ? 1 : 5), geoAt = round * 3;
  for (let i = 0; out.length < count && i < count * 8; i++) {
    // Uma em cada seis é surpresa: um estilo vizinho que a pessoa não pediu.
    const style = i % 6 === 5 && others.length ? others[i % others.length] : styles[i % styles.length];
    const r = RECIPE[style], kind = kindList[i % kindList.length];
    const font = fontPool[style].reduce((a, b) => ((usedFonts.get(b) ?? 0) < (usedFonts.get(a) ?? 0) ? b : a));
    const script = SCRIPT_FONTS.has(font);
    let layout = kind === "nome" ? (["wordmark", "block", "wordmark"] as const)[out.length % 3] : r.layouts[(i + round) % r.layouts.length];
    if (kind !== "nome" && layout === "wordmark") layout = "horizontal";
    if (layout === "badge" && (script || brief.name.length > 22)) layout = "stacked";
    let shape = r.shapes[Math.floor(R() * r.shapes.length)];
    if (kind === "iniciais" && shape === "none") shape = (["circle", "squircle", "hexagon", "ring"] as const)[i % 4];
    if (kind === "abstrato" && layout !== "badge") shape = "none";
    if (layout === "badge" && shape !== "ring" && R() > 0.6) shape = "ring";
    if (layout === "badge" && shape === "none") shape = "circle";
    let letterCase = r.cases[Math.floor(R() * r.cases.length)];
    if (script || (letterCase === "lower" && brief.purpose === "profissional")) letterCase = "original";
    const mark: LogoSpec["mark"] =
      kind === "nome" ? { type: "none" } : kind === "iniciais" ? { type: "monogram", text: "" }
      : kind === "abstrato" ? { type: "geo", kind: geos[geoAt++ % geos.length], seed: (hash(brief.name) + i * 37 + round * 11) % 9999 }
      : pickIcon(icons[iconAt++ % icons.length], r.looks[Math.floor(R() * r.looks.length)]);
    const color = colors[out.length % colors.length];
    const spec: LogoSpec = {
      v: 1, name: brief.name, tagline: brief.tagline, purpose: brief.purpose, style, layout, mark, shape, font, letterCase,
      tracking: script ? 0 : r.tracking[Math.floor(R() * r.tracking.length)], markScale: 1, gap: 1,
      detail: layout === "wordmark" ? (r.details.find((d) => d !== "none") ?? "none") : layout === "stacked" || layout === "horizontal" ? (brief.tagline ? "none" : r.details[Math.floor(R() * r.details.length)]) : "none",
      accentWord: brief.name.includes(" ") && (layout === "horizontal" || layout === "wordmark") && R() > 0.55,
      colors: palette(color, style, R, out.length % 5 === 3),
    };
    const key = `${font}|${layout}|${mark.type}|${"id" in mark ? mark.id : "kind" in mark ? mark.kind : ""}`;
    if (used.has(key)) continue;
    used.add(key);
    usedFonts.set(font, (usedFonts.get(font) ?? 0) + 1);
    out.push(spec);
  }
  return out;
}
