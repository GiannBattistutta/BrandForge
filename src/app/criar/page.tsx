"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { emptyBrief, type Brief } from "@/engine/propose";
import { HUES, PURPOSES, STYLES } from "@/engine/purposes";
import { tagIdeas } from "@/engine/interview";
import { STYLE_IDS } from "@/engine/types";
import { local } from "@/lib/client";

export default function Criar() {
  const nav = useRouter();
  const [b, setB] = useState<Brief>(emptyBrief()), [err, setErr] = useState(false);
  useEffect(() => {
    const uso = new URLSearchParams(location.search).get("uso"), old = local.get("brief");
    setB({ ...emptyBrief(), ...(old ?? {}), ...(uso && PURPOSES.some((p) => p.id === uso) ? { purpose: uso } : {}) });
  }, []);
  const up = (p: Partial<Brief>) => setB((x) => ({ ...x, ...p }));
  const flip = <T,>(xs: T[], x: T, max: number) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x].slice(-max));
  return <form className="estreita pilha" noValidate style={{ gap: "2rem", paddingBlock: "2rem 3rem" }} onSubmit={(e) => {
    e.preventDefault();
    if (!b.name.trim()) { setErr(true); document.getElementById("n")?.focus(); return; }
    local.set("brief", { ...b, name: b.name.trim(), tagline: b.tagline.trim(), icons: [], symbol: undefined }); local.set("round", 0); local.set("answers", null); nav.push("/propostas");
  }}>
    <div className="pilha"><h1>Novo logo</h1><p>Sem certeza do que escolher? <Link href="/entrevista">Responda a entrevista</Link> e a gente decide junto.</p></div>
    <div className="campo"><label htmlFor="n">Nome para o logo</label><input id="n" value={b.name} maxLength={40} autoComplete="off" aria-invalid={err || undefined} aria-describedby={err ? "ne" : undefined} onChange={(e) => { up({ name: e.target.value }); setErr(false); }} />{err && <p id="ne" className="erro">Escreva o nome que vai no logo.</p>}</div>
    <fieldset className="campo"><legend className="rotulo" style={{ marginBottom: ".5rem", fontWeight: 600 }}>Para o que é</legend><div className="chips">{PURPOSES.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={b.purpose === p.id} onClick={() => up({ purpose: p.id })}>{p.label}</button>)}</div></fieldset>
    <div className="campo"><label htmlFor="t">Frase embaixo do nome (opcional)</label><input id="t" value={b.tagline} maxLength={60} autoComplete="off" onChange={(e) => up({ tagline: e.target.value })} />
      <div className="chips">{tagIdeas(b.purpose, b.name).map((t) => <button key={t} type="button" className="chip" onClick={() => up({ tagline: t })}>{t}</button>)}</div></div>
    <fieldset><legend style={{ marginBottom: ".5rem", fontWeight: 600 }}>Jeito do logo (até 2, ou nenhum)</legend><div className="chips">{STYLE_IDS.map((s) => <button key={s} type="button" className="chip" aria-pressed={b.styles.includes(s)} onClick={() => up({ styles: flip(b.styles, s, 2) })}>{STYLES[s].label}</button>)}</div></fieldset>
    <fieldset><legend style={{ marginBottom: ".5rem", fontWeight: 600 }}>Cores (até 3, ou nenhuma)</legend><div className="chips" style={{ gap: ".875rem" }}>{HUES.map((h) => <button key={h.id} type="button" className="cor" style={{ background: h.hex }} aria-label={h.label} title={h.label} aria-pressed={b.colors.includes(h.id)} onClick={() => up({ colors: flip(b.colors, h.id, 3) })} />)}</div></fieldset>
    <button className="bt forte toda">Ver opções de logo</button>
  </form>;
}
