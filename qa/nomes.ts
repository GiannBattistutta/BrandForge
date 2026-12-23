// Nomes difíceis em todas as montagens: QA=1 npx vitest run qa/nomes.ts (saída em qa/out/nomes.png)
import fs from "node:fs";
import sharp from "sharp";
import { test } from "vitest";
import { toSvg } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { emptyBrief, propose } from "@/engine/propose";
import { serverKit } from "@/engine/server-kit";
import { LAYOUTS } from "@/engine/types";

const NOMES = ["É", "7", "Açaí & Cia.", "Supercalifragilisticexpialidoce", "Associação dos Moradores da Vila São Jo", "Zé 🍕 Pizza", "4 Patas", "Ótica Visão 20/20"];
test("nomes difíceis", async () => {
  fs.mkdirSync("qa/out", { recursive: true });
  const kit = serverKit(), W = 380, H = 230;
  const tiles = await Promise.all(NOMES.flatMap((name, r) => {
    const s = propose({ ...emptyBrief(), name, tagline: r % 2 ? "" : "desde 2026", purpose: "loja" }, 1)[0];
    return LAYOUTS.map(async (layout, c) => ({
      input: await sharp(Buffer.from(toSvg(renderLogo({ ...s, name, layout, shape: layout === "badge" ? "circle" : "none" }, kit, { bg: true })))).resize(W - 16, H - 16, { fit: "contain", background: "#fff" }).png().toBuffer(),
      left: c * W + 8, top: r * H + 8,
    }));
  }));
  await sharp({ create: { width: W * LAYOUTS.length, height: H * NOMES.length, channels: 3, background: "#c9ced6" } }).composite(tiles).png().toFile("qa/out/nomes.png");
}, 60_000);
