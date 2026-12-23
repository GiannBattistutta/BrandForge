"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { BOTHERS, DUELS, FEELS, nameIdeas, nextDuel, nextQuestion, progress, ranked, STEPS, tagIdeas, toBrief, understand, type Answers, type Duel } from "@/engine/interview";
import { propose } from "@/engine/propose";
import { HUES, PURPOSES, purpose, STYLES } from "@/engine/purposes";
import type { LogoSpec, StyleId } from "@/engine/types";
import { limpa } from "@/engine/text";
import { SemLetra } from "@/components/SemLetra";
import { api, local } from "@/lib/client";

/** Cada resposta vira um passo no histórico: o voltar do celular desfaz uma resposta em vez de sair da tela. */
type Passo = { past: Answers[]; a: Answers };
const guardado = (): Passo | undefined => history.state?.bf;

export default function Entrevista() {
  const nav = useRouter();
  const [past, setPast] = useState<Answers[]>([]), [a, setA] = useState<Answers | null>(null), [text, setText] = useState(""), [multi, setMulti] = useState<string[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [ideas, setIdeas] = useState(-1);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const show = (p: Passo) => { setPast(p.past); setA(p.a); local.set("answers", p.a); };
    const on = () => { const p = guardado(); if (p) show(p); };
    addEventListener("popstate", on);
    const off = () => removeEventListener("popstate", on), kept = guardado();
    if (kept) { show(kept); return off; }
    const s = local.get("answers");
    // Quem volta para mudar uma resposta não refaz tudo: reabre na última, com o resto à mão.
    if (s && !nextQuestion(s)) delete s.colors;
    setA(s ?? {});
    history.replaceState({ ...history.state, bf: { past: [], a: s ?? {} } }, "");
    return off;
  }, []);
  const go = (n: Answers) => { const p: Passo = { past: [...past, a!], a: n }; history.pushState({ ...history.state, bf: p }, ""); setPast(p.past); setA(n); local.set("answers", n); };
  const left = a ? Math.max(1, Math.round((1 - progress(a)) * STEPS)) : 1;
  const q = a && nextQuestion(a), step = past.length;
  useEffect(() => { if (step) head.current?.focus({ preventScroll: true }); setText(""); setMulti([]); setErr(""); setIdeas(-1); scrollTo(0, 0); }, [step]);
  const put = (p: Partial<Answers>) => {
    const n = { ...a!, ...p };
    // Trocar a finalidade muda os pares de comparação; as escolhas antigas deixam de valer.
    if (p.purpose && a!.purpose && p.purpose !== a!.purpose) { delete n.duels; delete n.tie; delete n.bother; }
    local.set("answers", n);
    if (!nextQuestion(n)) { local.set("brief", toBrief(n)); local.set("round", 0); nav.push("/propostas"); return; }
    go(n);
  };
  const back = () => history.back();
  const forget = (k: keyof Answers) => { const n = { ...a! }; delete n[k]; if (k === "purpose") { delete n.duels; delete n.tie; delete n.bother; delete n.icons; } go(n); };
  const tell = async () => {
    const t = text.trim(); if (!t) { setErr("Conte em uma frase, ou pule esta parte."); return; }
    setBusy(true);
    const r = await api<Answers & { via?: string }>("/api/entender", "POST", { texto: t }).catch(() => understand(t));
    delete (r as { via?: string }).via; setBusy(false); put({ ...r, name: r.name ?? a!.name, purpose: r.purpose ?? a!.purpose });
  };
  const sample = useMemo(() => {
    if (!a) return null;
    const name = a.name || "Seu Nome", base = { ...toBrief(a), name };
    // Em cada comparação muda só o estilo: mesma cor e mesmo tipo de símbolo dos dois lados.
    const mk = (s: StyleId, c: string): LogoSpec => {
      const l = propose({ ...base, styles: [s], colors: [c], symbol: "icone" }, 3).find((x) => x.style === s)!;
      return { ...l, layout: "stacked", colors: l.colors.bg === "#ffffff" ? l.colors : propose({ ...base, styles: [s], colors: [c], symbol: "icone" }, 1)[0].colors };
    };
    const color = a.colors?.[0] ?? ["azul", "verde", "vermelho"][(a.duels?.length ?? 0) % 3];
    const pair = nextDuel(a), top = ranked(a)[0];
    const sy = (["icone", "iniciais", "abstrato", "nome"] as const).map((k) => [k, propose({ ...base, styles: [top], colors: [color], symbol: k }, 1)[0]] as const);
    return { pair, a: mk(pair[0], color), b: mk(pair[1], color), sy, tie: ranked(a).slice(0, 2).map((s) => [s, mk(s, color)] as const) };
  }, [a]);
  if (!a || !q || !sample) return null;
  const T = ({ children }: { children: React.ReactNode }) => <h1 ref={head} tabIndex={-1} style={{ fontSize: "clamp(1.625rem, 1.3rem + 1.6vw, 2.25rem)", outline: 0, boxShadow: "none" }}>{children}</h1>;
  const duel = (pick: Duel["pick"]) => put({ duels: [...(a.duels ?? []), { a: sample.pair[0], b: sample.pair[1], pick }] });
  const card = (s: LogoSpec, l: string, on: () => void) => <button key={l} className="opcao" aria-label={l} onClick={on}><span className="quadro" style={{ background: s.colors.bg }}><Logo spec={s} decor /></span></button>;
  const known = ([["purpose", a.purpose && purpose(a.purpose).label], ["name", a.name], ["feel", a.feel?.map((f) => FEELS.find((x) => x.id === f)?.label).join(" e ")], ["colors", a.colors?.map((c) => HUES.find((h) => h.id === c)?.label).join(", ")]] as const).filter(([, v]) => v);
  return <div className="estreita entrevista">
    <div className="linha" style={{ flexWrap: "nowrap" }}>{past.length > 0 && <button className="bt mini leve" onClick={back}>Voltar</button>}<div className="trilho" style={{ flex: 1 }} role="progressbar" aria-label="Progresso" aria-valuenow={Math.round(progress(a) * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${Math.max(0.04, progress(a))})` }} /></div><span className="suave pequeno">{left > 6 ? "Leva uns 2 minutos" : left > 1 ? `Faltam ${left}` : "Última"}</span></div>
    {known.length > 0 && <div className="entendi"><span className="suave pequeno">Já sei, toque para mudar:</span>{known.map(([k, v]) => <button key={k} onClick={() => forget(k)} aria-label={`Mudar ${v}`}>{v}</button>)}
      <button className="zera" onClick={() => { go({}); }}>Começar de novo</button></div>}

    {q === "about" && <form className="pilha" onSubmit={(e) => { e.preventDefault(); void tell(); }}><T>Para o que é o logo? Conte do seu jeito.</T>
      <div className="campo"><label htmlFor="x">Uma frase já ajuda</label><textarea id="x" value={text} maxLength={800} aria-invalid={!!err || undefined} onChange={(e) => { setText(e.target.value); setErr(""); }} placeholder="Ex.: faço brigadeiro em casa, chama Doce Afeto, queria algo delicado" />{err && <p className="erro">{err}</p>}</div>
      <div className="linha"><button className="bt forte" disabled={busy}>{busy ? "Lendo…" : "Continuar"}</button><button type="button" className="bt leve" onClick={() => put({ about: "" })}>Pular e só responder perguntas</button></div></form>}

    {q === "purpose" && <div className="pilha"><T>Para que você vai usar?</T><div className="chips">{PURPOSES.map((p) => <button key={p.id} className="chip" onClick={() => put({ purpose: p.id })}><strong>{p.label}</strong><br /><span className="pequeno">{p.hint}</span></button>)}</div></div>}

    {q === "name" && <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (limpa(text)) put({ name: text.trim() }); else setErr("Escreva o nome com letras ou números, ou peça ideias."); }}><T>Qual nome vai no logo?</T>
      <div className="campo"><label htmlFor="nm">Escreva como quer que apareça</label><input id="nm" value={text} maxLength={40} autoComplete="off" aria-invalid={!!err || undefined} onChange={(e) => { setText(e.target.value); setErr(""); }} />{err && <p className="erro">{err}</p>}<SemLetra t={text} /></div>
      <div className="linha"><button className="bt forte">Usar este nome</button><button type="button" className="bt leve" onClick={() => setIdeas(ideas + 1)}>{ideas < 0 ? "Ainda não tenho nome" : "Outras ideias"}</button></div>
      {ideas >= 0 && <><div className="chips">{nameIdeas(a.purpose!, ideas).map((n) => <button key={n} type="button" className="chip" onClick={() => setText(n)}>{n}</button>)}</div><p className="suave pequeno">São só ideias provisórias. Confira se já existe alguém usando.</p></>}</form>}

    {q === "tagline" && <form className="pilha" onSubmit={(e) => { e.preventDefault(); put({ tagline: text.trim() }); }}><T>Quer uma frase curta embaixo do nome?</T>
      <div className="campo"><label htmlFor="tg">Frase (opcional)</label><input id="tg" value={text} maxLength={60} autoComplete="off" onChange={(e) => setText(e.target.value)} /><SemLetra t={text} /></div>
      <div className="chips">{tagIdeas(a.purpose!, `${a.about ?? ""} ${a.name ?? ""}`).map((t) => <button key={t} type="button" className="chip" onClick={() => setText(t)}>{t}</button>)}</div>
      <div className="linha"><button className="bt forte" disabled={!text.trim()}>Usar esta frase</button><button type="button" className="bt leve" onClick={() => put({ tagline: "" })}>Só o nome</button></div></form>}

    {q === "feel" && <div className="pilha"><T>Que jeito o logo deve ter?</T><p className="suave">Escolha até duas.</p>
      <div className="chips">{FEELS.map((f) => <button key={f.id} className="chip" aria-pressed={multi.includes(f.id)} onClick={() => setMulti(multi.includes(f.id) ? multi.filter((x) => x !== f.id) : [...multi, f.id].slice(-2))}>{f.label}</button>)}</div>
      <div className="linha"><button className="bt forte" disabled={!multi.length} onClick={() => put({ feel: multi })}>Continuar</button><button className="bt leve" onClick={() => put({ feel: [] })}>Não sei</button></div></div>}

    {q === "duel" && <div className="pilha"><T>Qual combina mais com você?</T><p className="suave">Comparação {(a.duels?.length ?? 0) + 1} de {DUELS}. Toque no que prefere. Não ligue para a cor.</p>
      <div className="duelo">{card(sample.a, `Opção da esquerda, ${STYLES[sample.pair[0]].label}`, () => duel("a"))}{card(sample.b, `Opção da direita, ${STYLES[sample.pair[1]].label}`, () => duel("b"))}</div>
      <div className="linha"><button className="bt mini" onClick={() => duel("ambas")}>Gosto das duas</button><button className="bt mini" onClick={() => duel("nenhuma")}>Nenhuma</button></div></div>}

    {q === "bother" && <div className="pilha"><T>O que você não gostou?</T><div className="chips">{BOTHERS.map((b) => <button key={b.id} className="chip" onClick={() => put({ bother: b.id })}>{b.label}</button>)}<button className="chip" onClick={() => put({ bother: "nao-sei" })}>Não sei dizer</button></div></div>}

    {q === "tie" && <div className="pilha"><T>Deu empate. Qual destes dois?</T><div className="duelo">{sample.tie.map(([s, l]) => card(l, STYLES[s].label, () => put({ tie: s })))}</div><div><button className="bt mini" onClick={() => put({ tie: "tanto-faz" })}>Tanto faz</button></div></div>}

    {q === "symbol" && <div className="pilha"><T>Que tipo de símbolo?</T><div className="duelo">{sample.sy.map(([k, l]) => <div key={k} className="pilha" style={{ gap: ".375rem" }}>{card(l, { icone: "Um desenho", iniciais: "As iniciais", abstrato: "Uma forma abstrata", nome: "Só o nome" }[k], () => put({ symbol: k }))}<span className="pequeno" aria-hidden="true">{{ icone: "Um desenho", iniciais: "As iniciais", abstrato: "Uma forma abstrata", nome: "Só o nome" }[k]}</span></div>)}</div><div><button className="bt mini" onClick={() => put({ symbol: "tanto-faz" })}>Não sei, me mostre de tudo</button></div></div>}

    {q === "colors" && <div className="pilha"><T>Alguma cor em mente?</T><p className="suave">Escolha até três.</p>
      <div className="chips">{HUES.map((h) => <button key={h.id} className="chip" aria-pressed={multi.includes(h.id)} onClick={() => setMulti(multi.includes(h.id) ? multi.filter((x) => x !== h.id) : [...multi, h.id].slice(-3))}><span className="bolinha" aria-hidden="true" style={{ background: h.hex }} />{h.label}</button>)}</div>
      <div className="linha"><button className="bt forte" disabled={!multi.length} onClick={() => put({ colors: multi })}>Ver meus logos</button><button className="bt leve" onClick={() => put({ colors: [] })}>Escolha por mim</button></div></div>}
  </div>;
}
