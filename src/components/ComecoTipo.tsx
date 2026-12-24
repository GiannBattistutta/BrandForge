"use client";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { emptyBrief, propose, variados } from "@/engine/propose";
import { limpa } from "@/engine/text";
import { local } from "@/lib/client";
import { Logo } from "./Logo";
import { SemLetra } from "./SemLetra";

/** O começo de cada página de tipo: a pessoa já disse para o que é ao chegar aqui, então falta só o nome. */
export function ComecoTipo({ para, purpose, about, abre, exemplo, prontos }: { para: string; purpose: string; about: string; abre: string; exemplo: string; prontos: { bg: string; src: string; fala: string }[] }) {
  const nav = useRouter(), [name, setName] = useState(""), [err, setErr] = useState(false);
  // O voltar das opções ou da entrevista encontra o nome que a pessoa já tinha escrito.
  useEffect(() => { const era = history.state?.nome; if (typeof era === "string") setName(era); }, []);
  const escreve = (v: string) => { setName(v); setErr(false); history.replaceState({ ...history.state, nome: v }, ""); };
  const shown = useDeferredValue(limpa(name));
  const meus = useMemo(() => (shown ? variados(propose({ ...emptyBrief(), name: shown, purpose, about }, 12), 4) : null), [shown, purpose, about]);
  const ir = () => { local.set("brief", { ...emptyBrief(), name: name.trim(), purpose, about }); local.set("answers", null); local.set("round", 0); nav.push("/propostas"); };
  return <section className="abre"><div className="larga">
    <div><h1>Logo para {para}</h1>
      <p style={{ marginTop: "1rem", maxWidth: "46ch", fontSize: "1.125rem" }}>{abre} Escreva o nome e veja 12 opções na hora, de graça.</p>
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (limpa(name)) return ir(); setErr(true); document.getElementById("nome")?.focus(); }}>
        <div className="campo"><label htmlFor="nome">Nome para o logo</label>
          <input id="nome" className="nome" value={name} maxLength={40} autoComplete="off" placeholder={`Ex.: ${exemplo}`} aria-invalid={err || undefined} aria-describedby={err ? "nome-e" : undefined} onChange={(e) => escreve(e.target.value)} />
          {err && <p className="erro" id="nome-e">Escreva um nome. Se ainda não tem, toque em “Não sei o que quero”.</p>}<SemLetra t={name} /></div>
        <div className="pilha" style={{ gap: ".625rem" }}><button className="bt forte toda">Ver meus logos</button>
          <button type="button" className="bt toda" onClick={() => { local.set("answers", { about, purpose, daPagina: true, ...(limpa(name) ? { name: name.trim() } : {}) }); nav.push("/entrevista"); }}>Não sei o que quero: me ajude</button></div>
      </form></div>
    <div className="folha" aria-live="off">{meus ? meus.map((s, i) => <div key={i} className="adesivo" style={{ background: s.colors.bg }}><Logo spec={s} decor /></div>) : prontos.map((p, i) => <div key={i} className="adesivo" style={{ background: p.bg }}><span className="logo"><img src={p.src} alt={p.fala} /></span></div>)}</div>
  </div></section>;
}
