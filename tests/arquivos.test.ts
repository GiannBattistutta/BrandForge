import { strFromU8, unzipSync } from "fflate";
import { decodePDFRawStream, PDFArray, PDFDocument, PDFRawStream } from "pdf-lib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { renderApp } from "@/engine/apps";
import { boxOf } from "@/engine/geom";
import { renderLogo, variantColors } from "@/engine/logo";
import { emptyBrief, propose } from "@/engine/propose";
import { serverKit } from "@/engine/server-kit";
import { tamanhoMinimo } from "@/engine/teste";
import { FONTS, type LogoSpec } from "@/engine/types";
import { buildSample, buildZip, FILES } from "@/server/files";

const kit = serverKit(), spec = propose({ ...emptyBrief(), name: "Doce Amora", tagline: "bolos e doces", purpose: "comida" }, 1)[0];
const faz = (id: string, s: LogoSpec) => FILES.find((f) => f.id === id)!.make(s);
/** O que está escrito na página, já descomprimido. */
const miolo = async (b: Uint8Array) => (await PDFDocument.load(b)).getPages().map((p) => {
  const c = p.node.Contents(), xs = c instanceof PDFArray ? c.asArray().map((r) => p.doc.context.lookup(r)) : [c];
  return xs.map((x) => (x instanceof PDFRawStream ? strFromU8(decodePDFRawStream(x).decode()) : String(x))).join("\n");
});
const tintas = async (b: Uint8Array) => (await miolo(b)).flatMap((t) => [...t.matchAll(/^([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) k$/gm)].map((m) => m.slice(1, 5).map((x) => Math.round(Number(x) * 100))));

describe("o que a pessoa compra", () => {
  it("todo contorno de letra fecha, em todas as letras: a máquina de corte segue o risco", () => {
    for (const f of FONTS) for (const i of renderLogo({ ...spec, name: "Lia & Zé 8ç", font: f.id }, kit).items) for (const parte of i.d.split(/(?=M)/).filter((x) => x.trim())) expect(parte.trim(), f.id).toMatch(/[Zz]$/);
  });
  it("o LEIA-ME só cita arquivos que estão no pacote", async () => {
    for (const [tier, s] of [["logo", spec], ["identidade", { ...spec, tagline: "" }], ["kit", spec]] as const) {
      const z = unzipSync(await buildZip(s, tier)), nomes = Object.keys(z), leia = strFromU8(z[nomes.find((n) => n.endsWith("LEIA-ME.txt"))!]);
      const citados = [...leia.matchAll(/(?:(?:logo|versoes|aplicacoes|impressao)\/)?doce-amora-[a-z0-9-]+(?:\.[a-z]+)?/g)].map((m) => m[0]); expect(citados.length).toBeGreaterThan(2);
      for (const c of citados) expect(nomes.some((n) => n.includes(c)), `${tier}: ${c}`).toBe(true);
      expect(leia).toContain("busca.inpi.gov.br"); expect(leia).not.toMatch(/undefined|NaN/); if (tier === "identidade") expect(leia).not.toContain("sem-frase");
      expect(nomes.filter((n) => !n.includes("LEIA-ME") && !/\/doce-amora-[^/]+$/.test(n))).toEqual([]);
    }
  }, 60_000);
  it("a versão para outro fundo diz qual fundo", async () => {
    const nomes = async (s: LogoSpec) => Object.keys(unzipSync(await buildZip(s, "identidade"))).filter((n) => n.includes("para-fundo")).map((n) => n.match(/para-fundo-(claro|escuro)/)![1]);
    const claro = { ...spec, colors: { bg: "#ffffff", primary: "#8a2e2e", text: "#1a1d24", accent: "#c46f33" } }, escuro = { ...spec, colors: { bg: "#161a22", primary: "#ffb22e", text: "#ffffff", accent: "#e85d8a" } };
    expect(new Set(await nomes(claro))).toEqual(new Set(["escuro"])); expect(new Set(await nomes(escuro))).toEqual(new Set(["claro"]));
  }, 60_000);
  it("existe um logo com fundo, para quem tem letra branca", async () => { for (const s of propose({ ...emptyBrief(), name: "Doce Amora", purpose: "comida" }, 4)) expect((await sharp(await faz("logo-fundo-png", s)).stats()).isOpaque).toBe(true); expect((await sharp(await buildSample(spec)).stats()).isOpaque).toBe(true); });
  it("as imagens dizem a medida de impressão", async () => {
    const dpi = async (id: string) => (await sharp(await faz(id, spec)).metadata()).density!; expect(await dpi("logo-png")).toBe(300);
    expect((1080 / (await dpi("cartao"))) * 25.4).toBeCloseTo(90, 0); expect((1200 / (await dpi("adesivo"))) * 25.4).toBeCloseTo(50, 0);
  });
  it("impressão sai em CMYK que respeita a cor, e o preto usa uma tinta só", async () => {
    const verde: LogoSpec = { ...spec, colors: { bg: "#ffffff", primary: "#12873f", text: "#12873f", accent: "#12873f" } };
    for (const id of ["cartao-pdf", "adesivo-pdf", "etiqueta-pdf"]) { const t = await tintas(await faz(id, verde)); expect(t.length, id).toBeGreaterThan(1); const v = t.find(([c]) => c > 40)!; expect(v[2], `${id}: verde precisa de amarelo`).toBeGreaterThan(60); }
    for (const t of await tintas(await faz("logo-black-pdf", verde))) expect(t).toEqual([0, 0, 0, 100]);
    expect(await tintas(await faz("logo-pdf", verde))).toEqual([]);
  });
  it("adesivo e etiqueta têm corte e sangria gravados", async () => {
    for (const [id, w, h] of [["adesivo-pdf", 50, 50], ["etiqueta-pdf", 100, 63.3]] as const) { const p = (await PDFDocument.load(await faz(id, spec))).getPage(0), mm = (v: number) => (v / 72) * 25.4, t = p.getTrimBox(); expect(mm(t.width)).toBeCloseTo(w, 0); expect(mm(t.height)).toBeCloseTo(h, 0); expect(mm(p.getWidth())).toBeCloseTo(w + 6, 0); }
  });
  it("a etiqueta para gráfica leva a faixa até a sangria quando há algo escrito, mesmo só o telefone", async () => {
    const n = async (c: object) => (await tintas(await faz("etiqueta-pdf", { ...spec, contact: c as never }))).length, vazia = await n({});
    expect(await n({ product: "🎂" })).toBe(vazia); expect(await n({ phone: "11 90000-0000" })).toBeGreaterThan(vazia);
    const a = renderApp("etiqueta", { ...spec, contact: { product: "🎂", link: "✨" } as never }, kit); for (const i of a.items) expect(i.d).not.toMatch(/NaN|Infinity/);
  });
  it("fundo rosa escolhido pela pessoa continua rosa nas peças", () => {
    const rosa: LogoSpec = { ...spec, colors: { bg: "#e85d8a", primary: "#ffffff", text: "#ffffff", accent: "#ffffff" } };
    for (const k of ["avatar", "verso", "post", "story", "capa", "appicon"] as const) expect(renderApp(k, rosa, kit).bg, k).toBe("#e85d8a"); expect(variantColors(rosa.colors, "dark").text).not.toBe("#ffffff");
  });
  it("preto no amarelo continua amarelo em todas as peças", async () => {
    const amarelo: LogoSpec = { ...spec, colors: { bg: "#ffd400", primary: "#111111", text: "#111111", accent: "#111111" } };
    for (const k of ["avatar", "verso", "post", "story", "capa", "facebook", "appicon"] as const) expect(renderApp(k, amarelo, kit).bg, k).toBe("#ffd400");
    expect(renderApp("adesivo", amarelo, kit).items[0].fill).toBe("#ffd400"); expect((await tintas(await faz("adesivo-pdf", amarelo)))[0][2]).toBeGreaterThan(80);
    // Fundo clarinho com símbolo de cor forte é o caso comum: a cor da marca é a do símbolo.
    for (const bg of ["#ffffff", "#ffe9ef", "#f4f7e8"]) expect(renderApp("post", { ...spec, colors: { bg, primary: "#c2185b", text: "#4a0e27", accent: "#f06292" } }, kit).bg, bg).toBe("#c2185b");
  });
  it("e-mail comprido continua legível no verso do cartão", async () => {
    const com = (link: string) => renderApp("verso", { ...spec, contact: { name: "Marcos Antônio", phone: "(11) 98765-4321", link } }, kit).items, longo = "marcosantonio.autopecastrovao@hotmail.com.br";
    // 1,4 mm de altura de letra é o mínimo que o teste do logo cobra; o cartão tem 90 mm em 1080 pontos.
    for (const l of [longo, "@doceamora", `${longo.slice(0, 20)}${longo}`.slice(0, 50)]) { const alturas = com(l).map((i) => i.cap).filter((x): x is number => !!x); expect(Math.min(...alturas) * (90 / 1080), l).toBeGreaterThan(1.4); }
    const b = boxOf(com(longo)); expect(b.x).toBeGreaterThan(60); expect(b.x + b.w).toBeLessThan(1020); expect(b.y + b.h).toBeLessThan(560);
  });
  it("o SVG diz a própria medida, a mesma do PDF", async () => {
    for (const [id, mm] of [["logo-svg", 120], ["logo-black-svg", 120], ["simbolo-svg", 60]] as const) { const t = strFromU8(await faz(id, spec)), m = t.match(/viewBox="0 0 ([\d.]+) ([\d.]+)" width="([\d.]+)mm" height="([\d.]+)mm"/)!; expect(Number(m[3]), id).toBe(mm); expect(Number(m[4]) / Number(m[3])).toBeCloseTo(Number(m[2]) / Number(m[1]), 2); }
  });
  it("o post mostra o perfil, nunca o telefone, e não tem risco solto", () => {
    const itens = (c?: object) => renderApp("post", { ...spec, contact: c as never }, kit).items, base = itens();
    expect(itens({ phone: "11 90000-0000" })).toEqual(base); expect(boxOf(itens({ link: "@doceamora" })).h).toBeGreaterThan(boxOf(base).h);
  });
  it("tamanho mínimo nunca promete um símbolo que vira borrão", () => { const m = tamanhoMinimo({ ...spec, name: "Lia", tagline: "" }, kit); expect(m.mm).toBeGreaterThanOrEqual(10); expect(m.px).toBeGreaterThanOrEqual(40); });
});
describe("texto e tinta para a gráfica", () => {
  it("cinza e quase preto vão só na tinta preta", async () => {
    const base = propose({ ...emptyBrief(), name: "Bela Casa", purpose: "loja" }, 1)[0], s = { ...base, colors: { primary: "#333333", accent: "#333333", text: "#1c1c1c", bg: "#ffffff" } };
    const usadas = await tintas(await faz("cartao-pdf", s)); expect(usadas.length).toBeGreaterThan(0);
    for (const [c, m, y] of usadas) expect([c, m, y]).toEqual([0, 0, 0]);
  });
});
