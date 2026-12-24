import { describe, expect, it } from "vitest";
import { renderApp } from "@/engine/apps";
import { contrast, hexToOklch } from "@/engine/color";
import { renderLogo, renderSymbol } from "@/engine/logo";
import { emptyBrief, propose } from "@/engine/propose";
import { PURPOSES } from "@/engine/purposes";
import { CARTAO } from "@/engine/logo";
import { boxOf } from "@/engine/geom";
import { pareceRegistro } from "@/engine/marks";
import { corrigirCores, some, tamanhoMinimo, testar } from "@/engine/teste";
import { serverKit } from "@/engine/server-kit";
import { LogoSpecSchema, type LogoSpec } from "@/engine/types";

const kit = serverKit();
const spec = propose({ ...emptyBrief(), name: "Doce Jasmim", purpose: "comida" }, 1)[0];

describe("teste do logo", () => {
  it("todo conserto oferecido resolve de verdade", () => {
    let n = 0;
    for (const base of propose({ ...emptyBrief(), name: "Associação dos Moradores da Vila", tagline: "juntos por um bairro melhor para todos nós", purpose: "ong" }, 12))
      for (const s of [base, { ...base, tracking: 0.3, colors: { ...base.colors, primary: "#ffe9a8", text: "#dddddd", bg: "#ffffff" } }, { ...base, mark: { type: "monogram", text: "C" } as const, shape: "circle" as const, layout: "stacked" as const }])
        for (const c of testar(s, kit)) if (c.conserto) { n++; expect(testar(c.conserto.spec, kit).find((x) => x.id === c.id)?.nota ?? "ok", `${s.layout} ${c.id} ${c.conserto.rotulo}`).toBe("ok"); expect(LogoSpecSchema.safeParse(c.conserto.spec).success).toBe(true); }
    expect(n).toBeGreaterThan(10);
  }, 60_000);
  it("avisa quando some no fundo e corrige", () => { const s = { ...spec, layout: "stacked" as const, colors: { primary: "#f4f4f4", accent: "#eeeeee", text: "#eeeeee", bg: "#ffffff" } }; expect(some(s)).toEqual(["o nome", "a cor principal"]); expect(some(corrigirCores(s))).toEqual([]); });
  it("vê quando só a cor dos detalhes some, na forma abstrata", () => { const s = { ...spec, layout: "horizontal" as const, shape: "none" as const, mark: { type: "geo", kind: "elos", seed: 1 } as LogoSpec["mark"], colors: { primary: "#0b3d2e", accent: "#fafafa", text: "#0b3d2e", bg: "#ffffff" } }; expect(some(s)).toEqual(["a cor dos detalhes"]); expect(some(corrigirCores(s))).toEqual([]); expect(some({ ...s, mark: { type: "icon", id: "heart", look: "duo" } as LogoSpec["mark"] })).toEqual([]); });
  it("ícone de site sem símbolo não vira ©", () => { const f = (shape: LogoSpec["shape"]) => JSON.stringify(renderSymbol({ ...spec, name: "Contaí", layout: "wordmark", mark: { type: "none" }, shape }, kit).items); expect(f("ring")).toBe(f("squircle")); expect(f("circle")).toBe(f("squircle")); });
  it("no papel branco do adesivo e da assinatura nada some", () => {
    const s: LogoSpec = { ...spec, layout: "horizontal", shape: "none", mark: { type: "icon", id: "heart", look: "fill" }, colors: { primary: "#ffffff", accent: "#ffffff", text: "#1a1a1a", bg: "#ff69b4" } };
    for (const k of ["adesivo", "assinatura"] as const) expect(renderApp(k, s, kit).items.filter((i) => i.fill && i.fill !== "#ffffff" && i.fill !== "#d5d8de" && contrast(i.fill, "#ffffff") >= 1.75).length, k).toBeGreaterThan(2);
  });
  it("no adesivo, cor clara vira a mesma cor mais forte, nunca cinza", () => {
    const cinza = (h: string) => hexToOklch(h).c < 0.03, base = { ...spec, mark: { type: "icon", id: "cake", look: "duo" } as LogoSpec["mark"] };
    for (const bg of ["#ffffff", "#ff69b4"]) for (const p of ["#ffc0cb", "#ffe100", "#cfe6f5", "#ffffff"]) for (const layout of ["badge", "block", "horizontal", "stacked"] as const) for (const k of ["adesivo", "assinatura"] as const) {
      if (bg === "#ffffff" && p === "#ffffff") continue;
      const s: LogoSpec = { ...base, layout, shape: layout === "badge" ? "circle" : "none", tagline: "", colors: { primary: p, accent: "#7a1f3d", text: bg === "#ffffff" ? "#1a1a1a" : "#ffffff", bg } };
      const fora = new Set(["#ffffff", "#d5d8de", "#5a606b", "#1a1a1a"]);
      for (const i of renderApp(k, s, kit).items) if (i.fill && !fora.has(i.fill) && contrast(i.fill, "#000000") < 17) expect(cinza(i.fill), `${k} ${layout} ${p} em ${bg}: ${i.fill}`).toBe(false);
    }
  });
  it("uma letra em círculo não vira sinal de copyright", () => {
    expect(pareceRegistro("C", "circle")).toBe(true); expect(pareceRegistro("C", "squircle")).toBe(false);
    for (const name of ["Contaí", "Rosa", "Pipa"]) for (const p of PURPOSES) for (const s of propose({ ...emptyBrief(), name, purpose: p.id }, 12)) expect(testar(s, kit).some((c) => c.id === "registro")).toBe(false);
  });
  it("largura mínima cresce com a frase longa", () => { const curto = tamanhoMinimo({ ...spec, tagline: "" }, kit), longo = tamanhoMinimo({ ...spec, tagline: "bolos e doces finos para a sua festa" }, kit); expect(curto.semFrase).toBeNull(); expect(longo.mm).toBeGreaterThan(curto.mm); expect(longo.semFrase!.mm).toBeLessThan(longo.mm); });
  it("a frase cabe no selo e no cartão", () => { for (const s of propose({ ...emptyBrief(), name: "Ação Única", tagline: "saúde e bem-estar", purpose: "saude" }, 12)) { const r = renderLogo({ ...s, layout: "badge", shape: "circle" }, kit, { pad: 0 }), b = boxOf(r.items); expect(Math.abs(b.w - b.h)).toBeLessThan(2); } expect(CARTAO.minimo).toBeGreaterThan(1); });
});
