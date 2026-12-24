import "server-only";
import { cmyk, PDFDocument, rgb } from "pdf-lib";
import sharp from "sharp";
import { zipSync, strToU8 } from "fflate";
import { APPS, etiquetaEscrita, renderApp, type AppKind } from "@/engine/apps";
import { contrast, hexToRgb, hexToOklch, isDark, luminance } from "@/engine/color";
import { boxOf, fitInto, place, rect, ring, toSvg, type Item, type Scene } from "@/engine/geom";
import { renderLogo, renderSymbol, TAG_FONT, variantColors, type Variant } from "@/engine/logo";
import { serverKit } from "@/engine/server-kit";
import { somePapel, tamanhoMinimo } from "@/engine/teste";
import { textItems, textWidth } from "@/engine/text";
import { FONTS, type LogoSpec } from "@/engine/types";
import { plain } from "@/engine/search";
import { vazar } from "./vazar";
import { covers, samplePolicy, type PackageId, type Tier } from "@/lib/plans";

const MM = 72 / 25.4;
export const slug = (s: string) => plain(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "marca";
const svg = (s: Scene, w?: number) => Buffer.from(toSvg(s, w ? ` width="${w}" height="${Math.round((w * s.h) / s.w)}"` : ""));
/** O arquivo entregue diz a medida, igual à do PDF. Sem isso, cada programa de corte abre com um tamanho. */
const svgMm = (s: Scene, mm = 120) => Buffer.from(toSvg(s, ` width="${mm}mm" height="${Math.round((mm * s.h * 100) / s.w) / 100}mm"`));
/** Versões de uma cor saem vazadas; as coloridas, como o motor desenha. */
const version = (s: LogoSpec, v: Variant) => { const r = renderLogo(s, serverKit(), { variant: v }); return v === "black" ? vazar(r, "#000000") : v === "white" ? vazar(r, "#ffffff") : r; };
/** `flatten`: a medida arredondada deixava um fio transparente na borda, que vira risco preto no WhatsApp.
 * `density`: sem isto o arquivo se declara em 72 dpi: a gráfica acusa baixa resolução e o cartão de 9 cm abre com 38 cm. */
const png = (s: Scene, w: number, mm = 0) => (s.bg ? sharp(svg(s, w)).flatten({ background: s.bg }) : sharp(svg(s, w))).png().withMetadata({ density: mm ? (w / mm) * 25.4 : 300 }).toBuffer();

/** Quem não tem porta para a rua vê outra peça no guia. */
const SEM_FACHADA: Partial<Record<string, AppKind>> = { casal: "post", evento: "post", time: "post", pessoal: "post", canal: "capa", musica: "capa", app: "capa" };
/** Claridade de 0 a 1 na escala da tela. */
const luminancia = (h: string) => { const c = hexToRgb(h); return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255; };
type Tinta = (hex: string) => number[];
const VISTAS = new Map<string, number[]>();
/** CMYK pelo perfil de cor do sharp. A conta simples (1 - R - K) tira o amarelo do verde e o roxo sai marrom na gráfica. Preto puro vai só no preto. */
async function tintas(cores: string[]): Promise<Tinta> {
  const local = new Map<string, number[]>([["#000000", [0, 0, 0, 100]], ["#ffffff", [0, 0, 0, 0]]]);
  if (VISTAS.size > 5000) VISTAS.clear();
  for (const h of new Set(cores.map((x) => x.toLowerCase()))) if (!local.has(h)) {
    let v = VISTAS.get(h);
    // Cinza e quase preto vão só na tinta preta: em quatro tintas, letra pequena sai borrada se a máquina desalinhar um pouco.
    const o = hexToOklch(h); if (!v && o.c < 0.02 && o.l < 0.88) { const g = luminancia(h); v = [0, 0, 0, Math.round(Math.min(1, ((1 - g) / 0.865) ** 0.9) * 100)]; VISTAS.set(h, v); }
    if (!v) { const c = hexToRgb(h), d = await sharp(Buffer.from([c.r, c.g, c.b]), { raw: { width: 1, height: 1, channels: 3 } }).toColourspace("cmyk").raw().toBuffer(); v = [...d.subarray(0, 4)].map((x) => Math.round(x / 2.55)); VISTAS.set(h, v); }
    local.set(h, v);
  }
  return (h) => local.get(h.toLowerCase())!;
}
/** `tinta`: cor em CMYK, com os mesmos números do guia. Sem ela, RGB. */
function draw(page: import("pdf-lib").PDFPage, items: Item[], k: number, H: number, ox = 0, oy = 0, tinta?: Tinta) {
  for (const i of items) {
    const c = hexToRgb(i.fill), [C, M, Y, K] = tinta ? tinta(i.fill).map((v) => v / 100) : [];
    page.drawSvgPath(i.d, { x: ox, y: H - oy, scale: k, color: tinta ? cmyk(C, M, Y, K) : rgb(c.r / 255, c.g / 255, c.b / 255), opacity: i.opacity ?? 1, borderWidth: 0 });
  }
}
async function scenePdf(s: Scene, widthMm: number, title: string, tinta = false) {
  const doc = await PDFDocument.create();
  doc.setTitle(title); doc.setProducer("BrandForge"); doc.setCreator("BrandForge");
  const W = widthMm * MM, k = W / s.w, H = s.h * k, page = doc.addPage([W, H]), items = [...(s.bg ? [{ d: rect(0, 0, s.w, s.h), fill: s.bg }] : []), ...s.items];
  draw(page, items, k, H, 0, 0, tinta ? await tintas(items.map((i) => i.fill)) : undefined);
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
    const cor = await tintas([art.bg!, ...art.items.map((i) => i.fill)]);
    draw(page, [{ d: rect(0, 0, 96, 56), fill: art.bg! }], MM, H, 0, 0, cor);
    draw(page, art.items, (90 * MM) / 1080, H, b, b, cor);
  }
  return doc.save();
}
/** Peça com corte: `fundo` desenha até a sangria, em mm da página; `arte` entra na medida final. */
async function cortePdf(titulo: string, w: number, h: number, fundo: Item[], arte: Item[], k: number, dx = 0, dy = 0) {
  const doc = await PDFDocument.create(), S = 3, W = (w + 2 * S) * MM, H = (h + 2 * S) * MM, page = doc.addPage([W, H]);
  doc.setTitle(titulo);
  page.setTrimBox(S * MM, S * MM, w * MM, h * MM); page.setBleedBox(0, 0, W, H);
  const cor = await tintas([...fundo, ...arte].map((i) => i.fill));
  draw(page, fundo, MM, H, 0, 0, cor);
  draw(page, arte, k * MM, H, (S + dx) * MM, (S + dy) * MM, cor);
  return doc.save();
}
/** Adesivo de 50 mm: a cor do papel vai até a sangria, sem o fio cinza da prévia, e o anel a 2 mm do corte. */
const adesivoPdf = (s: LogoSpec) => {
  const [papel, , anel, ...logo] = renderApp("adesivo", s, serverKit()).items, k = 50 / 1180, r = 543;
  return cortePdf(`${s.name}: adesivo`, 50, 50, [{ d: rect(0, 0, 56, 56), fill: papel.fill }], [{ ...anel, d: ring(600, 600, r, 10) }, ...logo], k, -10 * k, -10 * k);
};
/** Etiqueta de 100×63 mm com cantos retos: a gráfica arredonda no corte. */
const etiquetaPdf = (s: LogoSpec) => {
  const a = renderApp("etiqueta", s, serverKit()), [base, faixa, ...resto] = a.items, k = 100 / 1200, y = 3 + (760 - 210) * k, temFaixa = etiquetaEscrita(s);
  return cortePdf(`${s.name}: etiqueta`, 100, 760 * k, [{ d: rect(0, 0, 106, 760 * k + 6), fill: base.fill }, ...(temFaixa ? [{ d: rect(0, y, 106, 210 * k + 3), fill: faixa.fill }] : [])], temFaixa ? resto : [faixa, ...resto], k);
};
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
  const cells: [Variant, string, string][] = [["color", c.bg, "Principal"], ["dark", dk.bg, outroClaro(spec) ? "Fundo claro" : "Fundo escuro"], ["black", "#ffffff", "Uma cor, preto"], ["white", "#000000", "Uma cor, branco"]];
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
  const cm = await tintas(Object.values(c));
  const apoio = destaqueNoLogo(spec) ? "Destaque" : "Apoio, fora do logo";
  const sw: [string, string][] = c.text === c.primary ? [["Principal e texto", c.primary], [apoio, c.accent], ["Fundo", c.bg]] : [["Principal", c.primary], [apoio, c.accent], ["Texto", c.text], ["Fundo", c.bg]];
  page([...say("Cores", 40, 70, 100), ...sw.flatMap(([t, hex], i) => {
    const x = 70 + i * 266, q = hexToRgb(hex);
    return [{ d: rect(x - 1, 139, 252, 322, 11), fill: "#d9dde4" }, { d: rect(x, 140, 250, 320, 10), fill: hex }, ...say(t, 24, x, 500), ...say(hex.toUpperCase(), 20, x, 536, soft), ...say(`RGB ${q.r}, ${q.g}, ${q.b}`, 18, x, 566, soft), ...say(`CMYK ${cm(hex).join(", ")}`, 18, x, 594, soft)];
  }), ...wrap("Os valores CMYK são aproximados. Peça uma prova de cor à gráfica antes de imprimir em quantidade.", 18, 70, 720, 900)]);
  const fname = FONTS.find((f) => f.id === spec.font)!.label, tname = FONTS.find((f) => f.id === TAG_FONT[spec.style])!.label;
  // O alfabeto inteiro, com acento: quem recebe o guia precisa ver se a letra serve para o texto dele.
  const sample = (f: string, y: number) => ["ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", "0123456789 áâãàçéêíóôõú &!?"].flatMap((t, i) => place(textItems(kit, f, t, { size: 46, fill: ink }), Math.min(1, 1048 / textWidth(kit, f, t, 46)), 70, y + i * 64));
  const umaSo = fname === tname;
  page([...say("Letras", 40, 70, 100), ...say(`${fname}: ${umaSo ? "nome, títulos e textos" : "nome e títulos"}`, 22, 70, 170, soft), ...sample(spec.font, 236), ...(umaSo ? [] : [...say(`${tname}: textos e complementos`, 22, 70, 450, soft), ...sample(TAG_FONT[spec.style], 516)]),
    ...wrap(`${umaSo ? "A letra é gratuita" : "As duas famílias são gratuitas"} no Google Fonts, com licença aberta para uso comercial. No logo, as letras já estão em curvas.`, 18, 70, umaSo ? 460 : 740, 900)]);
  // As mesmas peças da tela "Na prática": mostram o logo em uso, com os dados da pessoa.
  const peca = (kind: AppKind, x: number, y: number, w: number, h: number): Item[] => {
    const a = renderApp(kind, spec, kit), e = Math.min(w / a.w, h / a.h), dx = x + (w - a.w * e) / 2, dy = y + (h - a.h * e) / 2;
    return [{ d: rect(dx - 1, dy - 1, a.w * e + 2, a.h * e + 2), fill: "#d9dde4" }, { d: rect(dx, dy, a.w * e, a.h * e), fill: a.bg ?? "#eef1f4" }, ...place(a.items, e, dx, dy)];
  };
  page([...say("O logo em uso", 40, 70, 100), ...peca(SEM_FACHADA[spec.purpose] ?? "fachada", 70, 150, 500, 317), ...peca("cartao", 590, 150, 528, 293.3), ...peca("sacola", 70, 490, 290, 290), ...peca("camiseta", 380, 490, 290, 290), ...peca("avatar", 690, 490, 290, 290), ...peca("story", 1000, 463, 118, 317)]);
  return doc.save();
}

