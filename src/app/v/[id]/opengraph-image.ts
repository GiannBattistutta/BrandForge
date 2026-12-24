import sharp from "sharp";
import { fitInto, rect, toSvg, type Item } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { serverKit } from "@/engine/server-kit";
import { verVotacao } from "@/server/votos";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Opções de logo para votar";
/** A figura que aparece no WhatsApp: as opções lado a lado, para dar vontade de abrir. */
export default async function Imagem({ params }: { params: Promise<{ id: string }> }) {
  const opcoes = await verVotacao((await params).id).then((v) => v.opcoes, () => []);
  const linhas = opcoes.length > 2 ? 2 : 1, h = (630 - 40 - (linhas - 1) * 24) / linhas;
  const items: Item[] = opcoes.flatMap((s, i) => {
    const naLinha = opcoes.length === 3 && i === 2 ? 1 : 2, w = (1200 - 40 - (naLinha - 1) * 24) / naLinha;
    const x = 20 + (naLinha === 1 ? 0 : (i % 2) * (w + 24)), y = 20 + Math.floor(i / 2) * (h + 24);
    return [{ d: rect(x, y, w, h, 28), fill: s.colors.bg }, ...fitInto(renderLogo(s, serverKit(), { pad: 0 }).items, { x: x + w * 0.12, y: y + h * 0.17, w: w * 0.76, h: h * 0.66 })];
  });
  const png = await sharp(Buffer.from(toSvg({ w: 1200, h: 630, items, bg: "#cfe6f5" }, ' width="1200" height="630"'))).png({ palette: true }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=3600" } });
}
