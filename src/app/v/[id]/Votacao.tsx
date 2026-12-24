"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { LogoSpec } from "@/engine/types";
import { jaVistos, novosEm, vistos, votosEm } from "@/components/VotosNovos";
import { abrirNoEditor, api, ApiError, local } from "@/lib/client";

type Opcao = { spec: LogoSpec; svg: string; fala: string };
const eu = () => { let e = local.get("eleitor"); if (!e) { e = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""); local.set("eleitor", e); } return e; };

export function Votacao({ id, opcoes, votos: inicio, ate }: { id: string; opcoes: Opcao[]; votos: number[]; ate: number }) {
  const nav = useRouter(), [votos, setVotos] = useState(inicio), [meu, setMeu] = useState<number | null>(null), [chave, setChave] = useState<string | null>(null), [pronto, setPronto] = useState(false);
  const [indo, setIndo] = useState(-1), [msg, setMsg] = useState(""), [erro, setErro] = useState(""), [apagar, setApagar] = useState(false), cancela = useRef<HTMLButtonElement>(null);
  useEffect(() => { setMeu(local.get("votos")?.[id] ?? null); setChave(local.get("votacoes")?.[id] ?? null); setPronto(true); }, [id]);
  useEffect(() => { if (apagar) cancela.current?.focus(); }, [apagar]);
  // O aviso flutua perto do dedo, mas não fica cobrindo a página. O erro espera o próximo toque.
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 7000); return () => clearTimeout(t); }, [msg]);
  const nome = opcoes[0].spec.name, dono = !!chave, total = votos.reduce((a, b) => a + b, 0), maior = Math.max(...votos);
  const tenta = async (f: () => Promise<void>) => { setErro(""); setMsg(""); try { await f(); } catch (e) { setErro((e as Error).message); } };
  const votar = (i: number) => tenta(async () => {
    if (indo >= 0) return;
    setIndo(i);
    try { const r = await api<{ votos: number[] }>(`/api/votos/${id}`, "POST", { eleitor: eu(), escolha: i }); setVotos(r.votos); setMeu(i); local.set("votos", { ...local.get("votos"), [id]: i }); setMsg(`Voto no logo ${i + 1} contado. Obrigado! Mudou de ideia? É só tocar em outro.`); }
    finally { setIndo(-1); }
  });
  const link = () => `${location.origin}/v/${id}`;
  const copiar = () => tenta(async () => { try { await navigator.clipboard.writeText(link()); setMsg("Link copiado. Cole onde quiser."); } catch { setErro(`Não deu para copiar. O link é ${link()}`); } });
  // Os votos chegam sozinhos enquanto quem criou está olhando, e na hora em que volta do WhatsApp.
  useEffect(() => {
    if (!dono) return;
    let on = true, t: ReturnType<typeof setTimeout> | undefined, era = Math.max(inicio.reduce((a, b) => a + b, 0), jaVistos(id));
    vistos(id, era);
    const ver = async () => {
      clearTimeout(t);
      if (document.visibilityState === "hidden") return;
      try {
        const r = await api<{ votos: number[] }>(`/api/votos/${id}`), n = r.votos.reduce((a, b) => a + b, 0);
        if (!on) return;
        // Resposta atrasada não apaga voto que já apareceu.
        if (n >= era) { setVotos(r.votos); vistos(id, n); if (n > era) setMsg(`${n - era === 1 ? "Chegou" : "Chegaram"} ${novosEm(n - era)}.`); era = n; }
      } catch (e) { if (!on || (e as ApiError).status === 404) return; } // Sem internet, a próxima volta tenta de novo.
      t = setTimeout(ver, 15_000);
    };
    void ver();
    document.addEventListener("visibilitychange", ver);
    return () => { on = false; clearTimeout(t); document.removeEventListener("visibilitychange", ver); };
  }, [dono, id, inicio]);
  const remover = () => tenta(async () => { await api(`/api/votos/${id}`, "DELETE", { chave }); const { [id]: _, ...resto } = local.get("votacoes") ?? {}; local.set("votacoes", resto); local.set("abertas", (local.get("abertas") ?? []).filter((x) => x.id !== id)); nav.replace("/propostas"); });
  const tocar = (i: number) => { if (!dono) return void votar(i); nav.push(abrirNoEditor(opcoes[i].spec)); };
  const fim = new Date(ate).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });
  // A contagem só aparece para quem criou ou já votou: ver o placar antes puxa o voto para o que está ganhando.
  const placar = pronto && (dono || meu !== null);

  return <div className="larga">
    <div className="cabeca"><h1>{dono ? `Votação: ${nome}` : `Qual logo você prefere para ${nome}?`}</h1>
      <p className="suave">{dono ? "Mande o link para quem você confia. Os votos aparecem aqui sozinhos." : "Toque no que mais gostar. Não precisa de conta."}</p>
      {dono && <div className="linha">
        <a className="bt forte" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`Me ajuda a escolher o logo de ${nome}? É só tocar no preferido: ${link()}`)}`}>Enviar no WhatsApp</a>
        <button className="bt" onClick={copiar}>Copiar link</button></div>}
    </div>
    <ul className="grade dois votos">{opcoes.map((o, i) => <li key={i} className={`prop${meu === i && !dono ? " meu" : ""}`}>
      <button className="abrir" aria-pressed={dono ? undefined : meu === i} aria-disabled={indo >= 0 || undefined} aria-label={dono ? `Escolher logo ${i + 1}: ${o.fala}` : `Votar no logo ${i + 1}: ${o.fala}`} onClick={() => tocar(i)}>
        <span className="quadro" style={{ display: "block", background: o.spec.colors.bg }}><span className="logo" dangerouslySetInnerHTML={{ __html: o.svg }} /></span></button>
      <div className="pe"><span>{placar ? <><strong>{votosEm(votos[i])}</strong>{total > 0 && votos[i] === maior && votos.filter((v) => v === maior).length === 1 ? ", na frente" : ""}</> : `Logo ${i + 1}`}</span>
        <button className="bt mini" tabIndex={-1} aria-hidden="true" onClick={() => tocar(i)}>{dono ? "Escolher" : indo === i ? "Enviando…" : meu === i ? "Seu voto" : "Votar"}</button></div>
    </li>)}</ul>
    {dono ? <div className="pilha" style={{ marginTop: "2rem", justifyItems: "start" }}><p className="suave pequeno">Quem tiver o link vê estes logos até {fim}. Depois tudo é apagado sozinho.</p>
      {apagar ? <div className="aviso" role="group" aria-label="Confirmar"><p>Apagar a votação de {nome}? O link para de abrir e os votos somem.</p><div className="linha" style={{ marginTop: ".5rem" }}><button className="bt mini" ref={cancela} onClick={() => { setApagar(false); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("apagar")?.focus())); }}>Manter votação</button><button className="bt mini" onClick={remover}>Apagar votação</button></div></div>
        : <button id="apagar" className="bt mini leve" onClick={() => setApagar(true)}>Apagar votação</button>}</div>
      : pronto && meu !== null && <div className="ajuda" style={{ marginTop: "2rem" }}><p><strong>Precisa de um logo também?</strong> Escreva o nome e veja 12 opções. É grátis para ver.</p><Link href="/criar" className="bt forte">Criar meu logo</Link></div>}
    <p role="status" className={msg ? "toast" : "sr"}>{msg}</p><p role="alert" className={erro ? "toast falha" : "sr"}>{erro}</p>
  </div>;
}
