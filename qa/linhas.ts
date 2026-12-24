// Nomes em duas linhas, com acento. Uso: QA=1 npx vitest run qa/linhas.ts (saída em qa/out/linhas.png)
import fs from "node:fs";
import sharp from "sharp";
import { it } from "vitest";
import { serverKit } from "@/engine/server-kit";
import { fitInto, rect, toSvg } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { emptyBrief, propose } from "@/engine/propose";
import { FONTS } from "@/engine/types";
it("linhas", async () => {
  const kit = serverKit(), [b] = propose({ ...emptyBrief(), name: "X" }, 1), W = 230, H = 130, C = 8;
  const casos = FONTS.flatMap((f) => [["Açougue do Júlio Gêmeo", "upper"], ["Lara e Tomás Gusmão", "upper"]].map(([name, letterCase]) => ({ ...b, name, letterCase: letterCase as "upper", font: f.id, layout: "stacked" as const, mark: { type: "none" as const }, tracking: 0.1, tagline: "", detail: "none" as const, colors: { primary: "#0b3d2e", accent: "#0b3d2e", text: "#0b3d2e", bg: "#ffffff" } })));
  const items = casos.flatMap((s, i) => { const x = (i % C) * W, y = Math.floor(i / C) * H; return [{ d: rect(x + 3, y + 3, W - 6, H - 6, 8), fill: "#fff" }, ...fitInto(renderLogo(s, kit, { pad: 0 }).items, { x: x + 20, y: y + 16, w: W - 40, h: H - 32 })]; });
  fs.mkdirSync("qa/out", { recursive: true });
  await sharp(Buffer.from(toSvg({ w: W * C, h: H * Math.ceil(casos.length / C), items, bg: "#cfe6f5" }, ` width="${W * C}" height="${H * Math.ceil(casos.length / C)}"`))).png().toFile("qa/out/linhas.png");
});
