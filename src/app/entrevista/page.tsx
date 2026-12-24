"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { BOTHERS, DUELS, FEELS, nextDuel, nextQuestion, palpiteNome, progress, ranked, STEPS, tagIdeas, toBrief, understand, type Answers, type Duel } from "@/engine/interview";
import { nameIdeas } from "@/engine/nomes";
import { lePedido } from "@/engine/pedido";
import { propose } from "@/engine/propose";
import { HUES, PURPOSES, purpose, STYLES } from "@/engine/purposes";
import type { LogoSpec, StyleId } from "@/engine/types";
import { limpa } from "@/engine/text";
import { IdeiasDaIA } from "@/components/IdeiasDaIA";
import { SemLetra } from "@/components/SemLetra";
import { api, local, useIA } from "@/lib/client";

/** Cada resposta vira um passo no histórico: o voltar do celular desfaz uma resposta em vez de sair da tela. */
type Passo = { past: Answers[]; a: Answers; abre?: Pergunta | null };
/** Resposta já sabida que a pessoa tocou para mudar: essa pergunta abre na hora, fora da ordem. */
type Pergunta = "purpose" | "name" | "feel" | "colors";
/** Em algumas finalidades a palavra que falta é sempre a mesma. */
const PALAVRA: Record<string, string> = { casal: "Ex.: Bia e Caio", pessoal: "Ex.: o sobrenome", profissional: "Ex.: seu nome e sobrenome", evento: "Ex.: o nome de quem faz a festa" };
const ABERTAS: readonly string[] = ["purpose", "name", "feel", "colors"] satisfies Pergunta[];
const guardado = (): Passo | undefined => history.state?.bf;

/** Fora da tela: se nascesse a cada desenho, o React recriaria o título e o foco se perderia. */
const Titulo = ({ r, d, children }: { r: React.Ref<HTMLHeadingElement>; d?: string; children: React.ReactNode }) => <h1 ref={r} aria-describedby={d} tabIndex={-1} style={{ fontSize: "clamp(1.625rem, 1.3rem + 1.6vw, 2.25rem)", outline: 0, boxShadow: "none" }}>{children}</h1>;

