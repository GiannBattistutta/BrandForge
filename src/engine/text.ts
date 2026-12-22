import svgpath from "svgpath";
import type { Kit } from "./kit";
import { boxOf, type Item } from "./geom";

type Opts = { size: number; tracking?: number; fill: string };
type Placed = { d: string; x: number; adv: number };

function glyphs(kit: Kit, fontId: string, str: string, size: number, tracking = 0): { list: Placed[]; width: number } {
  const font = kit.fonts.get(fontId);
  if (!font) throw new Error(`Fonte não carregada: ${fontId}`);
  const k = size / font.unitsPerEm;
  const gs = font.stringToGlyphs(str);
  let x = 0;
  const list: Placed[] = [];
  gs.forEach((g, i) => {
    const adv = (g.advanceWidth ?? 0) * k;
    list.push({ d: g.getPath(x, 0, size).toPathData(2), x, adv });
    x += adv + (i < gs.length - 1 ? font.getKerningValue(g, gs[i + 1]) * k + tracking * size : 0);
  });
  return { list, width: x };
}
/** Texto em contornos, com a linha de base em y=0. */
export function textItems(kit: Kit, fontId: string, str: string, o: Opts): Item[] {
  const d = glyphs(kit, fontId, str, o.size, o.tracking).list.map((g) => g.d).filter(Boolean).join("");
  return d ? [{ d, fill: o.fill }] : [];
}
/** Texto sobre um arco. `top` lê no sentido horário por cima; senão, por baixo e em pé. */
export function arcText(kit: Kit, fontId: string, str: string, o: Opts & { cx: number; cy: number; r: number; top: boolean }): Item[] {
  const { list, width } = glyphs(kit, fontId, str, o.size, o.tracking);
  const dir = o.top ? 1 : -1;
  const out: string[] = [];
  for (const g of list) {
    if (!g.d) continue;
    const mid = g.x + g.adv / 2 - width / 2;
    const deg = ((dir * mid) / o.r) * (180 / Math.PI);
    out.push(svgpath(g.d).abs().unarc().translate(-(g.x + g.adv / 2) + o.cx, o.cy - dir * o.r).rotate(deg, o.cx, o.cy).round(2).toString());
  }
  return out.length ? [{ d: out.join(""), fill: o.fill }] : [];
}
export const textWidth = (kit: Kit, fontId: string, str: string, size: number, tracking = 0) => glyphs(kit, fontId, str, size, tracking).width;
export const hasGlyphs = (kit: Kit, fontId: string, str: string) => [...str].every((c) => c === " " || (kit.fonts.get(fontId)?.charToGlyphIndex(c) ?? 0) > 0);
export const inkBox = boxOf;
