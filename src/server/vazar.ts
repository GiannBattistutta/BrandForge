import "server-only";
import nucleo from "paper/dist/paper-core";
import svgpath from "svgpath";
import type { Item, Scene } from "@/engine/geom";
import { luminance } from "@/engine/color";

// Só o servidor carrega a biblioteca de curvas: ela não pesa no celular de quem cria.
type Curva = { pathData: string; unite(o: Curva | undefined, x: object): Curva; subtract(o: Curva, x: object): Curva; isEmpty(): boolean };
type Paper = { setup(size: [number, number]): void; CompoundPath: new (o: object) => Curva };
const P = nucleo as unknown as Paper;
P.setup([1, 1]);

/** As letras vêm com contornos sem o "Z" final. Pintar não muda nada, mas no recorte a última curva virava reta. */
const fechado = (d: string) => svgpath(d).abs().unarc().toString().replace(/([^Zz\s])\s*(?=M|$)/g, "$1Z");

/** Recorta de verdade o que está pintado na cor do papel. Carimbo, bordado e vinil recebem uma tinta só,
 *  e o fundo aparece por dentro das letras e do símbolo. */
export function vazar(s: Scene, tinta: string): Scene {
  const isInk = (i: Item) => Math.abs(luminance(i.fill) - luminance(tinta)) < 0.5;
  const curva = (d: string) => new P.CompoundPath({ pathData: fechado(d), fillRule: "nonzero", insert: false });
  let out: Curva | undefined;
  for (const i of s.items) {
    const c = curva(i.d);
    if (isInk(i)) out = out ? out.unite(c, { insert: false }) : c.unite(undefined, { insert: false });
    else if (out) out = out.subtract(c, { insert: false });
  }
  return { ...s, items: out && !out.isEmpty() ? [{ d: svgpath(out.pathData).abs().round(2).toString(), fill: tinta }] : [] };
}
