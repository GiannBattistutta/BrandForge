// 24 opções por tipo de logo, para achar símbolo sem relação e combinação feia.
// QA=1 npx vitest run qa/tipos.ts (saída em qa/out/tipos/<tipo>.png e .json, na mesma ordem: esquerda para a direita, de cima para baixo)
import fs from "node:fs";
import sharp from "sharp";
import { test } from "vitest";
import { toSvg } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { emptyBrief, propose } from "@/engine/propose";
import { PURPOSES } from "@/engine/purposes";
import { serverKit } from "@/engine/server-kit";

/** Dois casos por tipo: um nome que não revela o ramo e um que revela. */
const CASOS: Record<string, [string, string][]> = {
  loja: [["Bela Vista", ""], ["Ferragens do Zeca", "tudo para sua obra"]],
  comida: [["Dona Lurdes", "feito em casa"], ["Pastel da Praça", "desde 1998"]],
  beleza: [["Studio Aline Prado", ""], ["Depil Center", "depilação a laser"]],
  canal: [["Rafa Explica", ""], ["Cozinha de Garagem", "receitas toda semana"]],
  musica: [["Os Vizinhos", ""], ["DJ Marola", "house e brasilidades"]],
  evento: [["Festa da Rua 7", "12 de junho"], ["Congresso Verde", "sustentabilidade em pauta"]],
  app: [["Contaí", ""], ["Entrega Já", "entregas no bairro"]],
  ong: [["Mãos Dadas", ""], ["SOS Rio Limpo", "proteção das águas"]],
  profissional: [["Marina Couto", ""], ["Tavares e Filhos", "serviços elétricos"]],
  pessoal: [["Júlia e Caio", ""], ["Família Andrade", "churrasco de domingo"]],
  pet: [["Patas da Vila", "banho e tosa"], ["Bicho Mimado", ""]],
};
test("opções por tipo", async () => {
  const out = "qa/out/tipos", kit = serverKit(), W = 330, H = 230, cols = 6;
  fs.mkdirSync(out, { recursive: true });
  for (const p of PURPOSES) {
    const specs = (CASOS[p.id] ?? [[p.example, p.exampleTag]]).flatMap(([name, tagline]) => propose({ ...emptyBrief(), name, tagline, purpose: p.id }, 12));
    const tiles = await Promise.all(specs.map(async (s, i) => {
      const scene = renderLogo(s, kit, { bg: true });
      return { input: await sharp(Buffer.from(toSvg(scene))).resize(W - 16, H - 16, { fit: "contain", background: scene.bg ?? "#fff" }).png().toBuffer(), left: (i % cols) * W + 8, top: Math.floor(i / cols) * H + 8 };
    }));
    await sharp({ create: { width: W * cols, height: H * Math.ceil(specs.length / cols), channels: 3, background: "#c9ced6" } }).composite(tiles).png().toFile(`${out}/${p.id}.png`);
    fs.writeFileSync(`${out}/${p.id}.json`, JSON.stringify(specs.map((s, i) => ({ n: i + 1, linha: Math.floor(i / cols) + 1, coluna: (i % cols) + 1, nome: s.name, estilo: s.style, montagem: s.layout, forma: s.shape, simbolo: s.mark, letra: s.font, cores: s.colors })), null, 1));
  }
}, 120_000);
