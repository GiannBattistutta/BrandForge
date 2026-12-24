// Gera public/fonts/*.woff e public/kit/icons.json a partir de pacotes npm (OFL / MIT) e dos desenhos da casa (scripts/casa).
import fs from "node:fs";
import path from "node:path";
import tags from "./icon-tags.mjs";
import { fazer } from "./casa/montador.mjs";
const root = path.resolve(import.meta.dirname, "..");
const fonts = JSON.parse(fs.readFileSync(path.join(root, "src/engine/fonts.json"), "utf8"));
fs.mkdirSync(path.join(root, "public/fonts"), { recursive: true });
fs.mkdirSync(path.join(root, "public/kit"), { recursive: true });
for (const f of fonts) {
  fs.copyFileSync(path.join(root, `node_modules/@fontsource/${f.id}/files/${f.id}-latin-${f.weight}-normal.woff`), path.join(root, `public/fonts/${f.id}.woff`));
}
const base = path.join(root, "node_modules/@phosphor-icons/core/assets");
const icons = {};
const missing = [];
const read = (variant, id) => {
  const svg = fs.readFileSync(path.join(base, variant, `${id}-${variant}.svg`), "utf8");
  return [...svg.matchAll(/<path d="([^"]+)"([^>]*)\/>/g)].map((m) => ({ d: m[1], soft: /opacity/.test(m[2]) }));
};
for (const [id, t] of tags) {
  if (!fs.existsSync(path.join(base, "fill", `${id}-fill.svg`))) { missing.push(id); continue; }
  const duo = read("duotone", id);
  icons[id] = {
    t,
    fill: read("fill", id).map((p) => p.d).join(""),
    line: read("bold", id).map((p) => p.d).join(""),
    duo: [duo.filter((p) => p.soft).map((p) => p.d).join(""), duo.filter((p) => !p.soft).map((p) => p.d).join("")],
  };
}
const ruins = [];
for (const arq of ["bichos", "beleza", "comida", "vida"]) for (const des of (await import(`./casa/${arq}.mjs`)).default) {
  if (icons[des.id]) throw new Error(`Desenho repetido: ${des.id}`);
  const { fill, line, duo, erros } = await fazer(des);
  if (erros.length) ruins.push(`${des.id} (${erros.join("; ")})`);
  icons[des.id] = { t: des.tags, fill, line, duo };
}
if (ruins.length) throw new Error(`Desenhos da casa que não bateram com o pintado: ${ruins.join(", ")}`);
fs.writeFileSync(path.join(root, "public/kit/icons.json"), JSON.stringify(icons));
fs.writeFileSync(path.join(root, "src/engine/icon-tags.json"), JSON.stringify(Object.fromEntries(Object.entries(icons).map(([k, v]) => [k, v.t]))));
console.log(`${fonts.length} fontes, ${Object.keys(icons).length} símbolos. Ausentes: ${missing.join(", ") || "nenhum"}`);
