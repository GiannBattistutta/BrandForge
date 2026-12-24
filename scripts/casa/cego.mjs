// Prova cega: node scripts/casa/cego.mjs  → qa/out/casa/cego-1.png... com números no lugar dos nomes, e a resposta em cego.json.
// Só alguns: SO="cobra trigo" node scripts/casa/cego.mjs 7   (o número muda a ordem). Quem olha não pode ver o cego.json.
// Alguns símbolos do Phosphor entram no meio, como controle: se ninguém os reconhece, o problema é de quem olha.
import fs from "node:fs";
import sharp from "sharp";
import { fazer } from "./montador.mjs";
const kit = JSON.parse(fs.readFileSync("public/kit/icons.json", "utf8")), CONTROLE = ["cow", "carrot", "scissors", "sailboat", "anchor", "stethoscope", "guitar"];
const casa = []; for (const f of ["bichos", "beleza", "comida", "vida"]) for (const d of (await import(`./${f}.mjs`)).default) if (!process.env.SO || process.env.SO.split(" ").includes(d.id)) casa.push([d.id, await fazer(d)]);
// Embaralha sempre do mesmo jeito, para dar para comparar uma rodada com a outra.
const ordem = [...casa, ...CONTROLE.map((id) => [id, kit[id]])].map((x) => [[...x[0]].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261 ^ Number(process.argv[2] ?? 1)), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const COL = 3, POR = 12, W = 470, H = 230, chave = {}; fs.mkdirSync("qa/out/casa", { recursive: true });
for (let f = 0; f * POR < ordem.length; f++) {
  const g = ordem.slice(f * POR, (f + 1) * POR).map(([id, r], i) => { const n = f * POR + i + 1, x = (i % COL) * W, y = Math.floor(i / COL) * H; chave[n] = id; return `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#fff" stroke="#bbb"/><text x="${x + 10}" y="${y + 26}" font-size="20" font-family="Arial" fill="#777">${n}</text><g transform="translate(${x + 50} ${y + 30}) scale(.66)"><path d="${r.fill}"/></g><g transform="translate(${x + 235} ${y + 30}) scale(.66)"><path d="${r.line}"/></g><g transform="translate(${x + 418} ${y + 92}) scale(.14)"><path d="${r.fill}"/></g>`; });
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${COL * W}" height="${Math.ceil(g.length / COL) * H}">${g.join("")}</svg>`), { unlimited: true }).png().toFile(`qa/out/casa/cego-${f + 1}.png`);
}
fs.writeFileSync("qa/out/casa/cego.json", JSON.stringify(chave, null, 1));
console.log(`${ordem.length} desenhos em ${Math.ceil(ordem.length / POR)} folhas`);
