import "server-only";
import sharp from "sharp";
import { fitInto, rect, toSvg, type Item } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { serverKit } from "@/engine/server-kit";
import type { LogoSpec } from "@/engine/types";

export const FOLHA = { width: 1200, height: 630 };
/** Até quatro logos lado a lado: a figura que aparece quando alguém manda o link no WhatsApp. */
export async function folhaDeLogos(logos: LogoSpec[], guardar = "public, max-age=3600") {
  const linhas = logos.length > 2 ? 2 : 1, h = (630 - 40 - (linhas - 1) * 24) / linhas;
  const items: Item[] = logos.flatMap((s, i) => {
    const naLinha = logos.length === 3 && i === 2 ? 1 : 2, w = (1200 - 40 - (naLinha - 1) * 24) / naLinha;
    const x = 20 + (naLinha === 1 ? 0 : (i % 2) * (w + 24)), y = 20 + Math.floor(i / 2) * (h + 24);
    return [{ d: rect(x, y, w, h, 28), fill: s.colors.bg }, ...fitInto(renderLogo(s, serverKit(), { pad: 0 }).items, { x: x + w * 0.12, y: y + h * 0.17, w: w * 0.76, h: h * 0.66 })];
  });
  const png = await sharp(Buffer.from(toSvg({ w: 1200, h: 630, items, bg: "#cfe6f5" }, ' width="1200" height="630"'))).png({ palette: true }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": guardar } });
}