/** O outro fundo tem nome: claro para logo de fundo escuro, escuro para os demais. */
const outroClaro = (s: LogoSpec) => luminance(variantColors(s.colors, "dark").bg) > 0.18;
export const caminho = (f: FileDef, s: LogoSpec) => f.path.replace("fundo-contrario", outroClaro(s) ? "para-fundo-claro" : "para-fundo-escuro");
type FileDef = { id: string; path: string; label: string; need: PackageId; type: string; /** Só entra quando o logo tem frase. */ frase?: true; make: (s: LogoSpec) => Promise<Uint8Array> };
const V: [Variant, string, string][] = [["dark", "fundo-contrario", "para outro fundo"], ["black", "preto", "todo preto"], ["white", "branco", "todo branco"]];
const app = (kind: AppKind): FileDef => ({ id: kind, path: `aplicacoes/${{ capa: "capa-youtube", facebook: "capa-facebook" }[kind as string] ?? kind}.png`, label: APPS[kind].label, need: kind === "avatar" || kind === "favicon" ? "identidade" : "kit", type: "image/png", make: async (s) => png(renderApp(kind, s, serverKit()), APPS[kind].w, { cartao: 90, verso: 90, adesivo: 50, etiqueta: 100 }[kind as string]) });
export const FILES: FileDef[] = [
  { id: "logo-png", path: "logo/logo.png", label: "Logo em imagem (PNG)", need: "logo", type: "image/png", make: (s) => png(renderLogo(s, serverKit()), 3000) },
  { id: "logo-fundo-png", path: "logo/logo-com-fundo.png", label: "Logo com fundo (PNG)", need: "logo", type: "image/png", make: (s) => png(renderLogo(s, serverKit(), { bg: true, pad: 0.14 }), 3000) },
  { id: "logo-svg", path: "logo/logo.svg", label: "Logo para gráfica (SVG)", need: "logo", type: "image/svg+xml", make: async (s) => svgMm(renderLogo(s, serverKit())) },
  { id: "logo-pdf", path: "logo/logo.pdf", label: "Logo para gráfica (PDF)", need: "logo", type: "application/pdf", make: (s) => scenePdf(renderLogo(s, serverKit()), 120, s.name) },
  ...V.flatMap(([v, f, t]): FileDef[] => [
    { id: `logo-${v}-png`, path: `versoes/logo-${f}.png`, label: `Logo ${t} (PNG)`, need: "identidade", type: "image/png", make: async (s) => png(version(s, v), 3000) },
    { id: `logo-${v}-svg`, path: `versoes/logo-${f}.svg`, label: `Logo ${t} (SVG)`, need: "identidade", type: "image/svg+xml", make: async (s) => svgMm(version(s, v)) },
    { id: `logo-${v}-pdf`, path: `versoes/logo-${f}.pdf`, label: `Logo ${t} (PDF)`, need: "identidade", type: "application/pdf", make: (s) => scenePdf(version(s, v), 120, s.name, v !== "dark") },
  ]),
  { id: "logo-sem-frase-png", path: "versoes/logo-sem-frase.png", label: "Logo sem a frase (PNG)", need: "identidade", type: "image/png", frase: true, make: (s) => png(renderLogo({ ...s, tagline: "" }, serverKit()), 3000) },
  { id: "logo-sem-frase-svg", path: "versoes/logo-sem-frase.svg", label: "Logo sem a frase (SVG)", need: "identidade", type: "image/svg+xml", frase: true, make: async (s) => svgMm(renderLogo({ ...s, tagline: "" }, serverKit())) },
  { id: "simbolo-png", path: "simbolo/simbolo.png", label: "Só o símbolo (PNG)", need: "identidade", type: "image/png", make: (s) => png(renderSymbol(s, serverKit()), 2000) },
  { id: "simbolo-svg", path: "simbolo/simbolo.svg", label: "Só o símbolo (SVG)", need: "identidade", type: "image/svg+xml", make: async (s) => svgMm(renderSymbol(s, serverKit()), 60) },
  { id: "guia", path: "guia-da-marca.pdf", label: "Guia da marca", need: "identidade", type: "application/pdf", make: guidePdf },
  app("avatar"), app("favicon"),
  ...(["post", "story", "capa", "facebook", "cartao", "verso", "assinatura", "adesivo", "etiqueta", "appicon"] as AppKind[]).map(app),
  { id: "cartao-pdf", path: "impressao/cartao-90x50-sangria.pdf", label: "Cartão para gráfica", need: "kit", type: "application/pdf", make: cardPdf },
  { id: "adesivo-pdf", path: "impressao/adesivo-corte-redondo-50mm.pdf", label: "Adesivo para gráfica, redondo de 50 mm", need: "kit", type: "application/pdf", make: adesivoPdf },
  { id: "etiqueta-pdf", path: "impressao/etiqueta-100x63.pdf", label: "Etiqueta para gráfica", need: "kit", type: "application/pdf", make: etiquetaPdf },
];
export const filesFor = (tier: Tier, spec?: LogoSpec) => FILES.filter((f) => covers(tier, f.need) && (!f.frase || !spec || !!spec.tagline));

