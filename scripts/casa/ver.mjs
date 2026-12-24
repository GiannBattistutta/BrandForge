// Folha de conferência: node scripts/casa/ver.mjs bichos [id id ...] (ou: acervo cat dog, para ver os vizinhos do Phosphor)  → qa/out/casa/<arquivo>.png e as medidas de cada desenho.
import fs from "node:fs";
import sharp from "sharp";
import { finos } from "./medida.mjs";
import { fazer } from "./montador.mjs";
const [arq, ...ids] = process.argv.slice(2), acervo = arq === "acervo" ? JSON.parse(fs.readFileSync("public/kit/icons.json", "utf8")) : null;
const lista = acervo ? ids.map((id) => ({ id })) : (await import(`./${arq}.mjs`)).default.filter((d) => !ids.length || ids.includes(d.id));
fs.mkdirSync("qa/out/casa", { recursive: true });

const L = 1060, H = 250, linhas = [];
for (const [i, d] of lista.entries()) {
  const r = acervo ? { ...acervo[d.id], erros: [] } : await fazer(d), y = i * H, [f, l, s] = [r.fill, r.line, r.duo], g = (x, k, dentro) => `<g transform="translate(${x} ${y + 12}) scale(${k})">${dentro}</g>`, duo = `<path fill="#ffb22e" d="${s[0]}"/><path fill="#0b3d2e" d="${s[1]}"/>`;
  linhas.push(`<rect x="0" y="${y + H - 1}" width="${L}" height="1" fill="#ccc"/>`, g(10, 0.86, `<path d="${f}"/>`), g(250, 0.86, `<path d="${l}"/>`), g(490, 0.86, duo), g(740, 0.25, `<path d="${f}"/>`), g(820, 0.25, `<path d="${l}"/>`), g(900, 0.25, duo), g(740, 0.125, `<path transform="translate(0 700)" d="${f}"/>`), g(820, 0.125, `<path transform="translate(0 700)" d="${l}"/>`), `<rect x="900" y="${y + 90}" width="140" height="130" fill="#0b3d2e"/>`, g(915, 0.42, `<path fill="#fff" transform="translate(0 200)" d="${f}"/>`), `<text x="740" y="${y + 215}" font-size="16" font-family="Arial">${d.id}</text>`);
  const m = {}; for (const [k, p] of [["cheio", f], ["contorno", l], ["duas cores", s[1]]]) m[k] = await finos(p);
  const ruins = Object.entries(m).flatMap(([k, z]) => [z.fio > 40 && `${k}: fio fino (${z.fio})`, z.fresta > 170 && `${k}: fresta fina (${z.fresta})`, (z.caixa[0] < 6 || z.caixa[1] < 6 || z.caixa[2] > 249 || z.caixa[3] > 249) && `${k}: passa da borda ${z.caixa}`, Math.max(z.caixa[2] - z.caixa[0], z.caixa[3] - z.caixa[1]) < 196 && `${k}: pequeno ${z.caixa}`].filter(Boolean));
  console.log(`${d.id}: ${[...r.erros, ...ruins].join("; ") || "ok"} | tinta ${m.cheio.tinta}% | ${(JSON.stringify([f, l, s]).length / 1000).toFixed(1)} KB`);
}
const saida = `qa/out/casa/${arq}${ids.length ? `-${ids.join("-").slice(0, 60)}` : ""}.png`;
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${lista.length * H}"><rect width="100%" height="100%" fill="#fff"/>${linhas.join("")}</svg>`), { unlimited: true }).png().toFile(saida);
console.log(saida);
