import svgpath from "svgpath";
import type { Kit } from "./kit";
import type { LogoSpec, StyleId } from "./types";
import { contrast, hexToOklch, isDark, luminance, oklch } from "./color";
import { boxOf, circle, fitInto, poly, rect, regular, ring, rotateItems, scallop, softPoly, type Item } from "./geom";
import { limpa, textItems } from "./text";

export type Paint = { a: string; b: string; on: string; bIn: string; mono?: boolean; dark?: boolean };

/** Letra da frase e de apoio, por estilo. */
export const TAG_FONT: Record<StyleId, string> = {
  limpo: "outfit", classico: "josefin-sans", elegante: "josefin-sans", divertido: "quicksand",
  marcante: "outfit", artesanal: "josefin-sans", tech: "space-grotesk",
};

export function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
const rad = (d: number) => (d * Math.PI) / 180;
const pt = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
const n2 = (v: number) => Math.round(v * 100) / 100;
/** Setor de anel, em graus. */
function sector(cx: number, cy: number, r: number, w: number, a0: number, a1: number) {
  const big = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = pt(cx, cy, r, a0), [x1, y1] = pt(cx, cy, r, a1), [x2, y2] = pt(cx, cy, r - w, a1), [x3, y3] = pt(cx, cy, r - w, a0);
  return `M${n2(x0)} ${n2(y0)}A${r} ${r} 0 ${big} 1 ${n2(x1)} ${n2(y1)}L${n2(x2)} ${n2(y2)}A${r - w} ${r - w} 0 ${big} 0 ${n2(x3)} ${n2(y3)}Z`;
}
const rot = (d: string, deg: number) => svgpath(d).abs().unarc().rotate(deg, 50, 50).round(2).toString();
const leaf = "M50 50C38 40 36 20 50 2C64 20 62 40 50 50Z";
const mix = (a: string, b: string) => {
  const p = hexToOklch(a), q = hexToOklch(b);
  return oklch((p.l + q.l) / 2, Math.max(p.c, q.c) * 0.9, p.h);
};