/** A cor de destaque nem sempre está no logo. Dizer isso evita o "de onde saiu este lilás?". */
const destaqueNoLogo = (s: LogoSpec) => renderLogo(s, serverKit(), { pad: 0 }).items.some((i) => i.fill.toLowerCase() === s.colors.accent.toLowerCase());
/** Uma linha por situação, com o nome do arquivo. Só cita o que está neste pacote. */
function leiaMe(s: LogoSpec, tier: Tier) {
  const n = slug(s.name), id = covers(tier, "identidade"), kit = covers(tier, "kit"), c = s.colors, outro = outroClaro(s) ? "claro" : "escuro";
  const some = somePapel(s);
  const linhas: [string, string][] = [
    ["Mandar no WhatsApp ou postar", `logo/${n}-logo-com-fundo.png`],
    ["Colocar no site, no Canva ou em cima de uma foto", `logo/${n}-logo.png (sem fundo)`],
    ["Gráfica, placa, banner ou uniforme", `logo/${n}-logo.pdf. Se pedirem outro, mande o .svg`],
    ...(some ? [["Papel branco (as letras deste logo são brancas e somem nele)", id ? `versoes/${n}-logo-para-fundo-claro.pdf` : "abra o logo na sua conta, escolha um fundo claro e baixe de novo, sem pagar outra vez"]] as [string, string][] : []),
    ...(id ? [[`Fundo ${outro}`, `versoes/${n}-logo-para-fundo-${outro}.png (ou .pdf para a gráfica)`], ["Carimbo, nota fiscal ou impressão em uma cor", `versoes/${n}-logo-preto.pdf (ou .png)`], [s.tagline ? "Vinil, corte ou gravação" : "Vinil, corte, bordado ou gravação", `versoes/${n}-logo-preto.svg`], ...(s.tagline ? [["Bordado e tamanhos pequenos", `versoes/${n}-logo-sem-frase.svg (ou .png)`]] : []), ["Foto de perfil", `aplicacoes/${n}-avatar.png`], ["Mandar para quem vai criar algo para você", `${n}-guia-da-marca.pdf`]] as [string, string][] : []),
    ...(kit ? [["Imprimir cartão, 90 x 50 mm com 3 mm de sangria", `impressao/${n}-cartao-90x50-sangria.pdf`], ["Imprimir adesivo, corte redondo de 50 mm", `impressao/${n}-adesivo-corte-redondo-50mm.pdf`], ["Imprimir etiqueta, 100 x 63 mm", `impressao/${n}-etiqueta-100x63.pdf`], ["Postar", `aplicacoes/${n}-post.png e ${n}-story.png`]] as [string, string][] : []),
  ];
  return `${s.name}\r\n\r\nQUAL ARQUIVO USAR\r\n\r\n${linhas.map(([q, a]) => `${q}:\r\n   ${a}\r\n`).join("\r\n")}\r\n${some ? "Abriu o logo e o nome sumiu? As letras são brancas e o fundo do seu programa também.\r\nUse o arquivo com fundo.\r\n\r\n" : ""}Os arquivos .svg não abrem em qualquer celular. É normal: eles são para a gráfica.\r\nPrecisa mudar algo? Abra o logo na sua conta, mude e baixe de novo, sem pagar outra vez.\r\n\r\nCORES\r\nPrincipal ${c.primary.toUpperCase()}\r\n${c.text === c.primary ? "" : `Texto ${c.text.toUpperCase()}\r\n`}Fundo ${c.bg.toUpperCase()}\r\nApoio ${c.accent.toUpperCase()}${destaqueNoLogo(s) ? "" : " (não aparece no logo; use em detalhes)"}\r\n\r\nLETRA\r\n${FONTS.find((f) => f.id === s.font)!.label}, grátis em fonts.google.com. No logo ela já é desenho: não precisa instalar.\r\n\r\nO uso comercial está liberado e não vence. Os símbolos vêm de um acervo que\r\ntodo mundo pode usar, então outra marca pode ter um desenho parecido. Antes de\r\nregistrar no INPI, faça a busca em https://busca.inpi.gov.br\r\n`;
}
export async function buildZip(spec: LogoSpec, tier: Tier): Promise<Uint8Array> {
  const root = slug(spec.name), out: Record<string, Uint8Array> = {};
  for (const f of filesFor(tier, spec)) out[`${root}/${caminho(f, spec).replace(/[^/]+$/, (n) => `${root}-${n}`)}`] = new Uint8Array(await f.make(spec));
  out[`${root}/LEIA-ME.txt`] = strToU8(leiaMe(spec, tier));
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