export default function Entrevista() {
  const nav = useRouter(), ia = useIA();
  const [past, setPast] = useState<Answers[]>([]), [a, setA] = useState<Answers | null>(null), [text, setText] = useState(""), [multi, setMulti] = useState<string[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [ideas, setIdeas] = useState(-1), [palavra, setPalavra] = useState(""), [abre, setAbre] = useState<Pergunta | null>(null);
  /** Conta os passos dados: a leitura do texto que chega depois de a pessoa seguir em frente é descartada. */
  const vez = useRef(0), contou = useRef("");
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const show = (p: Passo) => { vez.current++; setPast(p.past); setA(p.a); setAbre(p.abre ?? null);
      // Só passar por aqui no voltar não desfaz uma entrevista terminada: a próxima mudança partiria da resposta antiga.
      const s = local.get("answers"); if (!s || nextQuestion(s)) local.set("answers", p.a); };
    const on = () => { const p = guardado(); if (p) show(p); };
    addEventListener("popstate", on);
    const off = () => { vez.current++; removeEventListener("popstate", on); }, kept = guardado();
    if (kept) { show(kept); return off; }
    // Entrevista pela metade continua de onde parou. Terminada, só reabre se a pessoa pediu para mudar: na última pergunta, com tudo que ela já respondeu.
    let s = local.get("answers"), ultima: Pergunta | null = null;
    if (s && !nextQuestion(s)) { if (new URLSearchParams(location.search).has("mudar")) ultima = "colors"; else s = null; }
    setA(s ?? {}); setAbre(ultima);
    history.replaceState({ ...history.state, bf: { past: [], a: s ?? {}, abre: ultima } } satisfies { bf: Passo } & Record<string, unknown>, "");
    return off;
  }, []);
  const go = (n: Answers, abrir: Pergunta | null = null) => { vez.current++; const p: Passo = { past: [...past, a!], a: n, abre: abrir }; history.pushState({ ...history.state, bf: p }, ""); setPast(p.past); setA(n); setAbre(abrir); local.set("answers", n); };
  const left = a ? Math.max(1, Math.round((1 - progress(a)) * STEPS)) : 1;
  const q = a && (abre ?? nextQuestion(a)), step = past.length;
  const visto = useRef(step);
  useEffect(() => {
    if (visto.current !== step) head.current?.focus({ preventScroll: true });
    visto.current = step;
    // Quem volta para corrigir encontra o que tinha escrito, em vez de um campo vazio.
    const dito = past.at(-1);
    setText((q === "name" ? (a?.name ?? dito?.name ?? palpiteNome(a?.about ?? "")) : q === "tagline" ? dito?.tagline : q === "about" ? contou.current : "") ?? "");
    setMulti((q === "feel" ? (a?.feel ?? dito?.feel) : q === "colors" ? (a?.colors ?? dito?.colors) : null) ?? []); setErr(""); setIdeas(-1); scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, !a]);
  const put = (p: Partial<Answers>) => {
    const n = { ...a!, ...p }, era = [a!, ...[...past].reverse()].find((x) => x.purpose)?.purpose;
    // Trocar a finalidade muda os pares de comparação; as escolhas antigas deixam de valer.
    if (p.purpose && era && p.purpose !== era) { delete n.duels; delete n.tie; delete n.bother; if (!p.icons) delete n.icons; }
    if (n.daPagina && (p.about !== undefined || (p.purpose && p.purpose !== era))) { if (p.about === undefined) n.about = ""; delete n.daPagina; }
    local.set("answers", n);
    if (!nextQuestion(n)) { local.set("brief", toBrief(n)); local.set("round", 0);
      // O voltar das opções encontra esta pergunta com a escolha nova, não com a antiga.
      if (ABERTAS.includes(q!)) history.replaceState({ ...history.state, bf: { past, a: n, abre: q as Pergunta } satisfies Passo }, "");
      nav.push("/propostas"); return; }
    go(n);
  };
  const back = () => history.back();
  /** Leva junto o que já estava marcado ou escrito aqui: ir mudar outra resposta não é desistir desta. */
  const forget = (k: Pergunta) => {
    const n: Answers = { ...a! };
    if (q === "colors" || q === "feel") { if (multi.length) n[q] = multi; else if (n[q]?.length) delete n[q]; }
    if (q === "name" && limpa(text)) n.name = text.trim();
    delete n[k]; go(n, k);
  };
  const tell = async () => {
    const t = text.trim(); if (!t) { setErr("Conte em uma frase, ou pule esta parte."); document.getElementById("x")?.focus(); return; }
    setBusy(true);
    const agora = vez.current, r = await api<Answers & { via?: string }>("/api/entender", "POST", { texto: t }).catch(() => understand(t));
    delete (r as { via?: string }).via; setBusy(false);
    if (vez.current !== agora) return;
    // O que a pessoa já escreveu ou escolheu vale mais do que a nossa leitura. "Loja" é amplo: o texto pode dizer qual.
    put({ ...r, ...a!, about: t, purpose: a!.purpose && a!.purpose !== "loja" ? a!.purpose : (r.purpose ?? a!.purpose) });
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
  const faltou = useMemo(() => lePedido(a?.about ?? "").faltou, [a?.about]);
  if (!a || !q || !sample) return null;
  const duel = (pick: Duel["pick"]) => put({ duels: [...(a.duels ?? []), { a: sample.pair[0], b: sample.pair[1], pick }] });
  const card = (s: LogoSpec, l: string, on: () => void) => <button key={l} className="opcao" aria-label={l} onClick={on}><span className="quadro" style={{ background: s.colors.bg }}><Logo spec={s} decor /></span></button>;
  const known = ([["purpose", a.purpose && purpose(a.purpose).label], ["name", a.name], ["feel", a.feel?.map((f) => FEELS.find((x) => x.id === f)?.label).join(" e ")], ["colors", a.colors?.map((c) => HUES.find((h) => h.id === c)?.label).join(", ")]] as const).filter(([k, v]) => v && k !== q);
  return <div className="estreita entrevista">
    <div className="linha" style={{ flexWrap: "nowrap" }}>{past.length > 0 && <button className="bt mini leve" onClick={back}>Voltar</button>}<div className="trilho" style={{ flex: 1 }} role="progressbar" aria-label="Progresso" aria-valuenow={Math.round(progress(a) * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${Math.max(0.04, progress(a))})` }} /></div><span className="suave pequeno">{left > 6 ? "Leva uns 2 minutos" : left > 1 ? `Faltam ${left}` : "Última"}</span></div>

    {q === "about" && <form className="pilha" onSubmit={(e) => { e.preventDefault(); void tell(); }}><Titulo r={head}>Para o que é o logo? Conte do seu jeito.</Titulo>
      <div className="campo"><label htmlFor="x">Uma frase já ajuda</label><textarea id="x" value={text} maxLength={800} aria-invalid={!!err || undefined} aria-describedby={err ? "x-e" : undefined} onChange={(e) => { setText(e.target.value); contou.current = e.target.value; setErr(""); }} placeholder="Ex.: faço brigadeiro em casa, chama Doce Afeto, queria algo delicado" />{err && <p className="erro" id="x-e" role="alert">{err}</p>}{ia && <p className="suave pequeno">Uma IA lê a sua frase, para não perguntar o que você já disse.</p>}</div>
      <div className="linha"><button className="bt forte" disabled={busy}>{busy ? "Lendo…" : "Continuar"}</button><button type="button" className="bt leve" onClick={() => put({ about: "" })}>Pular e só responder perguntas</button></div></form>}

    {q === "purpose" && <div className="pilha"><Titulo r={head}>Para que você vai usar?</Titulo><div className="chips">{PURPOSES.map((p) => <button key={p.id} className="chip" onClick={() => put({ purpose: p.id })}><strong>{p.label}</strong><br /><span className="pequeno">{p.hint}</span></button>)}</div></div>}

    {q === "name" && <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (limpa(text)) put({ name: text.trim() }); else { setErr("Escreva o nome com letras ou números, ou peça ideias."); document.getElementById("nm")?.focus(); } }}><Titulo r={head}>Qual nome vai no logo?</Titulo>
      <div className="campo"><label htmlFor="nm">Escreva como quer que apareça</label><input id="nm" value={text} maxLength={40} autoComplete="off" aria-invalid={!!err || undefined} aria-describedby={err ? "nm-e" : undefined} onChange={(e) => { setText(e.target.value); setErr(""); }} />{err && <p className="erro" id="nm-e" role="alert">{err}</p>}<SemLetra t={text} /></div>
      <div className="linha"><button className="bt forte">Usar este nome</button><button type="button" className="bt leve" onClick={() => setIdeas(ideas + 1)}>{ideas < 0 ? "Ainda não tenho nome" : "Outras ideias"}</button></div>
      {ideas >= 0 && <><div className="campo"><label htmlFor="pal">Quer pôr uma palavra sua? (opcional)</label><input id="pal" value={palavra} maxLength={24} autoComplete="off" placeholder={PALAVRA[a.purpose ?? ""] ?? "Ex.: seu nome, sua rua, seu bicho"} onChange={(e) => { setPalavra(e.target.value); setIdeas(0); }}
          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /></div>
        <div className="chips" role="group" aria-label="Ideias de nome">{nameIdeas(a.purpose ?? "loja", a.about, palavra, ideas).map((n) => <button key={n} type="button" className="chip" aria-pressed={text === n} onClick={() => { setText(n); setErr(""); }}>{n}</button>)}</div>
        <IdeiasDaIA tipo="nome" uso={a.purpose ?? "loja"} sobre={a.about} palavra={palavra} vez={ideas} outras={nameIdeas(a.purpose ?? "loja", a.about, palavra, ideas)} escolhida={text} aoEscolher={(n) => { setText(n); setErr(""); }} />
        <p className="suave pequeno">São só ideias. Antes de usar, procure se já existe alguém com esse nome.</p></>}</form>}

    {q === "tagline" && <form className="pilha" onSubmit={(e) => { e.preventDefault(); put({ tagline: text.trim() }); }}><Titulo r={head}>Quer uma frase curta embaixo do nome?</Titulo>
      <div className="campo"><label htmlFor="tg">Frase (opcional)</label><input id="tg" value={text} maxLength={60} autoComplete="off" onChange={(e) => setText(e.target.value)} /><SemLetra t={text} /></div>
      <div className="linha"><button className="bt forte" disabled={!text.trim()}>Usar esta frase</button><button type="button" className="bt leve" onClick={() => put({ tagline: "" })}>Só o nome</button></div>
      <p className="suave pequeno">Toque em uma ideia para usar ou mudar.</p>
      <div className="chips" role="group" aria-label="Ideias de frase">{tagIdeas(a.purpose ?? "loja", `${a.about ?? ""} ${a.name ?? ""}`).map((t) => <button key={t} type="button" className="chip" aria-pressed={text === t} onClick={() => setText(t)}>{t}</button>)}</div>
      <IdeiasDaIA tipo="frase" uso={a.purpose ?? "loja"} sobre={a.about} nome={a.name} outras={tagIdeas(a.purpose ?? "loja", `${a.about ?? ""} ${a.name ?? ""}`)} escolhida={text} aoEscolher={setText} /></form>}

    {q === "feel" && <div className="pilha"><Titulo r={head}>Que jeito o logo deve ter?</Titulo><p className="suave">Escolha até duas.</p>
      <div className="chips">{FEELS.map((f) => <button key={f.id} className="chip" aria-pressed={multi.includes(f.id)} onClick={() => setMulti(multi.includes(f.id) ? multi.filter((x) => x !== f.id) : [...multi, f.id].slice(-2))}>{f.label}</button>)}</div>
      <div className="linha"><button className="bt forte" disabled={!multi.length} onClick={() => put({ feel: multi })}>Continuar</button><button className="bt leve" onClick={() => put({ feel: [] })}>Não sei</button></div></div>}

    {q === "duel" && <div className="pilha"><Titulo r={head} d="comp">Qual combina mais com você?</Titulo><p className="suave" id="comp">Comparação {(a.duels?.length ?? 0) + 1} de {DUELS}. Toque no que prefere. Não ligue para a cor.</p>
      <div className="duelo">{card(sample.a, `Opção da esquerda, ${STYLES[sample.pair[0]].label}`, () => duel("a"))}{card(sample.b, `Opção da direita, ${STYLES[sample.pair[1]].label}`, () => duel("b"))}</div>
      <div className="linha"><button className="bt mini" onClick={() => duel("ambas")}>Gosto das duas</button><button className="bt mini" onClick={() => duel("nenhuma")}>Nenhuma</button></div></div>}

    {q === "bother" && <div className="pilha"><Titulo r={head}>O que você não gostou?</Titulo><div className="chips">{BOTHERS.map((b) => <button key={b.id} className="chip" onClick={() => put({ bother: b.id })}>{b.label}</button>)}<button className="chip" onClick={() => put({ bother: "nao-sei" })}>Não sei dizer</button></div></div>}

    {q === "tie" && <div className="pilha"><Titulo r={head}>Deu empate. Qual destes dois?</Titulo><div className="duelo">{sample.tie.map(([s, l]) => card(l, STYLES[s].label, () => put({ tie: s })))}</div><div><button className="bt mini" onClick={() => put({ tie: "tanto-faz" })}>Tanto faz</button></div></div>}

    {q === "symbol" && <div className="pilha"><Titulo r={head}>Que tipo de símbolo?</Titulo>{faltou && <p className="aviso">Ainda não temos desenho de {faltou}. As iniciais ou outro desenho podem ficar bem no lugar.</p>}<div className="duelo">{sample.sy.map(([k, l]) => <div key={k} className="pilha" style={{ gap: ".375rem" }}>{card(l, { icone: "Um desenho", iniciais: "As iniciais", abstrato: "Uma forma abstrata", nome: "Só o nome" }[k], () => put({ symbol: k }))}<span className="pequeno" aria-hidden="true">{{ icone: "Um desenho", iniciais: "As iniciais", abstrato: "Uma forma abstrata", nome: "Só o nome" }[k]}</span></div>)}</div><div><button className="bt mini" onClick={() => put({ symbol: "tanto-faz" })}>Não sei, me mostre de tudo</button></div></div>}

    {q === "colors" && <div className="pilha"><Titulo r={head}>Alguma cor em mente?</Titulo><p className="suave">Escolha até três.</p>
      <div className="chips">{HUES.map((h) => <button key={h.id} className="chip" aria-pressed={multi.includes(h.id)} onClick={() => setMulti(multi.includes(h.id) ? multi.filter((x) => x !== h.id) : [...multi, h.id].slice(-3))}><span className="bolinha" aria-hidden="true" style={{ background: h.hex }} />{h.label}</button>)}</div>
      <div className="linha"><button className="bt forte" disabled={!multi.length} onClick={() => put({ colors: multi })}>Ver meus logos</button><button className="bt leve" onClick={() => put({ colors: [] })}>Escolha por mim</button></div></div>}

    {/* Embaixo de propósito: em cima, empurrava a pergunta e escondia o botão nos celulares pequenos. */}
    {known.length > 0 && <div className="entendi"><span className="suave pequeno">Já sei, toque para mudar:</span>{known.map(([k, v]) => <button key={k} onClick={() => forget(k)} aria-label={`Mudar ${v}`}>{v}</button>)}
      <button className="zera" onClick={() => { contou.current = ""; go({}); }}>Começar de novo</button></div>}
  </div>;
}