type Geo = Extract<LogoSpec["mark"], { type: "geo" }>["kind"];
export function geo(kind: Geo, seed: number, a: string, b: string): Item[] {
  const R = rng(seed + 7);
  const pick = <T,>(xs: T[]) => xs[Math.floor(R() * xs.length)];
  const A = (d: string): Item => ({ d, fill: a }), B = (d: string): Item => ({ d, fill: b });
  switch (kind) {
    case "petalas": {
      const n = pick([5, 6, 8]), fat = pick([10, 14, 18]);
      const petal = `M50 42C${50 - fat} 34 ${50 - fat} 10 50 2C${50 + fat} 10 ${50 + fat} 34 50 42Z`;
      const alt = n % 2 === 0 && R() > 0.4;
      return [...Array.from({ length: n }, (_, i) => (alt && i % 2 ? B : A)(rot(petal, (360 / n) * i))), alt ? A(circle(50, 50, 5)) : B(circle(50, 50, 6))];
    }
    case "orbitas": {
      const t = R() * 360, w = pick([7, 10]);
      const [x, y] = pt(50, 50, 44 - w / 2, t), [x2, y2] = pt(50, 50, 44 - w / 2, t + 150);
      return [A(ring(50, 50, 44, w)), A(circle(50, 50, pick([12, 16]))), B(circle(x, y, 13)), ...(R() > 0.5 ? [B(circle(x2, y2, 8))] : [])];
    }
    case "ondas": {
      const amp = pick([8, 11, 14]);
      const wave = (y: number, h: number) => `M0 ${y}C16 ${y - amp * 2} 34 ${y - amp * 2} 50 ${y}S84 ${y + amp * 2} 100 ${y}V${y + h}C84 ${y + h + amp * 2} 66 ${y + h + amp * 2} 50 ${y + h}S16 ${y + h - amp * 2} 0 ${y + h}Z`;
      return [A(wave(18, 14)), B(wave(43, 14)), A(wave(68, 14))];
    }
    case "raios": {
      const n = pick([8, 10, 12, 16]), half = R() > 0.55, w = n > 10 ? 2.6 : 4;
      const ray = `M${50 - w} 26L${50 - w * 0.5} 2H${50 + w * 0.5}L${50 + w} 26Z`;
      const items: Item[] = [];
      const steps = half ? n / 2 + 1 : n;
      for (let i = 0; i < steps; i++) items.push((i % 2 ? B : A)(rot(ray, half ? -90 + (180 / (steps - 1)) * i : (360 / n) * i)));
      items.push(half ? A("M32 50A18 18 0 0 1 68 50Z") : A(circle(50, 50, 18)));
      if (half) items.push(A(rect(2, 56, 96, 6, 3)));
      return items;
    }
    case "picos": {
      const p = pick([30, 36, 42]);
      return [B(circle(76, 22, 13)), A(softPoly([[0, 90], [p, 22], [p * 2, 90]], 0.08)), B(softPoly([[p + 8, 90], [p + 36, 46], [100, 90]], 0.1))];
    }
    case "tijolos": {
      const cell = 31, gap = 3.5, items: Item[] = [];
      const shapes = Array.from({ length: 6 }, () => Math.floor(R() * 5));
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const sx = c === 2 ? 0 : c;
        const k = shapes[r * 2 + sx], x = c * (cell + gap), y = r * (cell + gap), m = c === 2;
        const q = [
          rect(x, y, cell, cell, 3),
          circle(x + cell / 2, y + cell / 2, cell / 2),
          m ? `M${x} ${y}A${cell} ${cell} 0 0 1 ${x + cell} ${y + cell}H${x}Z` : `M${x + cell} ${y}V${y + cell}H${x}A${cell} ${cell} 0 0 1 ${x + cell} ${y}Z`,
          m ? `M${x} ${y}H${x + cell}A${cell} ${cell} 0 0 1 ${x} ${y + cell}Z` : `M${x} ${y}H${x + cell}V${y + cell}A${cell} ${cell} 0 0 1 ${x} ${y}Z`,
          poly([[x + cell / 2, y], [x + cell, y + cell / 2], [x + cell / 2, y + cell], [x, y + cell / 2]]),
        ][k];
        items.push(((r + sx) % 2 ? B : A)(q));
      }
      return items;
    }
    case "elos": {
      const w = pick([9, 12]);
      return [A(ring(34, 50, 32, w)), B(ring(66, 50, 32, w)), A(sector(34, 50, 32, w, -80, -20))];
    }
    case "alvo": {
      const t = Math.floor(R() * 4) * 90;
      return [A(sector(50, 50, 48, 10, t, t + pick([200, 250, 290]))), B(sector(50, 50, 33, 10, t + 120, t + 120 + pick([180, 220, 270]))), A(circle(50, 50, 12))];
    }
    case "folhas": {
      const n = pick([3, 5]), spread = n === 3 ? 48 : 38;
      return Array.from({ length: n }, (_, i) => {
        const k = i - (n - 1) / 2;
        return (Math.abs(k) % 2 === (n === 3 ? 0 : 0) ? A : B)(rot(leaf, k * spread));
      });
    }
    case "pontos": {
      const items: Item[] = [], turns = pick([2, 3]);
      const n = 12;
      for (let i = 0; i < n; i++) {
        const [x, y] = pt(50, 50, 40, (360 / n) * i - 90);
        items.push((i % turns === 0 ? B : A)(circle(x, y, i % 2 ? 5 : 8.4)));
      }
      items.push(A(circle(50, 50, 13)));
      return items;
    }
    case "dobra": {
      const up = R() > 0.5, k = pick([20, 24]);
      const L = (y: number) => poly([[8, y], [50, y - k], [50, y - k + 20], [8, y + 20]]);
      const Rr = (y: number) => poly([[50, y - k], [92, y], [92, y + 20], [50, y - k + 20]]);
      const items = [A(L(30)), B(Rr(30)), A(L(55)), B(Rr(55)), A(L(80)), B(Rr(80))];
      return up ? items : rotateItems(items, 90, 50, 50);
    }
    case "cubo": {
      const o: [number, number] = [50, 50];
      const p = [-90, -30, 30, 90, 150, 210].map((d) => pt(50, 50, 48, d));
      if (a === b) return [[p[0], p[1], o, p[5]], [p[5], o, p[3], p[4]], [p[1], p[2], p[3], o]].map((f) => {
        const cx = f.reduce((t, q) => t + q[0], 0) / 4, cy = f.reduce((t, q) => t + q[1], 0) / 4;
        return A(poly(f.map(([x, y]) => [cx + (x - cx) * 0.9, cy + (y - cy) * 0.9] as [number, number])));
      });
      const items: Item[] = [
        { d: poly([p[0], p[1], o, p[5]]), fill: b },
        { d: poly([p[5], o, p[3], p[4]]), fill: a },
        { d: poly([p[1], p[2], p[3], o]), fill: mix(a, b) },
      ];
      if (R() > 0.5) items.push({ d: regular(50, 26, 9, 4, 0), fill: a });
      return items;
    }
  }
}

