/** Página de letras do guia e a etiqueta com e sem contato: QA=1 npx vitest run qa/letras.ts */
import fs from "node:fs";
import sharp from "sharp";
import { it } from "vitest";
import { APPS, renderApp } from "@/engine/apps";
import { toSvg } from "@/engine/geom";
import { emptyBrief, propose } from "@/engine/propose";
import { serverKit } from "@/engine/server-kit";
import { FILES } from "@/server/files";
it("letras e etiqueta", async () => {
  fs.mkdirSync("qa/out", { recursive: true });
  const logos = propose({ ...emptyBrief(), name: "Panela Cheia", tagline: "marmitas", purpose: "comida", about: "marmita" }, 6), kit = serverKit();
  fs.writeFileSync("qa/out/guia.pdf", await FILES.find((f) => f.id === "guia")!.make(logos[1]));
  const casos = [{}, { product: "Escondidinho de carne seca" }, { phone: "(11) 90000-0000", link: "@panelacheia" }, { product: "Frango com batata-doce", phone: "(11) 90000-0000", link: "@panelacheia" }, { product: "Bolo de cenoura com cobertura de chocolate", phone: "(11) 90000-0000 ou 91111-1111", link: "panelacheiamarmitas.com.br/cardapio" }, { link: "@panelacheia" }];
  const { w, h } = APPS.etiqueta, W = 480, H = (W * h) / w;
  const peças = await Promise.all(casos.map(async (contact, i) => ({ input: await sharp(Buffer.from(toSvg(renderApp("etiqueta", { ...logos[i], contact: contact as never }, kit)))).resize(W - 24).png().toBuffer(), left: (i % 3) * W + 12, top: Math.round(Math.floor(i / 3) * H + 12) })));
  await sharp({ create: { width: W * 3, height: Math.round(H * 2 + 12), channels: 3, background: "#b9c6cc" } }).composite(peças).png().toFile("qa/out/etiquetas.png");
}, 60_000);
