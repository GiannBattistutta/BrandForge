// Folha de contato: npx tsx não é necessário, roda pelo vitest (QA=1 npx vitest run qa/sheet.ts)
import fs from "node:fs";
import sharp from "sharp";
import { test, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { serverKit } from "../src/engine/server-kit";
import { propose, emptyBrief } from "../src/engine/propose";
import { PURPOSES } from "../src/engine/purposes";
import { renderLogo } from "../src/engine/logo";
import { APP_KINDS, renderApp } from "../src/engine/apps";
import { toSvg, type Scene } from "../src/engine/geom";

async function sheet(scenes: Scene[], cols: number, file: string, cw = 360, ch = 250) {
  const comps = await Promise.all(scenes.map(async (s, i) => ({
    input: await sharp(Buffer.from(toSvg(s))).resize({ width: cw - 20, height: ch - 20, fit: "contain", background: s.bg ?? "#ffffff" }).png().toBuffer(),
    left: (i % cols) * cw + 10, top: Math.floor(i / cols) * ch + 10,
  })));
  await sharp({ create: { width: cols * cw, height: Math.ceil(scenes.length / cols) * ch, channels: 3, background: "#c9ced6" } }).composite(comps).png().toFile(file);
}
test("folhas de contato", async () => {
  fs.mkdirSync("qa/out", { recursive: true });
  const kit = serverKit();
  const all: Scene[] = [];
  for (const p of PURPOSES) for (const s of propose({ ...emptyBrief(), name: p.example, tagline: p.exampleTag, purpose: p.id }, 6)) all.push(renderLogo(s, kit, { bg: true }));
  await sheet(all.slice(0, 48), 6, "qa/out/logos1.png");
  await sheet(all.slice(48), 6, "qa/out/logos2.png");
  const s = propose({ ...emptyBrief(), name: "Dona Pitanga", tagline: "doces da casa", purpose: "comida" }, 3);
  await sheet(APP_KINDS.flatMap((k) => [renderApp(k, s[0], kit), renderApp(k, s[2], kit)]), 6, "qa/out/apps.png");
}, 120000);
