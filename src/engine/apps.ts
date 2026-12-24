import type { Kit } from "./kit";
import type { LogoSpec } from "./types";
import { contrast, ensureContrast, hexToOklch, isDark, luminance, oklch, onColor } from "./color";
import { boxOf, circle, fitInto, place, rect, ring, type Item, type Scene } from "./geom";
import { renderLogo, renderSymbol, TAG_FONT, variantColors, type Variant } from "./logo";
import { solid } from "./marks";
import { limpa, textItems } from "./text";

export const APP_KINDS = ["avatar", "cartao", "verso", "capa", "facebook", "post", "story", "adesivo", "etiqueta", "camiseta", "sacola", "fachada", "appicon", "favicon", "assinatura"] as const;
export type AppKind = (typeof APP_KINDS)[number];
/** `file`: vira arquivo pronto para usar no kit. As demais são só visualização. */
export const APPS: Record<AppKind, { label: string; w: number; h: number; file: boolean; note: string }> = {
  avatar: { label: "Foto de perfil", w: 1080, h: 1080, file: true, note: "Instagram, WhatsApp e TikTok" },
  cartao: { label: "Cartão de visita", w: 1080, h: 600, file: true, note: "90 × 50 mm" },
  verso: { label: "Verso do cartão", w: 1080, h: 600, file: true, note: "Preencha seus dados em Nome" },
  capa: { label: "Capa do YouTube", w: 2560, h: 1440, file: true, note: "Logo dentro da área segura" },
  facebook: { label: "Capa do Facebook", w: 1640, h: 720, file: true, note: "Aparece inteira no celular e no computador" },
  post: { label: "Post de abertura", w: 1080, h: 1350, file: true, note: "Instagram 4:5" },
  story: { label: "Story", w: 1080, h: 1920, file: true, note: "Instagram e status do WhatsApp" },
  adesivo: { label: "Adesivo redondo", w: 1200, h: 1200, file: true, note: "Para embalagem e lembrancinha" },
  etiqueta: { label: "Etiqueta de produto", w: 1200, h: 760, file: true, note: "Com o nome do produto e o seu contato" },
  camiseta: { label: "Camiseta", w: 1000, h: 1000, file: false, note: "Visualização" },
  sacola: { label: "Sacola", w: 1000, h: 1000, file: false, note: "Visualização" },
  fachada: { label: "Fachada", w: 1200, h: 760, file: false, note: "Visualização" },
  appicon: { label: "Ícone de app", w: 1024, h: 1024, file: true, note: "App Store e Google Play" },
  favicon: { label: "Ícone de site", w: 512, h: 512, file: true, note: "Aba do navegador" },
  assinatura: { label: "Assinatura de e-mail", w: 1200, h: 400, file: true, note: "Imagem para colar no e-mail" },
};

/** Preto no amarelo: a cor da marca está no fundo, não no desenho. Rosa bem claro com símbolo magenta é o contrário. */
export const fundoForte = (c: LogoSpec["colors"]) => { const f = hexToOklch(c.bg).c; return !isDark(c.bg) && luminance(c.primary) <= luminance(c.bg) && (f > 0.1 || (f > 0.05 && hexToOklch(c.primary).c < 0.03)); };
/** Fundo colorido da marca e a versão do logo que funciona sobre ele. */
function onBrand(spec: LogoSpec): { bg: string; spec: LogoSpec } {
  // Logo branco em fundo rosa: o rosa é a marca. Trocar pelo "principal" deixaria tudo branco com letra preta.
  const proprio = isDark(spec.colors.bg) || (hexToOklch(spec.colors.bg).c > 0.06 && luminance(spec.colors.primary) > luminance(spec.colors.bg)) || fundoForte(spec.colors);
  const bg = proprio ? spec.colors.bg : spec.colors.primary;
  const on = onColor(bg, "#16181d");
  const ok = contrast(spec.colors.accent, bg) >= 2.2 ? spec.colors.accent : on;
  return { bg, spec: proprio ? spec : { ...spec, colors: { bg, primary: on, text: on, accent: ok } } };
}
const inner = (s: Scene): Item[] => s.items;
/** O que a pessoa preencheu e dá para desenhar. Só emoji conta como vazio. */
const dados = (s: LogoSpec) => { const c = s.contact ?? {}, l = (t = "") => limpa(t).trim(); return { name: l(c.name), role: l(c.role), phone: l(c.phone), link: l(c.link), product: l(c.product) }; };
/** A etiqueta tem faixa colorida quando há algo para escrever nela. */
export const etiquetaEscrita = (s: LogoSpec) => { const d = dados(s); return !!(d.product || d.phone || d.link); };