const SHAPE_PATH: Record<LogoSpec["shape"], { d: string; k: number; cy: number }> = {
  none: { d: "", k: 1, cy: 50 },
  circle: { d: circle(50, 50, 50), k: 0.58, cy: 50 },
  squircle: { d: rect(0, 0, 100, 100, 26), k: 0.62, cy: 50 },
  shield: { d: "M50 0C62 8 78 12 94 12V50C94 76 74 92 50 100C26 92 6 76 6 50V12C22 12 38 8 50 0Z", k: 0.6, cy: 48 },
  hexagon: { d: softPoly([-90, -30, 30, 90, 150, 210].map((d) => pt(50, 50, 53, d)), 0.14), k: 0.6, cy: 50 },
  ring: { d: ring(50, 50, 50, 5.5), k: 0.56, cy: 50 },
  scallop: { d: scallop(50, 50, 48, 14), k: 0.6, cy: 50 },
  arch: { d: "M10 100V40A40 40 0 0 1 90 40V100Z", k: 0.58, cy: 54 },
};
export const solid = (s: LogoSpec["shape"]) => s !== "none" && s !== "ring";

const LIGA = new Set(["de", "da", "do", "das", "dos", "e", "o", "a", "&", "em", "no", "na", "nos", "nas", "com", "por", "para", "pra", "ao"]);
const GENERICA = new Set("os as com para studio estúdio estudio salão salao espaço espaco ateliê atelie atelier loja clínica clinica restaurante pet shop petshop dr dra doutor doutora barbearia pizzaria padaria confeitaria doceria lanchonete bar café oficina escola curso igreja comunidade ministério banda canal dj mc time associação instituto projeto grupo família casa".split(" "));
/** Pares que viram palavra, sigla de facção ou palavrão: "Navalha de Ouro" não pode ser "NO". */
const RUIM = new Set("CU NO NA DE DA DO OS AS EU TU SE ME TE OU UM EM AO AI UI CV KK SS PT".split(" "));
const minus = (x: string) => x.toLocaleLowerCase("pt-BR");
export const initials = (name: string) => {
  // "E.C. Vila" e "J.R. Elétrica": a sigla com pontos é uma palavra só.
  const limpo = limpa(name).replace(/(?:(?<=^|\s)|(?<=\.))([A-ZÀ-Ú])\.\s?(?=[A-ZÀ-Ú]\.)/g, "$1").replace(/(?<=^|\s)([A-ZÀ-Ú]{2,3})\./g, "$1");
  // "TecCell" é TC, "LéoGamer77" é LG.
  const todas = limpo.replace(/([a-zà-ú])(?=[A-ZÀ-Ú])/g, "$1 ").split(/[\s\-_.]+/).filter((x) => x && !LIGA.has(minus(x)));
  const cap = (x = "") => ([...x].find((c) => /[\p{L}\d]/u.test(c)) ?? "").toLocaleUpperCase("pt-BR");
  // Quem abre com a própria sigla ("JM Transportes", "W&G Advogados") já escolheu as iniciais.
  const abre = todas[0] ?? "";
  if (todas.length > 1 && /^[A-ZÀ-Ú](?:&?[A-ZÀ-Ú]){1,2}$/.test(abre) && !GENERICA.has(minus(abre)) && abre !== "SOS" && (/&/.test(abre) || !/[AEIOU]/.test(abre.normalize("NFD")) || todas.slice(1).some((x) => /[a-zà-ú]/.test(x)))) return abre;
  // "Studio Aline Prado" é AP, não SA. A palavra genérica só sai quando sobram duas.
  const proprias = todas.filter((x) => !GENERICA.has(minus(x)) && /^\p{L}/u.test(x)), w = proprias.length >= 2 ? proprias : todas;
  // "Boteco 27" é B27; de "Bazar 1,99" só o B faz sentido.
  if (w[1] && /^\d/.test(w[1])) return cap(w[0]) + (/^\d{1,2}$/.test(w[1]) ? w[1] : "");
  const par = (a?: string, b?: string) => cap(a) + cap(b);
  const ruim = (x: string) => RUIM.has(x.normalize("NFD").replace(/[\u0300-\u036f]/g, "")), opcoes = [par(w[0], w[1]), w[2] && par(w[0], w[2]), par(todas[0], todas[1])].filter((x): x is string => !!x);
  const certo = opcoes.find((x) => !ruim(x)); if (certo) return certo;
  // Sem par melhor: em nome de gente ("Ana Souza") as iniciais ficam, porque são dela; só três nunca saem. "Navalha de Ouro" não é gente, e "NO" se lê "no".
  return opcoes[0]?.length === 2 && !/^(?:CU|SS|KK)$/.test(opcoes[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "")) && !/(?<!\p{L})(?:de|da|do|e)(?!\p{L})/iu.test(name) ? opcoes[0] : cap(w[0] ?? name);
};
/** Uma letra só dentro de um anel vira ©, ® ou ℗ aos olhos de quem vê. */
export const pareceRegistro = (letras: string, shape: LogoSpec["shape"]) => /^[CRP]$/i.test(letras.trim()) && (shape === "ring" || shape === "circle");

