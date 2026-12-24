"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { emptyBrief, type Brief } from "@/engine/propose";
import { HUES, PURPOSES, STYLES } from "@/engine/purposes";
import { STYLE_FEEL, tagIdeas, type Answers } from "@/engine/interview";
import { STYLE_IDS } from "@/engine/types";
import { local } from "@/lib/client";
import { limpa } from "@/engine/text";
import { SemLetra } from "@/components/SemLetra";
import { Passos } from "@/components/Passos";

type Tela = { b: Brief; picked: boolean };
/** Vigia o endereço, para "Criar" no menu recomeçar do zero mesmo com o formulário já aberto. */
function Vigia({ quando }: { quando: (q: string) => void }) { const q = useSearchParams().toString(); useEffect(() => quando(q), [q, quando]); return null; }
export default function Criar() {
  const nav = useRouter();
  const [b, setB] = useState<Brief>(emptyBrief()), [picked, setPicked] = useState(false), [err, setErr] = useState<"" | "nome" | "uso">(""), [mudando, setMudando] = useState(false), [aberto, setAberto] = useState(false), [dobra, setDobra] = useState(false);
  // Logo novo começa vazio: frase e cor do anterior entrariam escondidas. Só "Mudar nome ou estilo" traz o que já foi escrito.
  const abrir = useCallback((q: string) => {
    const p = new URLSearchParams(q), uso = PURPOSES.find((x) => x.id === p.get("uso"))?.id, era: Tela | undefined = history.state?.criar, brief = p.has("mudar") ? local.get("brief") : null, old = era?.b ?? brief;
    setMudando(!!brief); setPicked(era ? era.picked : !!old || !!uso); setAberto(true); setErr(""); setDobra(!!old && !!(old.tagline || old.styles.length || old.colors.length));
    setB({ ...emptyBrief(), ...(old ?? {}), ...(uso && !era ? { purpose: uso } : {}) });
  }, []);
  // Fica no histórico desta visita: o voltar do celular encontra o formulário como estava.
  useEffect(() => { if (aberto) history.replaceState({ ...history.state, criar: { b, picked } satisfies Tela }, ""); }, [aberto, b, picked]);
  /** O que já foi escrito aqui a entrevista não pergunta de novo. Vazio, ela continua de onde parou. */
  const ajuda = () => {
    const a: Answers = { ...(limpa(b.name) ? { name: b.name.trim() } : {}), ...(picked ? { purpose: b.purpose } : {}), ...(limpa(b.tagline) ? { tagline: b.tagline.trim() } : {}), ...(b.styles.length ? { feel: [...new Set(b.styles.map((s) => STYLE_FEEL[s]))].slice(0, 2) } : {}), ...(b.colors.length ? { colors: b.colors } : {}) };
    if (Object.keys(a).length) local.set("answers", a);
  };
  const up = (p: Partial<Brief>) => setB((x) => ({ ...x, ...p }));
  const flip = <T,>(xs: T[], x: T, max: number) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x].slice(-max));
  return <form className="estreita pilha" noValidate style={{ gap: "2rem", paddingBlock: "2rem 3rem" }} onSubmit={(e) => {
    e.preventDefault();
    if (!limpa(b.name)) { setErr("nome"); document.getElementById("n")?.focus(); return; }
    if (!picked) { setErr("uso"); const u = document.getElementById("uso"); u?.scrollIntoView({ block: "center" }); u?.querySelector("button")?.focus({ preventScroll: true }); return; }
    // O que a pessoa contou na entrevista só vale enquanto o logo é para a mesma coisa.
    const old = mudando ? local.get("brief") : null;
    local.set("brief", { ...b, name: b.name.trim(), tagline: b.tagline.trim(), icons: [], symbol: undefined, ...(old && old.purpose === b.purpose ? {} : { about: undefined }) }); local.set("round", 0); local.set("answers", null);
    history.replaceState(history.state, "", "/criar?mudar=1"); nav.push("/propostas");
  }}>
    <div className="pilha"><Passos n={1} /><h1>{mudando ? "Mudar nome ou estilo" : "Novo logo"}</h1></div><Suspense fallback={null}><Vigia quando={abrir} /></Suspense>
    <div className="ajuda"><p><strong>Não sabe o que quer?</strong> Responda perguntas fáceis e a gente decide junto.</p><Link href="/entrevista" className="bt mini" onClick={ajuda}>Me ajude a decidir</Link></div>
    <div className="campo"><label htmlFor="n">Nome para o logo</label><input id="n" value={b.name} maxLength={40} autoComplete="off" aria-invalid={err === "nome" || undefined} aria-describedby={err === "nome" ? "ne" : undefined} onChange={(e) => { up({ name: e.target.value }); setErr(""); }} />{err === "nome" && <p id="ne" className="erro">Escreva o nome que vai no logo, com letras ou números.</p>}<SemLetra t={b.name} /></div>
    <fieldset className="campo" id="uso"><legend className="rotulo" style={{ marginBottom: ".5rem", fontWeight: 600 }}>Para o que é</legend><div className="chips">{PURPOSES.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={picked && b.purpose === p.id} onClick={() => { up({ purpose: p.id }); setPicked(true); setErr(""); }}>{p.label}</button>)}</div>{err === "uso" && <p className="erro" role="alert">Escolha para o que é. Os desenhos dependem disso.</p>}</fieldset>
    <details className="dobra caixa" open={dobra} onToggle={(e) => setDobra(e.currentTarget.open)}><summary>Quero escolher frase, jeito e cores (opcional)</summary><div className="pilha" style={{ gap: "1.75rem" }}>
    <div className="campo"><label htmlFor="t">Frase embaixo do nome</label><input id="t" value={b.tagline} maxLength={60} autoComplete="off" onChange={(e) => up({ tagline: e.target.value })} /><SemLetra t={b.tagline} />
      <div className="chips">{picked && tagIdeas(b.purpose, b.name).map((t) => <button key={t} type="button" className="chip" aria-pressed={b.tagline === t} onClick={() => up({ tagline: t })}>{t}</button>)}</div></div>
    <fieldset><legend style={{ marginBottom: ".5rem", fontWeight: 600 }}>Jeito do logo, até 2</legend><div className="chips">{STYLE_IDS.map((s) => <button key={s} type="button" className="chip" aria-pressed={b.styles.includes(s)} onClick={() => up({ styles: flip(b.styles, s, 2) })}>{STYLES[s].label}</button>)}</div></fieldset>
    <fieldset><legend style={{ marginBottom: ".5rem", fontWeight: 600 }}>Cores, até 3</legend><div className="chips">{HUES.map((h) => <button key={h.id} type="button" className="chip" aria-pressed={b.colors.includes(h.id)} onClick={() => up({ colors: flip(b.colors, h.id, 3) })}><span className="bolinha" aria-hidden="true" style={{ background: h.hex }} />{h.label}</button>)}</div></fieldset>
    </div></details>
    <button className="bt forte toda">Ver meus logos</button>
  </form>;
}
