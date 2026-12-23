import sharp from "sharp";
import { expect, it } from "vitest";
import { toSvg, type Scene } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { emptyBrief, propose } from "@/engine/propose";
import { serverKit } from "@/engine/server-kit";
import { FONTS, LAYOUTS, SHAPES, type LogoSpec } from "@/engine/types";
import { vazar } from "@/server/vazar";

const kit = serverKit();
const base = propose({ ...emptyBrief(), name: "Açaí & Bobó", tagline: "desde 2026", purpose: "comida" }, 1)[0];
const pixels = (s: Scene, bg: string) => sharp(Buffer.from(toSvg({ ...s, bg }))).resize({ width: 500 }).flatten({ background: bg }).greyscale().raw().toBuffer();
/** O recorte sobre papel tem de parecer igual à versão pintada, e usar uma tinta só. */
async function confere(s: LogoSpec, nome: string, v: "black" | "white" = "black") {
  const tinta = v === "black" ? "#000000" : "#ffffff", papel = v === "black" ? "#ffffff" : "#000000";
  const antes = renderLogo(s, kit, { variant: v }), depois = vazar(antes, tinta);
  expect(new Set(depois.items.map((i) => i.fill)), nome).toEqual(new Set([tinta]));
  const [a, b] = await Promise.all([pixels(antes, papel), pixels(depois, papel)]);
  let dif = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 128) dif++;
  expect(dif / a.length, nome).toBeLessThan(0.0002);
}
it("vaza em toda letra, inclusive as cursivas que se cruzam", async () => { for (const f of FONTS) for (const layout of ["badge", "block"] as const) await confere({ ...base, font: f.id, layout, shape: "circle" }, `${f.id} ${layout}`); }, 60_000);
it("vaza em toda montagem e forma, em preto e em branco", async () => {
  for (const layout of LAYOUTS) for (const shape of SHAPES) for (const v of ["black", "white"] as const) for (const mark of [base.mark, { type: "monogram", text: "" }, { type: "geo", kind: "elos", seed: 7 }] as LogoSpec["mark"][]) await confere({ ...base, layout, shape, mark }, `${layout} ${shape} ${v} ${mark.type}`, v);
}, 60_000);
