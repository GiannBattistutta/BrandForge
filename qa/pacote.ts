import fs from "node:fs";
import sharp from "sharp";
import { it } from "vitest";
import { unzipSync } from "fflate";
import { emptyBrief, propose } from "@/engine/propose";
import { buildSample, buildZip } from "@/server/files";
/** Gera um pacote completo em qa/out/pacote para conferir a olho. */
it("pacote", async () => {
  const spec = propose({ ...emptyBrief(), name: "Navalha Fina", tagline: "barbearia de bairro", purpose: "beleza", styles: ["classico"] }, 1)[0];
  spec.contact = { name: "Rafael Azevedo", role: "Barbeiro", phone: "(11) 90000-0000", link: "@navalhafina", product: "Pomada modeladora" };
  fs.rmSync("qa/out/pacote", { recursive: true, force: true });
  for (const [n, b] of Object.entries(unzipSync(await buildZip(spec, "kit")))) { const p = `qa/out/pacote/${n.split("/").slice(1).join("/")}`; fs.mkdirSync(p.slice(0, p.lastIndexOf("/")), { recursive: true }); fs.writeFileSync(p, b); }
  fs.writeFileSync("qa/out/pacote/amostra.png", await buildSample(spec));
  const W = 420, H = 300, f = ["logo/logo", "versoes/logo-para-fundo-escuro", "versoes/logo-preto", "versoes/logo-branco", "simbolo/simbolo", "aplicacoes/avatar", "aplicacoes/capa-youtube", "aplicacoes/capa-facebook", "aplicacoes/cartao", "aplicacoes/verso", "aplicacoes/assinatura", "aplicacoes/etiqueta"];
  const tiles = await Promise.all(f.map(async (n, i) => ({ input: await sharp(`qa/out/pacote/${n.replace(/[^/]+$/, (x) => `navalha-fina-${x}`)}.png`).resize(W - 20, H - 20, { fit: "contain", background: "#00000000" }).png().toBuffer(), left: (i % 4) * W + 10, top: Math.floor(i / 4) * H + 10 })));
  await sharp({ create: { width: W * 4, height: H * 3, channels: 3, background: "#b9c6cc" } }).composite(tiles).png().toFile("qa/out/pacote.png");
}, 60_000);
