import svgpath from "svgpath";

/** Uma forma preenchida. Tudo no motor vira lista de formas: SVG, PNG e PDF saem da mesma cena. */
export type Item = { d: string; fill: string; opacity?: number;
  /** Só em texto: altura de leitura (maiúscula, ou a minúscula equivalente) nas medidas da cena, e de que parte é. */
  cap?: number; parte?: "nome" | "frase";
  /** Caixa já medida. Acompanha a forma quando ela muda de lugar ou tamanho, para não medir as curvas de novo. */
  caixa?: Box };
export type Scene = { w: number; h: number; items: Item[]; bg?: string | null };
export type Box = { x: number; y: number; w: number; h: number };

const cache = new Map<string, Box>();

/** Caixa exata (com extremos das curvas) de um path. */
export function bbox(d: string): Box {
  const hit = cache.get(d);
  if (hit) return hit;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number) => {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  };
  svgpath(d).abs().unarc().unshort().iterate((s, _i, cx, cy) => {
    const c = s[0];
    const n = s.slice(1) as number[];
    if (c === "M" || c === "L") add(n[0], n[1]);
    else if (c === "H") add(n[0], cy);
    else if (c === "V") add(cx, n[0]);
    else if (c === "Q") {
      add(n[2], n[3]);
      for (const [p0, p1, p2, axis] of [[cx, n[0], n[2], 0], [cy, n[1], n[3], 1]] as const) {
        const den = p0 - 2 * p1 + p2;
        const t = den ? (p0 - p1) / den : -1;
        if (t > 0 && t < 1) {
          const v = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
          if (axis) add(cx, v); else add(v, cy);
        }
      }
    } else if (c === "C") {
      add(n[4], n[5]);
      for (const [p0, p1, p2, p3, axis] of [[cx, n[0], n[2], n[4], 0], [cy, n[1], n[3], n[5], 1]] as const) {
        const a = -p0 + 3 * p1 - 3 * p2 + p3, b = 2 * (p0 - 2 * p1 + p2), k = p1 - p0;
        const roots = Math.abs(a) < 1e-9 ? (b ? [-k / b] : []) : (() => {
          const q = b * b - 4 * a * k;
          return q < 0 ? [] : [(-b + Math.sqrt(q)) / (2 * a), (-b - Math.sqrt(q)) / (2 * a)];
        })();
        for (const t of roots) if (t > 0 && t < 1) {
          const u = 1 - t;
          const v = u ** 3 * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t ** 3 * p3;
          if (axis) add(cx, v); else add(v, cy);
        }
      }
    }
  });
  const b = x0 === Infinity ? { x: 0, y: 0, w: 0, h: 0 } : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  if (cache.size > 4000) cache.clear();
  cache.set(d, b);
  return b;
}
export function boxOf(items: Item[]): Box {
  const bs = items.map((i) => (i.caixa ??= bbox(i.d))).filter((b) => b.w || b.h);
  if (!bs.length) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
}
export const transformD = (d: string, s: number, dx: number, dy: number) =>
  svgpath(d).abs().unarc().scale(s).translate(dx, dy).round(2).toString();
export const place = (items: Item[], s: number, dx: number, dy: number): Item[] =>
  items.map((i) => ({ ...i, d: transformD(i.d, s, dx, dy), ...(i.cap ? { cap: i.cap * s } : {}), ...(i.caixa ? { caixa: { x: i.caixa.x * s + dx, y: i.caixa.y * s + dy, w: i.caixa.w * s, h: i.caixa.h * s } } : {}) }));
export const rotateItems = (items: Item[], deg: number, cx: number, cy: number): Item[] =>
  items.map((i) => ({ ...i, caixa: undefined, d: svgpath(i.d).abs().unarc().rotate(deg, cx, cy).round(2).toString() }));
/** Escala e centraliza itens dentro de uma caixa. */
export function fitInto(items: Item[], box: Box): Item[] {
  const b = boxOf(items);
  if (!b.w || !b.h) return items;
  const s = Math.min(box.w / b.w, box.h / b.h);
  return place(items, s, box.x + (box.w - b.w * s) / 2 - b.x * s, box.y + (box.h - b.h * s) / 2 - b.y * s);
}

