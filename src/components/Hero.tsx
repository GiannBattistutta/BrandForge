"use client";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { emptyBrief, propose, variados } from "@/engine/propose";
import { PURPOSES } from "@/engine/purposes";
import { local } from "@/lib/client";
import { limpa } from "@/engine/text";
import { Logo } from "./Logo";
import { SemLetra } from "./SemLetra";

const START = "Dona Pitanga";
export function Hero() {
  const nav = useRouter();
  const [name, setName] = useState(""), [uso, setUso] = useState(""), [err, setErr] = useState<"" | "nome" | "uso">("");
  // O voltar das opções ou da entrevista encontra o que a pessoa já tinha preenchido.
  useEffect(() => { const era = history.state?.inicio as { name: string; uso: string } | undefined; if (era) { setName(era.name); setUso(era.uso); } }, []);
  const lembra = (p: { name?: string; uso?: string }) => history.replaceState({ ...history.state, inicio: { name, uso, ...p } }, "");
  const shown = useDeferredValue(limpa(name) || START);
  const list = useMemo(() => variados(propose({ ...emptyBrief(), name: shown, purpose: uso || "comida", tagline: shown === START ? "doces da casa" : "" }, 12), 4), [shown, uso]);
  const go = () => { local.set("brief", { ...emptyBrief(), name: name.trim(), purpose: uso }); local.set("answers", null); local.set("round", 0); nav.push("/propostas"); };
  return (
    <section className="abre"><div className="larga">
      <div>
        <h1>Escreva o nome. O logo aparece.</h1>
        <p style={{ marginTop: "1rem", maxWidth: "46ch", fontSize: "1.125rem" }}>Para a loja, o canal, o time, a festa ou a família. Você ajusta tudo, vê grátis e só paga se quiser os arquivos.</p>
        <form noValidate onSubmit={(e) => { e.preventDefault(); const miss = !limpa(name) ? "nome" : !uso ? "uso" : ""; if (miss) { setErr(miss); document.getElementById(miss)?.focus(); return; } go(); }}>
          <div className="campo"><label htmlFor="nome">Nome para o logo</label>
            <input id="nome" className="nome" value={name} maxLength={40} autoComplete="off" placeholder="Ex.: Dona Pitanga" aria-invalid={err === "nome" || undefined} aria-describedby={err === "nome" ? "nome-e" : undefined} onChange={(e) => { setName(e.target.value); lembra({ name: e.target.value }); setErr(""); }} />
            {err === "nome" && <p className="erro" id="nome-e">Escreva um nome. Se ainda não tem, toque em “Não sei o que quero”.</p>}<SemLetra t={name} /></div>
          <div className="campo"><label htmlFor="uso">Para o que é</label>
            <select id="uso" value={uso} aria-invalid={err === "uso" || undefined} aria-describedby={err === "uso" ? "uso-e" : undefined} onChange={(e) => { setUso(e.target.value); lembra({ uso: e.target.value }); setErr(""); }}><option value="" disabled>Escolha na lista</option>{PURPOSES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>{err === "uso" && <p className="erro" id="uso-e">Escolha para o que é. Os desenhos dependem disso.</p>}</div>
          <div className="pilha" style={{ gap: ".625rem" }}><button className="bt forte toda">Ver meus logos</button>
            <button type="button" className="bt toda" onClick={() => { const sei = { ...(limpa(name) ? { name: name.trim() } : {}), ...(uso ? { purpose: uso } : {}) }; if (Object.keys(sei).length) local.set("answers", sei); nav.push("/entrevista"); }}>Não sei o que quero: me ajude</button></div>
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
