"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { emptyBrief, type Brief } from "@/engine/propose";
import { HUES, PURPOSES, STYLES } from "@/engine/purposes";
import { tagIdeas } from "@/engine/interview";
import { STYLE_IDS } from "@/engine/types";
import { local } from "@/lib/client";
import { limpa } from "@/engine/text";
import { SemLetra } from "@/components/SemLetra";
import { Passos } from "@/components/Passos";

export default function Criar() {
  const nav = useRouter();
  const [b, setB] = useState<Brief>(emptyBrief()), [picked, setPicked] = useState(false), [err, setErr] = useState<"" | "nome" | "uso">("");
  useEffect(() => {
    const uso = new URLSearchParams(location.search).get("uso"), old = local.get("brief"); setPicked(!!old || PURPOSES.some((p) => p.id === uso));
    setB({ ...emptyBrief(), ...(old ?? {}), ...(uso && PURPOSES.some((p) => p.id === uso) ? { purpose: uso } : {}) });
  }, []);
  const up = (p: Partial<Brief>) => setB((x) => ({ ...x, ...p }));
  const flip = <T,>(xs: T[], x: T, max: number) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x].slice(-max));
  return <form className="estreita pilha" noValidate style={{ gap: "2rem", paddingBlock: "2rem 3rem" }} onSubmit={(e) => {
    e.preventDefault();
    if (!limpa(b.name)) { setErr("nome"); document.getElementById("n")?.focus(); return; }
    if (!picked) { setErr("uso"); document.getElementById("uso")?.scrollIntoView({ block: "center" }); return; }
    local.set("brief", { ...b, name: b.name.trim(), tagline: b.tagline.trim(), icons: [], symbol: undefined }); local.set("round", 0); local.set("answers", null); nav.push("/propostas");
  }}>
    <div className="pilha"><Passos n={1} /><h1>Novo logo</h1></div>
    <div className="ajuda"><p><strong>Não sabe o que quer?</strong> Responda perguntas fáceis e a gente decide junto.</p><Link href="/entrevista" className="bt mini">Me ajude a decidir</Link></div>
    <div className="campo"><label htmlFor="n">Nome para o logo</label><input id="n" value={b.name} maxLength={40} autoComplete="off" aria-invalid={err === "nome" || undefined} aria-describedby={err === "nome" ? "ne" : undefined} onChange={(e) => { up({ name: e.target.value }); setErr(""); }} />{err === "nome" && <p id="ne" className="erro">Escreva o nome que vai no logo, com letras ou números.</p>}<SemLetra t={b.name} /></div>
    <fieldset className="campo" id="uso"><legend className="rotulo" style={{ marginBottom: ".5rem", fontWeight: 600 }}>Para o que é</legend><div className="chips">{PURPOSES.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={picked && b.purpose === p.id} onClick={() => { up({ purpose: p.id }); setPicked(true); setErr(""); }}>{p.label}</button>)}</div>{err === "uso" && <p className="erro" role="alert">Escolha para o que é. Os desenhos dependem disso.</p>}</fieldset>
    <details className="dobra caixa"><summary>Quero escolher frase, jeito e cores (opcional)</summary><div className="pilha" style={{ gap: "1.75rem" }}>
    <div className="campo"><label htmlFor="t">Frase embaixo do nome</label><input id="t" value={b.tagline} maxLength={60} autoComplete="off" onChange={(e) => up({ tagline: e.target.value })} /><SemLetra t={b.tagline} />
      <div className="chips">{picked && tagIdeas(b.purpose, b.name).map((t) => <button key={t} type="button" className="chip" onClick={() => up({ tagline: t })}>{t}</button>)}</div></div>
    <fieldset><legend style={{ marginBottom: ".5rem", fontWeight: 600 }}>Jeito do logo, até 2</legend><div className="chips">{STYLE_IDS.map((s) => <button key={s} type="button" className="chip" aria-pressed={b.styles.includes(s)} onClick={() => up({ styles: flip(b.styles, s, 2) })}>{STYLES[s].label}</button>)}</div></fieldset>
    <fieldset><legend style={{ marginBottom: ".5rem", fontWeight: 600 }}>Cores, até 3</legend><div className="chips">{HUES.map((h) => <button key={h.id} type="button" className="chip" aria-pressed={b.colors.includes(h.id)} onClick={() => up({ colors: flip(b.colors, h.id, 3) })}><span className="bolinha" aria-hidden="true" style={{ background: h.hex }} />{h.label}</button>)}</div></fieldset>
    </div></details>
    <button className="bt forte toda">Ver meus logos</button>
  </form>;
}