/** Símbolo numa caixa de 100×100. */
export function markItems(spec: LogoSpec, kit: Kit, p: Paint): Item[] {
  const { mark, shape } = spec;
  if (mark.type === "none") return [];
  const s = SHAPE_PATH[shape];
  const inside = solid(shape);
  const main = inside ? p.on : p.a, second = inside ? p.bIn : p.b;
  let inner: Item[] = [];
  if (mark.type === "monogram") {
    const letters = limpa(mark.text) || initials(spec.name);
    inner = textItems(kit, spec.font, letters, { size: 100, fill: main, tracking: -0.02 });
    // Em letra muito larga, duas iniciais viram uma tira ilegível: usa a letra de apoio do estilo.
    const b = boxOf(inner);
    if (b.w / b.h > 2.1 && kit.fonts.has(TAG_FONT[spec.style])) inner = textItems(kit, TAG_FONT[spec.style], letters.toLocaleUpperCase("pt-BR"), { size: 100, fill: main, tracking: -0.03 });
  } else if (mark.type === "geo") inner = geo(mark.kind, mark.seed, main, second);
  else {
    const ic = kit.icons[mark.id] ?? kit.icons.star;
    // No desenho em duas cores, o contorno fica sempre com a mais escura: evita misturas sujas.
    const [line, soft] = !inside && !p.mono && luminance(second) < luminance(main) && !p.dark ? [second, main] : [main, second];
    // Sem segunda cor que apareça, o recheio engoliria as linhas de dentro: fica só o contorno.
    if (mark.look === "duo") inner = [...(p.mono || soft === line || !ic.duo[0] ? [] : [{ d: ic.duo[0], fill: soft }]), { d: ic.duo[1], fill: line }];
    else inner = [{ d: ic[mark.look], fill: main }];
  }
  const size = 100 * s.k;
  const wide = mark.type === "monogram" ? 1.08 : 1;
  const fitted = fitInto(inner, { x: 50 - (size * wide) / 2, y: s.cy - size / 2, w: size * wide, h: size });
  return s.d ? [{ d: s.d, fill: p.a }, ...fitted] : fitted;
}

export function paintFor(c: LogoSpec["colors"], mono?: "black" | "white"): Paint {
  if (mono) {
    const a = mono === "black" ? "#000000" : "#ffffff", on = mono === "black" ? "#ffffff" : "#000000";
    // Uma tinta só, sem cinza: carimbo, corte e gravação não fazem meio-tom.
    return { a, on, b: a, bIn: on, mono: true };
  }
  const dark = "#16181d";
  const claro = contrast("#ffffff", c.primary);
  // Em fundo escuro a cor é viva e o branco some nela: o próprio fundo escreve melhor.
  const on = isDark(c.bg) && claro < 4.5 && contrast(c.bg, c.primary) > claro ? c.bg : claro >= 3 ? "#ffffff" : [c.text, c.bg].find((x) => contrast(x, c.primary) >= 3) ?? dark;
  return { dark: isDark(c.bg), a: c.primary, b: c.accent, on, bIn: contrast(c.accent, c.primary) >= 1.9 && contrast(c.accent, on) >= 1.25 ? c.accent : on };
}