// Formas básicas. Buracos usam sentido contrário (regra nonzero, igual em SVG e PDF).
const r2 = (n: number) => Math.round(n * 100) / 100;
/** `reverse` desenha no sentido contrário, para vazar o que está por baixo no mesmo caminho. */
export const rect = (x: number, y: number, w: number, h: number, r = 0, reverse = false) => {
  r = Math.min(r, w / 2, h / 2);
  if (reverse) return `M${r2(x + r)} ${r2(y)}A${r} ${r} 0 0 0 ${r2(x)} ${r2(y + r)}V${r2(y + h - r)}A${r} ${r} 0 0 0 ${r2(x + r)} ${r2(y + h)}H${r2(x + w - r)}A${r} ${r} 0 0 0 ${r2(x + w)} ${r2(y + h - r)}V${r2(y + r)}A${r} ${r} 0 0 0 ${r2(x + w - r)} ${r2(y)}Z`;
  if (!r) return `M${r2(x)} ${r2(y)}H${r2(x + w)}V${r2(y + h)}H${r2(x)}Z`;
  return `M${r2(x + r)} ${r2(y)}H${r2(x + w - r)}A${r} ${r} 0 0 1 ${r2(x + w)} ${r2(y + r)}V${r2(y + h - r)}A${r} ${r} 0 0 1 ${r2(x + w - r)} ${r2(y + h)}H${r2(x + r)}A${r} ${r} 0 0 1 ${r2(x)} ${r2(y + h - r)}V${r2(y + r)}A${r} ${r} 0 0 1 ${r2(x + r)} ${r2(y)}Z`;
};
export const circle = (cx: number, cy: number, r: number, reverse = false) => {
  const f = reverse ? 0 : 1;
  return `M${r2(cx - r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 0 ${f} ${r2(cx + r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 0 ${f} ${r2(cx - r)} ${r2(cy)}Z`;
};
export const ring = (cx: number, cy: number, r: number, w: number) => circle(cx, cy, r) + circle(cx, cy, r - w, true);
export const poly = (pts: [number, number][]) => `M${pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join("L")}Z`;
export const regular = (cx: number, cy: number, r: number, n: number, rot = -90) =>
  poly(Array.from({ length: n }, (_, i) => {
    const a = ((rot + (360 / n) * i) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }));
/** Polígono de cantos arredondados por curvas quadráticas. */
export function softPoly(pts: [number, number][], k = 0.18) {
  const n = pts.length;
  const mix = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let d = "";
  for (let i = 0; i < n; i++) {
    const p = pts[i], prev = pts[(i + n - 1) % n], next = pts[(i + 1) % n];
    const a = mix(p, prev, k), b = mix(p, next, k);
    d += `${i ? "L" : "M"}${r2(a[0])} ${r2(a[1])}Q${r2(p[0])} ${r2(p[1])} ${r2(b[0])} ${r2(b[1])}`;
  }
  return d + "Z";
}
export function scallop(cx: number, cy: number, r: number, n: number, depth = 0.09) {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const rr = i % 2 ? r * (1 + depth * 0.2) : r * (1 - depth);
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  });
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const e = pts[(i * 2 + 2) % pts.length];
    const rad = (Math.PI * r) / n;
    d += `A${r2(rad)} ${r2(rad)} 0 0 1 ${r2(e[0])} ${r2(e[1])}`;
  }
  return d + "Z";
}
export function toSvg(s: Scene, attrs = "") {
  const esc = (v: string) => v.replace(/[^#a-zA-Z0-9(),.% ]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(s.w)} ${r2(s.h)}"${attrs}>` +
    (s.bg ? `<path fill="${esc(s.bg)}" d="${rect(0, 0, s.w, s.h)}"/>` : "") +
    s.items.map((i) => `<path fill="${esc(i.fill)}"${i.opacity != null ? ` fill-opacity="${i.opacity}"` : ""} d="${i.d}"/>`).join("") + `</svg>`;
}
