// Mostra os logos de exemplo de cada página de tipo. Uso: QA=1 npx vitest run qa/paginas.ts (saída em qa/out/paginas-1.png e -2.png)
import fs from "node:fs";
import sharp from "sharp";
import { it } from "vitest";
import { exemplosDe, TIPOS } from "@/lib/tipos";
import { folhaDeLogos } from "@/server/folha";
it("folhas", async () => {
  fs.mkdirSync("qa/out", { recursive: true });
  const W = 600, H = 315, metade = Math.ceil(TIPOS.length / 2);
  for (const [n, parte] of [TIPOS.slice(0, metade), TIPOS.slice(metade)].entries()) {
    const imgs = await Promise.all(parte.map(async (t) => sharp(Buffer.from(await (await folhaDeLogos(exemplosDe(t, 0, 4))).arrayBuffer())).resize(W, H).toBuffer()));
    await sharp({ create: { width: W * 3, height: H * Math.ceil(imgs.length / 3), channels: 3, background: "#fff" } }).composite(imgs.map((input, i) => ({ input, left: (i % 3) * W, top: Math.floor(i / 3) * H }))).png().toFile(`qa/out/paginas-${n + 1}.png`);
  }
}, 60_000);
