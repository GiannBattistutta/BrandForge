/** As 4 primeiras opções de vários pedidos, lado a lado: QA=1 npx vitest run qa/folha.ts */
import fs from "node:fs";
import sharp from "sharp";
import { it } from "vitest";
import { toSvg } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { toBrief, understand } from "@/engine/interview";
import { propose } from "@/engine/propose";
import { serverKit } from "@/engine/server-kit";
const PEDIDOS: [string, string][] = [
  ["Zé Burguer", "hamburgueria"], ["JM Transportes", "faço frete e mudança"], ["Barbearia Navalha de Ouro", "barbearia, quero dourado e preto"], ["Dona Cida", "marmitas caseiras"], ["E.C. Vila Nova", "time de futebol do bairro, vermelho"], ["Churrasco dos Primos", "churrasco da família"], ["Studio Ana Beatriz", "manicure, quero lilás"], ["Casa do Construtor", "material de construção, não quero azul"],
  ["LéoGamer77", "canal de games"], ["Assembleia de Deus Betel", "igreja"], ["Vinhas do Sul", "vinho artesanal, cor vinho"], ["Bella Decor", "decoração de festas rosa e dourado"], ["Vó Lourdes", "bolo caseiro, nada de rosa"], ["Rex & Cia", "adestro cachorros, amarelo"], ["D'Ávila Imóveis", "compra, venda e aluguel de imóveis"], ["Coral Vozes da Serra", "coral, bege e marrom"],
];
it("folha", async () => {
  fs.mkdirSync("qa/out", { recursive: true }); const W = 250, H = 170, kit = serverKit(), parte = 8;
  for (let p = 0; p * parte < PEDIDOS.length; p++) {
    const xs = PEDIDOS.slice(p * parte, (p + 1) * parte), peças = (await Promise.all(xs.map(async ([name, about], r) => {
      const a = understand(about), logos = propose(toBrief({ ...a, name, purpose: a.purpose ?? "loja" }), 6);
      return Promise.all(logos.map(async (s, c) => ({ input: await sharp(Buffer.from(toSvg(renderLogo(s, kit, { bg: true, pad: 0.12 })))).resize(W - 10, H - 10, { fit: "contain", background: s.colors.bg }).png().toBuffer(), left: c * W + 5, top: r * H + 5 })));
    }))).flat();
    await sharp({ create: { width: W * 6, height: H * xs.length, channels: 3, background: "#b9c6cc" } }).composite(peças).png().toFile(`qa/out/folha-${p + 1}.png`);
  }
}, 60_000);
