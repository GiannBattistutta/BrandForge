"use client";
import { memo, useMemo } from "react";
import { renderApp, type AppKind } from "@/engine/apps";
import { toSvg } from "@/engine/geom";
import { renderLogo, renderSymbol, SCRIPT_FONTS, TAG_FONT, type Variant } from "@/engine/logo";
import { descreve } from "@/engine/descreve";
import type { LogoSpec } from "@/engine/types";
import { kitCom, useKit } from "@/lib/client";

const label = (s: LogoSpec) => ` role="img" aria-label="${`Logo ${s.name}: ${descreve(s)}`.replace(/[&<>"]/g, " ")}"`;
/** O SVG vem do motor, que só emite curvas e cores validadas; o nome entra como desenho, nunca como texto. */
export const Logo = memo(function Logo({ spec, variant, decor }: { spec: LogoSpec; variant?: Variant; decor?: boolean }) {
  const kit = useKit([spec.font, TAG_FONT[spec.style]]);
  const html = useMemo(() => (kit && spec.name ? toSvg(renderLogo(spec, kit, { pad: 0, variant }), decor ? ' aria-hidden="true"' : label(spec)) : ""), [kit, spec, variant, decor]);
  return html ? <span className="logo" dangerouslySetInnerHTML={{ __html: html }} /> : <span className="logo vazio" />;
});
/** As duas receitas dão o mesmo desenho na tela? Letra que ainda não chegou conta como diferente. */
export function mesmoDesenho(a: LogoSpec, b: LogoSpec): boolean {
  const letra = (s: LogoSpec) => (s.layout === "badge" && SCRIPT_FONTS.has(s.font) ? TAG_FONT[s.style] : s.font), kit = kitCom([letra(a), letra(b), TAG_FONT[a.style], TAG_FONT[b.style]]);
  if (letra(a) !== letra(b) || !kit) return JSON.stringify(a) === JSON.stringify(b);
  const ve = (s: LogoSpec) => toSvg(renderLogo(s, kit, { pad: 0, bg: true })); return ve(a) === ve(b);
}
export const Aplicacao = memo(function Aplicacao({ spec, kind }: { spec: LogoSpec; kind: AppKind }) {
  const kit = useKit([spec.font, TAG_FONT[spec.style]]);
  const html = useMemo(() => (kit ? toSvg(renderApp(kind, spec, kit, true), ' aria-hidden="true"') : ""), [kit, spec, kind]);
  return html ? <span className="logo" dangerouslySetInnerHTML={{ __html: html }} /> : <span className="logo vazio" />;
});
export const Marca = memo(function Marca({ mark }: { mark: LogoSpec["mark"] }) {
  const kit = useKit([]);
  const html = useMemo(() => (kit ? toSvg(renderSymbol({ ...BASE, mark }, kit, { pad: 0 }), ' aria-hidden="true"') : ""), [kit, mark]);
  return html ? <span className="logo" dangerouslySetInnerHTML={{ __html: html }} /> : <span className="logo vazio" />;
}, (a, b) => JSON.stringify(a.mark) === JSON.stringify(b.mark));
const BASE: LogoSpec = { v: 1, name: "A", tagline: "", purpose: "loja", style: "limpo", layout: "stacked", mark: { type: "none" }, shape: "none", font: "outfit", letterCase: "original", tracking: 0, markScale: 1, gap: 1, detail: "none", accentWord: false, colors: { primary: "#0b3d2e", accent: "#7fa998", text: "#0b3d2e", bg: "#ffffff" } };
