import "server-only";
import { PDFDocument, rgb } from "pdf-lib";
import sharp from "sharp";
import { zipSync, strToU8 } from "fflate";
import { APPS, renderApp, type AppKind } from "@/engine/apps";
import { hexToRgb, isDark, toCmyk } from "@/engine/color";
import { boxOf, fitInto, place, rect, toSvg, type Item, type Scene } from "@/engine/geom";
import { renderLogo, renderSymbol, TAG_FONT, variantColors, type Variant } from "@/engine/logo";
import { serverKit } from "@/engine/server-kit";
import { tamanhoMinimo } from "@/engine/teste";
import { textItems, textWidth } from "@/engine/text";
import { FONTS, type LogoSpec } from "@/engine/types";
import { plain } from "@/engine/search";
import { vazar } from "./vazar";
import { covers, samplePolicy, type PackageId, type Tier } from "@/lib/plans";

const MM = 72 / 25.4;
export const slug = (s: string) => plain(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "marca";
const svg = (s: Scene, w?: number) => Buffer.from(toSvg(s, w ? ` width="${w}" height="${Math.round((w * s.h) / s.w)}"` : ""));
/** Versões de uma cor saem vazadas; as coloridas, como o motor desenha. */
const version = (s: LogoSpec, v: Variant) => { const r = renderLogo(s, serverKit(), { variant: v }); return v === "black" ? vazar(r, "#000000") : v === "white" ? vazar(r, "#ffffff") : r; };
const png = (s: Scene, w: number) => sharp(svg(s, w)).png().toBuffer();

function draw(page: import("pdf-lib").PDFPage, items: Item[], k: number, H: number, ox = 0, oy = 0) {
  for (const i of items) {
    const c = hexToRgb(i.fill);
    page.drawSvgPath(i.d, { x: ox, y: H - oy, scale: k, color: rgb(c.r / 255, c.g / 255, c.b / 255), opacity: i.opacity ?? 1, borderWidth: 0 });
  }
}
async function scenePdf(s: Scene, widthMm: number, title: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(title); doc.setProducer("BrandForge"); doc.setCreator("BrandForge");
  const W = widthMm * MM, k = W / s.w, H = s.h * k, page = doc.addPage([W, H]);
  draw(page, [...(s.bg ? [{ d: rect(0, 0, s.w, s.h), fill: s.bg }] : []), ...s.items], k, H);
  return doc.save();
}
/** Cartão 90×50 mm com 3 mm de sangria e as margens de corte gravadas no PDF. */
async function cardPdf(spec: LogoSpec) {
  const kit = serverKit(), doc = await PDFDocument.create();
  doc.setTitle(`${spec.name}: cartão de visita`);
  const W = 96 * MM, H = 56 * MM, b = 3 * MM;
  for (const side of [0, 1]) {
    const page = doc.addPage([W, H]);
    page.setTrimBox(b, b, 90 * MM, 50 * MM); page.setBleedBox(0, 0, W, H);
    // A arte tem 90×50 mm em 1080×600; a sangria só estende o fundo.
    const art = renderApp(side ? "verso" : "cartao", spec, kit);
    draw(page, [{ d: rect(0, 0, 96, 56), fill: art.bg! }], MM, H);
    draw(page, art.items, (90 * MM) / 1080, H, b, b);
  }
  return doc.save();
}
async function guidePdf(spec: LogoSpec) {
  const kit = serverKit(), doc = await PDFDocument.create();
  doc.setTitle(`${spec.name}: guia da marca`); doc.setLanguage("pt-BR");
  const W = 297 * MM, H = 210 * MM, U = 1188, V = 840, k = W / U, tf = "outfit", ink = "#1a1d24", soft = "#5b6270";
  const say = (t: string, size: number, x: number, y: number, fill = ink) => place(textItems(kit, tf, t, { size, fill }), 1, x, y);
  const wrap = (t: string, size: number, x: number, y: number, max: number, fill = soft) => {
    const lines: string[] = [""];
    for (const w of t.split(/ (?!mm|px)/)) { const n = `${lines.at(-1)} ${w}`.trim(); if (textWidth(kit, tf, n, size) > max) lines.push(w); else lines[lines.length - 1] = n; }
    return lines.flatMap((l, i) => say(l, size, x, y + i * size * 1.45, fill));
  };
  const page = (items: Item[], bg = "#ffffff") => draw(doc.addPage([W, H]), [{ d: rect(0, 0, U, V), fill: bg }, ...items], k, H);
  const logo = (v: Variant, x: number, y: number, w: number, h: number) => fitInto(renderLogo(spec, kit, { variant: v, pad: 0 }).items, { x, y, w, h });
  const c = spec.colors, dk = variantColors(c, "dark");
  page([...logo("color", 294, 220, 600, 340), ...say("Guia da marca", 24, 70, 770, isDark(c.bg) ? "#ffffff" : soft)], c.bg);
  const cells: [Variant, string, string][] = [["color", c.bg, "Principal"], ["dark", dk.bg, isDark(c.bg) ? "Fundo claro" : "Fundo escuro"], ["black", "#ffffff", "Uma cor, preto"], ["white", "#000000", "Uma cor, branco"]];
  page([...say("Versões", 40, 70, 100), ...cells.flatMap(([v, bg, t], i) => {
    const x = 70 + (i % 2) * 534, y = 140 + Math.floor(i / 2) * 330;
    return [{ d: rect(x - 1, y - 1, 516, 272, 11), fill: "#d9dde4" }, { d: rect(x, y, 514, 270, 10), fill: bg }, ...logo(v, x + 90, y + 55, 334, 160), ...say(t, 20, x, y + 302, soft)];
  })]);
  const sc = fitInto(renderLogo(spec, kit, { pad: 0 }).items, { x: 230, y: 260, w: 520, h: 260 }), b = boxOf(sc), m = Math.min(b.h, b.w) * 0.25;
  // Medido neste logo: a menor letra ainda se lê nessa largura. Um número fixo erraria para nome longo e para nome curto.
  const tam = tamanhoMinimo(spec, kit), minimo = `Largura mínima: ${tam.mm} mm no papel e ${tam.px} px na tela.${tam.semFrase && tam.semFrase.mm < tam.mm ? ` Sem a frase, pode chegar a ${tam.semFrase.mm} mm.` : ""} Menor que isso, use só o símbolo.`;
  const edge = (x: number, y: number, w: number, h: number, t = 1.5) => [rect(x, y, w, t), rect(x, y + h, w, t), rect(x, y, t, h), rect(x + w, y, t, h)].map((d) => ({ d, fill: "#e0457b" }));
  page([...say("Espaço livre e tamanho mínimo", 40, 70, 100), { d: rect(b.x - m, b.y - m, b.w + 2 * m, b.h + 2 * m), fill: c.bg }, ...edge(b.x - m, b.y - m, b.w + 2 * m, b.h + 2 * m), ...sc,
    ...wrap("Mantenha esta margem livre em volta do logo. Ela equivale a um quarto da altura.", 20, 860, 270, 260), ...wrap(minimo, 20, 860, 430, 260)]);
  const sw: [string, string][] = c.text === c.primary ? [["Principal e texto", c.primary], ["Destaque", c.accent], ["Fundo", c.bg]] : [["Principal", c.primary], ["Destaque", c.accent], ["Texto", c.text], ["Fundo", c.bg]];
  page([...say("Cores", 40, 70, 100), ...sw.flatMap(([t, hex], i) => {
    const x = 70 + i * 266, q = hexToRgb(hex);
    return [{ d: rect(x - 1, 139, 252, 322, 11), fill: "#d9dde4" }, { d: rect(x, 140, 250, 320, 10), fill: hex }, ...say(t, 24, x, 500), ...say(hex.toUpperCase(), 20, x, 536, soft), ...say(`RGB ${q.r}, ${q.g}, ${q.b}`, 18, x, 566, soft), ...say(`CMYK ${toCmyk(hex).join(", ")}`, 18, x, 594, soft)];
  }), ...wrap("Os valores CMYK são aproximados. Peça uma prova de cor à gráfica antes de imprimir em quantidade.", 18, 70, 720, 900)]);
  const fname = FONTS.find((f) => f.id === spec.font)!.label, tname = FONTS.find((f) => f.id === TAG_FONT[spec.style])!.label;
  // O alfabeto inteiro, com acento: quem recebe o guia precisa ver se a letra serve para o texto dele.
  const sample = (f: string, y: number) => ["ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", "0123456789 áâãàçéêíóôõú &!?"].flatMap((t, i) => place(textItems(kit, f, t, { size: 46, fill: ink }), Math.min(1, 1048 / textWidth(kit, f, t, 46)), 70, y + i * 64));
  page([...say("Letras", 40, 70, 100), ...say(`${fname}: nome e títulos`, 22, 70, 170, soft), ...sample(spec.font, 236), ...say(`${tname}: textos e complementos`, 22, 70, 450, soft), ...sample(TAG_FONT[spec.style], 516),
    ...wrap("As duas famílias são gratuitas no Google Fonts, com licença aberta para uso comercial. No logo, as letras já estão em curvas.", 18, 70, 740, 900)]);
  return doc.save();
}

type FileDef = { id: string; path: string; label: string; need: PackageId; type: string; /** Só entra quando o logo tem frase. */ frase?: true; make: (s: LogoSpec) => Promise<Uint8Array> };
const V: [Variant, string, string][] = [["dark", "fundo-contrario", "para outro fundo"], ["black", "preto", "todo preto"], ["white", "branco", "todo branco"]];
const app = (kind: AppKind): FileDef => ({ id: kind, path: `aplicacoes/${kind}.png`, label: APPS[kind].label, need: kind === "avatar" || kind === "favicon" ? "identidade" : "kit", type: "image/png", make: async (s) => png(renderApp(kind, s, serverKit()), APPS[kind].w) });
export const FILES: FileDef[] = [
  { id: "logo-png", path: "logo/logo.png", label: "Logo em imagem (PNG)", need: "logo", type: "image/png", make: (s) => png(renderLogo(s, serverKit()), 3000) },
  { id: "logo-svg", path: "logo/logo.svg", label: "Logo para gráfica (SVG)", need: "logo", type: "image/svg+xml", make: async (s) => svg(renderLogo(s, serverKit())) },
  { id: "logo-pdf", path: "logo/logo.pdf", label: "Logo para gráfica (PDF)", need: "logo", type: "application/pdf", make: (s) => scenePdf(renderLogo(s, serverKit()), 120, s.name) },
  ...V.flatMap(([v, f, t]): FileDef[] => [
    { id: `logo-${v}-png`, path: `versoes/logo-${f}.png`, label: `Logo ${t} (PNG)`, need: "identidade", type: "image/png", make: async (s) => png(version(s, v), 3000) },
    { id: `logo-${v}-svg`, path: `versoes/logo-${f}.svg`, label: `Logo ${t} (SVG)`, need: "identidade", type: "image/svg+xml", make: async (s) => svg(version(s, v)) },
  ]),
  { id: "logo-sem-frase-png", path: "versoes/logo-sem-frase.png", label: "Logo sem a frase (PNG)", need: "identidade", type: "image/png", frase: true, make: (s) => png(renderLogo({ ...s, tagline: "" }, serverKit()), 3000) },
  { id: "logo-sem-frase-svg", path: "versoes/logo-sem-frase.svg", label: "Logo sem a frase (SVG)", need: "identidade", type: "image/svg+xml", frase: true, make: async (s) => svg(renderLogo({ ...s, tagline: "" }, serverKit())) },
  { id: "simbolo-png", path: "simbolo/simbolo.png", label: "Só o símbolo (PNG)", need: "identidade", type: "image/png", make: (s) => png(renderSymbol(s, serverKit()), 2000) },
  { id: "simbolo-svg", path: "simbolo/simbolo.svg", label: "Só o símbolo (SVG)", need: "identidade", type: "image/svg+xml", make: async (s) => svg(renderSymbol(s, serverKit())) },
  { id: "guia", path: "guia-da-marca.pdf", label: "Guia da marca", need: "identidade", type: "application/pdf", make: guidePdf },
  app("avatar"), app("favicon"),
  ...(["post", "story", "capa", "cartao", "verso", "assinatura", "adesivo", "etiqueta", "appicon"] as AppKind[]).map(app),
  { id: "cartao-pdf", path: "impressao/cartao-90x50-sangria.pdf", label: "Cartão para gráfica", need: "kit", type: "application/pdf", make: cardPdf },
  { id: "adesivo-pdf", path: "impressao/adesivo-50mm.pdf", label: "Adesivo de 50 mm", need: "kit", type: "application/pdf", make: (s) => scenePdf(renderApp("adesivo", s, serverKit()), 50, `${s.name}: adesivo`) },
];
export const filesFor = (tier: Tier, spec?: LogoSpec) => FILES.filter((f) => covers(tier, f.need) && (!f.frase || !spec || !!spec.tagline));

export async function buildZip(spec: LogoSpec, tier: Tier): Promise<Uint8Array> {
  const root = slug(spec.name), out: Record<string, Uint8Array> = {};
  for (const f of filesFor(tier, spec)) out[`${root}/${f.path}`] = new Uint8Array(await f.make(spec));
  out[`${root}/LEIA-ME.txt`] = strToU8(`${spec.name}\n\nQual arquivo usar\n- Site, documento, post: PNG (fundo transparente)\n- Gráfica, bordado, placa, corte: SVG ou PDF (aumenta sem perder qualidade)\n${spec.tagline && covers(tier, "identidade") ? "- Bordado e tamanhos pequenos: logo-sem-frase, na pasta versoes\n" : ""}\nCores\n- Principal ${spec.colors.primary}\n- Destaque ${spec.colors.accent}\n${spec.colors.text === spec.colors.primary ? "" : `- Texto ${spec.colors.text}\n`}\nLetra: ${FONTS.find((f) => f.id === spec.font)!.label} (Google Fonts, licença aberta)\n\nO uso comercial está liberado e não vence. Os símbolos vêm de um acervo aberto,\nentão outra marca pode usar um desenho parecido. Antes de registrar no INPI,\nfaça a busca em https://busca.inpi.gov.br\n`);
  return zipSync(out, { level: 4 });
}
export async function buildSample(spec: LogoSpec): Promise<Uint8Array> {
  const { width, watermark } = samplePolicy(spec), kit = serverKit(), s = renderLogo(spec, kit, { bg: true, pad: 0.12 });
  if (watermark) {
    const it = textItems(kit, "outfit", "amostra BrandForge", { size: 100, fill: isDark(spec.colors.bg) ? "#ffffff" : "#000000" });
    s.items = [...s.items, ...fitInto(it, { x: s.w * 0.1, y: s.h * 0.4, w: s.w * 0.8, h: s.h * 0.2 }).map((i) => ({ ...i, opacity: 0.18 }))];
  }
  return png(s, width);
}