/** `guide` mostra textos de exemplo no lugar do que falta preencher. No arquivo final eles nunca saem. */
export function renderApp(kind: AppKind, spec: LogoSpec, kit: Kit, guide = false): Scene {
  const { w, h } = APPS[kind], c = spec.colors;
  const logo = (x: number, y: number, bw: number, bh: number, sp = spec, v: Variant = "color") => fitInto(inner(renderLogo(sp, kit, { pad: 0, variant: v })), { x, y, w: bw, h: bh });
  const sym = (x: number, y: number, bw: number, bh: number, sp = spec) => fitInto(inner(renderSymbol(sp, kit, { pad: 0 })), { x, y, w: bw, h: bh });
  const label = (t: string, size: number, x: number, y: number, fill: string, center = false) => {
    const it = textItems(kit, TAG_FONT[spec.style], limpa(t), { size, fill }), b = boxOf(it);
    return place(it, 1, center ? x - b.w / 2 - b.x : x, y);
  };
  const brand = onBrand(spec), forte = fundoForte(c), escreve = forte && contrast(c.text, c.bg) >= 4.5 ? c.text : onColor(brand.bg);
  // O ícone já é um quadrado: iniciais no lugar do símbolo entram direto, sem um segundo quadro dentro dele.
  const icone: LogoSpec = spec.mark.type === "none" || spec.layout === "wordmark" ? { ...brand.spec, shape: "none" } : brand.spec;
  const tint = isDark(c.bg) ? oklch(0.93, 0.02, hexToOklch(c.primary).h) : oklch(0.95, 0.02, hexToOklch(c.primary).h);
  const light = isDark(c.bg) ? { ...spec, colors: variantColors(c, "dark") } : spec;
  // Adesivo e assinatura são brancos, menos o adesivo de quem escolheu um fundo forte: símbolo branco num logo rosa sumiria. Ele herda a cor do fundo.
  // Selo e placa cheios já trazem o próprio fundo: neles a cor clara aparece bem e fica como a pessoa escolheu.
  const lc = light.colors, claro = "#ffffff", ve = (h: string) => contrast(h, claro), detalhe = spec.mark.type === "geo" || spec.detail !== "none";
  const cheio = (spec.layout === "block" || (spec.layout === "badge" && solid(spec.shape))) && ve(lc.primary) >= ve(lc.bg);
  const some = (ve(lc.primary) < 1.8 && !cheio) || ve(lc.text) < 3 || (detalhe && ve(lc.accent) < 1.8);
  /** A cor de mais presença do logo empresta o tom ao que sumiria: cinza não era cor de ninguém. */
  const presente = ve(lc.bg) > ve(lc.primary) ? lc.bg : lc.primary, tinta = (h: string, min: number) => (ve(h) >= min ? h : ensureContrast(ve(h) < 1.8 ? presente : h, claro, min));
  const cor = ve(lc.primary) >= 1.8 || cheio ? lc.primary : ensureContrast(presente, claro, 3), tom = hexToOklch(cor);
  const apoio = !detalhe || ve(lc.accent) >= 1.8 ? lc.accent : oklch(tom.l > 0.6 ? 0.45 : 0.74, Math.min(tom.c, 0.12), tom.h);
  const papel = some ? { ...light, colors: { bg: claro, text: tinta(lc.text, 4.6), accent: apoio, primary: cor } } : light;
  const compact = spec.layout === "badge" || spec.layout === "block";
  // Em peças largas o símbolo vai ao lado do nome; empilhado, o logo ficaria minúsculo.
  const wide = (s: LogoSpec): LogoSpec => (s.layout === "stacked" ? { ...s, layout: "horizontal", detail: "none" } : s.layout === "badge" ? { ...s, layout: "horizontal", shape: "none" } : s);
  const data = dados(spec);
  const say = guide ? { name: data.name || "Seu nome", role: data.role, phone: data.phone || "(11) 90000-0000", link: data.link || "@seuperfil", product: data.product || "Nome do produto" } : data;
  /** Linhas de texto que encolhem para caber na largura. */
  const column = (rows: [string, number, string][], x: number, cy: number, max: number) => {
    const its = rows.filter(([t]) => t).map(([t, size, fill]) => { const it = label(t, size, 0, 0, fill), k = Math.min(1, max / Math.max(1, boxOf(it).w)); return { it, k, step: size * 1.5 }; });
    let y = cy - its.reduce((n, r) => n + r.step, 0) / 2;
    return its.flatMap((r) => { y += r.step; return place(r.it, r.k, x, y - r.step * 0.34); });
  };
  switch (kind) {
    case "avatar": {
      // Área útil é o círculo: redes sociais cortam os cantos.
      const box: [number, number, number, number] = compact ? [150, 150, 780, 780] : [240, 240, 600, 600];
      return { w, h, bg: brand.bg, items: compact && spec.layout === "badge" ? logo(...box, brand.spec) : sym(...box, brand.spec) };
    }
    case "appicon": return { w, h, bg: brand.bg, items: sym(252, 252, 520, 520, icone) };
    case "favicon": {
      return { w, h, bg: null, items: [{ d: rect(0, 0, 512, 512, 110), fill: brand.bg }, ...sym(96, 96, 320, 320, icone)] };
    }
    case "cartao": return { w, h, bg: c.bg, items: logo(180, 96, 720, 408) };
    case "verso": {
      const ink = escreve, rows: [string, number, string][] = [[say.name, 58, ink], [say.role, 34, ink], [say.phone, 38, ink], [say.link, 38, ink]];
      // E-mail comprido espremido ao lado do símbolo sai menor do que se lê no papel: o símbolo sobe e a linha ganha o cartão inteiro.
      if (rows.some(([t, size]) => t && 600 / Math.max(1, boxOf(label(t, size, 0, 0, ink)).w) < 0.85)) { const s = sym(100, 80, 260, 130, brand.spec); return { w, h, bg: brand.bg, items: [...column(rows, 100, 385, 880), ...place(s, 1, 100 - boxOf(s).x, 0)] }; }
      return { w, h, bg: brand.bg, items: rows.some(([t]) => t) ? [...column(rows, 100, 300, 600), ...sym(770, 195, 210, 210, brand.spec)] : sym(400, 160, 280, 280, brand.spec) };
    }
    // O celular corta os lados e o computador corta em cima e embaixo; a foto do perfil cobre o canto de baixo.
    case "facebook": return { w, h, bg: brand.bg, items: logo(370, 170, 900, 330, wide(brand.spec)) };
    case "capa": return { w, h, bg: brand.bg, items: logo(680, 540, 1200, 360, wide(brand.spec)) };
    case "post": {
      // Só o site ou perfil: o telefone é da pessoa, e o post é público.
      const fala = data.link;
      if (!fala) return { w, h, bg: brand.bg, items: logo(130, 325, 820, 700, brand.spec) };
      const it = label(fala, 46, 0, 0, escreve), k = Math.min(1, 920 / boxOf(it).w);
      return { w, h, bg: brand.bg, items: [...logo(130, 285, 820, 640, brand.spec), ...place(it, k, 540 - (boxOf(it).x + boxOf(it).w / 2) * k, 1130)] };
    }
    case "story": return { w, h, bg: brand.bg, items: logo(150, 560, 780, 800, brand.spec) };
    case "adesivo": {
      const s = compact ? 860 : 700;
      return { w, h, bg: null, items: [{ d: circle(600, 600, 590), fill: forte ? c.bg : "#ffffff" }, { d: ring(600, 600, 590, 6), fill: forte ? c.bg : "#d5d8de" }, { d: ring(600, 600, 556, 10), fill: forte ? c.primary : papel.colors.primary }, ...logo(600 - s / 2, 600 - s * 0.36, s, s * 0.72, forte ? spec : papel)] };
    }
    case "etiqueta": {
      const base = { d: rect(0, 0, w, h, 60), fill: light.colors.bg }, faixa = light.colors.primary, contato = [say.phone, say.link];
      // Sem nada para escrever, a faixa seria uma tarja vazia: a etiqueta vira o logo com uma moldura.
      if (!say.product && !contato.some(Boolean)) return { w, h, bg: null, items: [base, { d: rect(34, 34, w - 68, h - 68, 36) + rect(44, 44, w - 88, h - 88, 28, true), fill: faixa }, ...logo(190, 130, 820, 500, light)] };
      // O contato é letra miúda e vai impresso: branco no dourado passa num título, aqui não.
      const ink = contrast(onColor(faixa), faixa) >= 4.5 || contrast("#16181d", faixa) < 4.5 ? onColor(faixa) : "#16181d", junta = (ts: string[], size: number, cy: number): Item[] => {
        let x = 0; const its = ts.filter(Boolean).flatMap((t) => { const it = label(t, size, 0, 0, ink), b = boxOf(it), r = place(it, 1, x - b.x, 0); x += b.w + size * 1.3; return r; });
        if (!its.length) return [];
        const b = boxOf(its), k = Math.min(1, 1060 / b.w); return place(its, k, 600 - (b.w * k) / 2 - b.x * k, cy);
      };
      const dois = !!say.product && contato.some(Boolean);
      return { w, h, bg: null, items: [base, { d: rect(0, h - 210, w, 210, 60) + rect(0, h - 210, w, 100), fill: faixa }, ...logo(230, 80, 740, 400, light),
        ...junta([say.product], dois ? 62 : 74, h - (dois ? 114 : 80)), ...junta(contato, dois ? 38 : 50, h - (dois ? 44 : 88))] };
    }
    case "assinatura": return { w, h, bg: "#ffffff", items: [...sym(40, 60, 280, 280, papel), { d: rect(370, 70, 4, 260), fill: tinta(papel.colors.accent, 1.8) }, ...column([[say.name || spec.name, 54, papel.colors.text], [say.role, 36, "#5a606b"], [say.phone, 36, "#5a606b"], [say.link, 36, "#5a606b"], [say.name ? spec.name : spec.tagline, 36, tinta(papel.colors.primary, 4.5)]], 430, 200, 720)] };
    case "camiseta": {
      const shirt = "M330 130C380 190 620 190 670 130L800 180L940 370L810 460L760 400V900H240V400L190 460L60 370L200 180Z";
      const dk = oklch(0.27, 0.03, hexToOklch(c.primary).h);
      return { w, h, bg: tint, items: [{ d: shirt, fill: dk }, { d: "M330 130C380 190 620 190 670 130L645 120C600 160 400 160 355 120Z", fill: oklch(0.2, 0.03, hexToOklch(c.primary).h) }, ...logo(290, 300, 420, 360, isDark(c.bg) || luminance(variantColors(c, "dark").bg) > 0.18 ? spec : { ...spec, colors: variantColors(c, "dark") })] };
    }
    case "sacola": return { w, h, bg: tint, items: [{ d: "M370 300V230A130 130 0 0 1 630 230V300H600V230A100 100 0 0 0 400 230V300Z", fill: oklch(0.5, 0.03, hexToOklch(c.primary).h) }, { d: "M230 290H770L800 900H200Z", fill: brand.bg }, { d: "M230 290H770L773 350H227Z", fill: "#000000", opacity: 0.08 }, ...logo(280, 410, 440, 380, brand.spec)] };
    case "fachada": {
      const stripes: Item[] = Array.from({ length: 12 }, (_, i) => ({ d: `M${60 + i * 90} 330H${150 + i * 90}V420A45 45 0 0 1 ${60 + i * 90} 420Z`, fill: i % 2 ? "#ffffff" : contrast(light.colors.primary, "#ffffff") < 1.3 ? brand.bg : light.colors.primary }));
      return { w, h, bg: tint, items: [{ d: rect(60, 60, 1080, 700), fill: oklch(0.86, 0.02, hexToOklch(c.primary).h) }, { d: rect(60, 60, 1080, 270), fill: brand.bg }, ...logo(210, 100, 780, 190, wide(brand.spec)), { d: rect(120, 440, 560, 320), fill: oklch(0.7, 0.03, 230) }, { d: rect(760, 440, 260, 320), fill: oklch(0.45, 0.03, 230) }, { d: circle(790, 610, 9), fill: "#ffffff" }, ...stripes] };
    }
  }
}
