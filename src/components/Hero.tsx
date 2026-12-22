"use client";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { propose, emptyBrief } from "@/engine/propose";
import { PURPOSES } from "@/engine/purposes";
import { local } from "@/lib/client";
import { Logo } from "./Logo";

const START = "Dona Pitanga";
export function Hero() {
  const nav = useRouter();
  const [name, setName] = useState(""), [uso, setUso] = useState("comida"), [err, setErr] = useState(false);
  const shown = useDeferredValue(name.trim() || START);
  const list = useMemo(() => {
    const all = propose({ ...emptyBrief(), name: shown, purpose: uso, tagline: shown === START ? "doces da casa" : "" }, 12);
    // Quatro montagens diferentes entre si contam melhor a história do que quatro parecidas.
    const seen = new Set<string>(), pick = all.filter((s) => { const k = `${s.layout}${s.mark.type}`; return !seen.has(k) && seen.add(k); });
    return [...pick, ...all.filter((s) => !pick.includes(s))].slice(0, 4);
  }, [shown, uso]);
  const go = (to: string) => { local.set("brief", { ...emptyBrief(), name: name.trim(), purpose: uso }); local.set("round", 0); nav.push(to); };
  return (
    <section className="abre"><div className="larga">
      <div>
        <h1>Escreva o nome. O logo aparece.</h1>
        <p style={{ marginTop: "1rem", maxWidth: "46ch", fontSize: "1.125rem" }}>Para a loja, o canal, o time, a festa ou a família. Você ajusta tudo, vê grátis e só paga se quiser os arquivos.</p>
        <form noValidate onSubmit={(e) => { e.preventDefault(); if (!name.trim()) { setErr(true); document.getElementById("nome")?.focus(); return; } go("/propostas"); }}>
          <div className="campo"><label htmlFor="nome">Nome para o logo</label>
            <input id="nome" className="nome" value={name} maxLength={40} autoComplete="off" placeholder="Ex.: Dona Pitanga" aria-invalid={err || undefined} aria-describedby={err ? "nome-e" : undefined} onChange={(e) => { setName(e.target.value); setErr(false); }} />
            {err && <p className="erro" id="nome-e">Escreva um nome, ou deixe a entrevista sugerir alguns.</p>}</div>
          <div className="campo"><label htmlFor="uso">Para o que é</label>
            <select id="uso" value={uso} onChange={(e) => setUso(e.target.value)}>{PURPOSES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
          <div className="linha"><button className="bt forte">Ver 12 opções</button>
            <button type="button" className="bt" onClick={() => { local.set("answers", name.trim() ? { name: name.trim(), purpose: uso } : null); nav.push("/entrevista"); }}>Não sei o que quero</button></div>
        </form>
      </div>
      <div className="folha" aria-live="off">{list.map((s, i) => <div key={i} className="adesivo" style={{ background: s.colors.bg }}><Logo spec={s} decor /></div>)}</div>
    </div></section>
  );
}
export function Usos() {
  const nav = useRouter();
  const list = useMemo(() => PURPOSES.map((p, i) => ({ p, s: propose({ ...emptyBrief(), name: p.example, tagline: p.exampleTag, purpose: p.id }, 5)[[0, 2, 4, 1][i % 4]] })), []);
  return <div className="usos">{list.map(({ p, s }) => (
    <a key={p.id} href={`/criar?uso=${p.id}`} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); nav.push(`/criar?uso=${p.id}`); }}>
      <span className="quadro" style={{ background: s.colors.bg }}><Logo spec={s} decor /></span>
      <span className="txt"><h3>{p.label}</h3><span className="suave pequeno">{p.hint}</span></span>
    </a>))}</div>;
}
