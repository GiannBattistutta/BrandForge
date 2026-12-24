"use client";
import { useMemo } from "react";
import { TAG_FONT } from "@/engine/logo";
import { daltonicos, tamanhoMinimo, testar, type Checagem, type Nota } from "@/engine/teste";
import type { LogoSpec } from "@/engine/types";
import { useKit } from "@/lib/client";
import { Aplicacao, Logo } from "./Logo";

const NOTA: Record<Nota, [string, string]> = { ok: ["Passou", "m5 12.500 4.500 4.500L19 7"], cuidado: ["Cuidado", "M12 6v8m0 3.500v.5"], problema: ["Precisa de ajuste", "m6 6 12 12M18 6 6 18"] };
/** O teste só roda quando a tela pede: são várias montagens do logo por vez. */
export function useTeste(spec: LogoSpec, ligado = true) {
  const kit = useKit([spec.font, TAG_FONT[spec.style]]);
  return useMemo(() => { if (!kit || !ligado) return null; const lista = testar(spec, kit); return { lista, passou: lista.filter((c) => c.nota === "ok").length, minimo: tamanhoMinimo(spec, kit) }; }, [kit, spec, ligado]);
}
function Previa({ c, spec }: { c: Checagem; spec: LogoSpec }) {
  if (c.id === "cartao") return <Aplicacao spec={spec} kind="cartao" />;
  if (c.id === "placa") return <Aplicacao spec={spec} kind="fachada" />;
  if (c.id === "bordado") return <Aplicacao spec={spec} kind="camiseta" />;
  return <Logo decor spec={c.id === "daltonismo" ? daltonicos(spec) : spec} />;
}
export function Teste({ spec, aoCorrigir }: { spec: LogoSpec; aoCorrigir: (s: LogoSpec, rotulo: string) => void }) {
  const t = useTeste(spec);
  if (!t) return <div className="testes" aria-busy="true" />;
  return <div className="testes">
    <p><strong id="teste-t" tabIndex={-1}>Passou em {t.passou} de {t.lista.length} testes.</strong> Medimos o seu logo nos tamanhos em que ele vai aparecer. Imprima com pelo menos {t.minimo.mm} mm de largura.</p>
    <ul>{t.lista.map((c) => { const [rotulo, d] = NOTA[c.nota], cheio = c.id === "cartao" || c.id === "placa" || c.id === "bordado"; return <li key={c.id} className="checa">
      <div className="quadro" style={cheio ? { padding: 0, overflow: "hidden", background: "#dfe9ef" } : { background: c.id === "daltonismo" ? daltonicos(spec).colors.bg : spec.colors.bg, padding: c.id === "celular" ? 26 : undefined }}><Previa c={c} spec={spec} /></div>
      <h2 className="menor">{c.titulo}</h2>
      <p className={`nota ${c.nota}`}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{rotulo}</p>
      <div><p className="pequeno">{c.texto}</p>{c.conserto && <button type="button" className="bt mini" onClick={() => aoCorrigir(c.conserto!.spec, c.conserto!.rotulo)}>{c.conserto.rotulo}</button>}</div>
    </li>; })}</ul></div>;
}
