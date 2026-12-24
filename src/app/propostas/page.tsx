"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { Passos } from "@/components/Passos";
import { explain } from "@/engine/interview";
import { lePedido } from "@/engine/pedido";
import { propose, type Brief } from "@/engine/propose";
import { descreve } from "@/engine/descreve";
import { STYLES } from "@/engine/purposes";
import type { LogoSpec } from "@/engine/types";
import { novosEm, useVotosNovos } from "@/components/VotosNovos";
import { abrirNoEditor, api, local, mesmo as same } from "@/lib/client";
import { sameBrand } from "@/lib/plans";

export default function Propostas() {
  const nav = useRouter();
  const [brief, setBrief] = useState<Brief | null>(null), [ready, setReady] = useState(false), [round, setRound] = useState(0), [favs, setFavs] = useState<LogoSpec[]>([]), [only, setOnly] = useState(false), [why, setWhy] = useState(""), [abrindo, setAbrindo] = useState(false), [erro, setErro] = useState(""), [fala, setFala] = useState(""), [outros, setOutros] = useState<LogoSpec[]>([]), [aberta, setAberta] = useState("");
  const titulo = useRef<HTMLHeadingElement>(null), novo = useVotosNovos(!!aberta, aberta, aberta);
  useEffect(() => {
    const b = local.get("brief"); setBrief(b?.name ? b : null); setRound(local.get("round") ?? 0);
    const daqui = (n: string) => !!b?.name && sameBrand(n, b.name), todos = local.get("favs") ?? [];
    setFavs(todos.filter((f) => daqui(f.name))); setOutros(todos.filter((f) => !daqui(f.name)));
    setAberta((local.get("abertas") ?? []).findLast((x) => x.ate > Date.now() && daqui(x.nome))?.id ?? "");
    const a = local.get("answers"); if (a?.duels?.length && a.name === b?.name) setWhy(explain(a));
    setReady(true);
  }, []);
  const faltou = useMemo(() => lePedido(brief?.about ?? "").faltou, [brief]);
  const list = useMemo(() => (brief ? Array.from({ length: round + 1 }, (_, r) => propose(brief, 12, r)).flat() : []), [brief, round]);
  if (!ready) return null;
  const pick = (s: LogoSpec) => nav.push(abrirNoEditor(s));
  // O logo ajustado que saiu do editor pode ter outro nome. Sem este lugar, ele ficaria guardado onde ninguém vê.
  const guardadosDeOutros = outros.length > 0 && <details className="dobra caixa" style={{ marginTop: "2rem" }}><summary id="outros">Guardados de outros nomes ({outros.length})</summary>
    <ul className="grade dois" style={{ marginTop: ".75rem" }}>{outros.map((s, i) => <li key={i} className="prop"><button className="abrir" aria-label={`Abrir ${s.name}: ${descreve(s)}`} onClick={() => pick(s)}><span className="quadro" style={{ display: "block", background: s.colors.bg }}><Logo spec={s} decor /></span></button>
      <div className="pe"><button className="bt mini" tabIndex={-1} aria-hidden="true" onClick={() => pick(s)}>Abrir</button><button className="bt mini leve" aria-label={`Tirar ${s.name} dos guardados`} onClick={() => { const n = outros.filter((x) => x !== s); setOutros(n); local.set("favs", (local.get("favs") ?? []).filter((f) => !same(f, s))); setFala(`${s.name} saiu dos guardados.`); requestAnimationFrame(() => requestAnimationFrame(() => (document.getElementById("outros") ?? titulo.current)?.focus())); }}>Tirar</button></div></li>)}</ul></details>;
  if (!brief) return <div className="larga cabeca"><p className="sr" role="status">{fala}</p><div className="vazio-tela"><h1 ref={titulo} tabIndex={-1} style={{ outline: 0, boxShadow: "none" }}>Falta só o nome</h1><p>Escreva o nome para ver as opções de logo.</p><Link href="/criar" className="bt forte">Criar logo</Link></div>{guardadosDeOutros}</div>;
  const fav = (s: LogoSpec, i: number) => {
    const n = favs.some((f) => same(f, s)) ? favs.filter((f) => !same(f, s)) : [...favs, s].slice(-24); setFavs(n);
    // Os guardados de outros nomes continuam lá, para quando a pessoa voltar a eles.
    local.set("favs", [...(local.get("favs") ?? []).filter((f) => !sameBrand(f.name, brief.name)), ...n]);
    if (!only) return;
    // O cartão tocado sai da lista: o foco vai para o vizinho, ou para o título se não sobrou nenhum.
    setFala(n.length ? "Logo tirado dos guardados." : "Nenhum guardado. Mostrando todos os logos."); if (!n.length) setOnly(false);
    requestAnimationFrame(() => requestAnimationFrame(() => (n.length ? document.getElementById(`fav-${Math.min(i, n.length - 1)}`) : titulo.current)?.focus()));
  };
  // Vão os últimos guardados: são os que a pessoa está comparando agora.
  const votacao = favs.slice(-4);
  const perguntar = async () => {
    if (abrindo) return;
    // Os mesmos logos já estão em votação: volta para ela, com os votos que já chegaram.
    const abertas = (local.get("abertas") ?? []).filter((x) => x.ate > Date.now()), igual = abertas.find((x) => x.logos.length === votacao.length && x.logos.every((l) => votacao.some((v) => same(v, l))));
    if (igual) { nav.push(`/v/${igual.id}`); return; }
    setAbrindo(true); setErro("");
    try { const r = await api<{ id: string; chave: string }>("/api/votos", "POST", { opcoes: votacao }); local.set("votacoes", { ...local.get("votacoes"), [r.id]: r.chave }); local.set("abertas", [...abertas, { id: r.id, nome: brief.name, logos: votacao, ate: Date.now() + 30 * 864e5 }].slice(-10)); nav.push(`/v/${r.id}`); }
    catch (e) { setErro((e as Error).message); setAbrindo(false); }
  };
  const show = only ? favs : list;
  return <div className="larga">
    <div className="cabeca"><Passos n={2} /><h1 ref={titulo} tabIndex={-1} style={{ outline: 0, boxShadow: "none" }}>Qual você mais gosta?</h1><p className="sr" role="status">{fala}</p>
      <p className="suave" style={{ maxWidth: "70ch" }}>{why || "Não precisa estar perfeito."} Depois você muda cor, letra e símbolo.</p>
      {faltou && <p className="aviso">Ainda não temos desenho de {faltou}. Veja as opções com outro símbolo ou com as iniciais.</p>}
      <div className="linha"><Link href={why ? "/entrevista?mudar=1" : "/criar?mudar=1"} className="bt mini">{why ? "Mudar minhas respostas" : "Mudar nome ou estilo"}</Link>{aberta && <Link href={`/v/${aberta}`} className="bt mini">Ver votação{novo?.id === aberta ? ` (${novosEm(novo.novos)})` : ""}</Link>}</div></div>
    <ul className="grade dois">{show.map((s, i) => { const on = favs.some((f) => same(f, s)); return (
      <li key={`${only}${i}`} className="prop">
        <button className="abrir" id={`op-${i}`} aria-label={`Escolher logo ${i + 1}: jeito ${STYLES[s.style].label.toLocaleLowerCase("pt-BR")}, ${descreve(s)}`} onClick={() => pick(s)}><span className="quadro" style={{ display: "block", background: s.colors.bg }}><Logo spec={s} decor /></span></button>
        <div className="pe"><button className="bt mini" tabIndex={-1} aria-hidden="true" onClick={() => pick(s)}>Escolher</button>
          <button className="icone" id={`fav-${i}`} aria-pressed={on} aria-label={`Guardar logo ${i + 1} para comparar`} title={on ? "Tirar dos guardados" : "Guardar para comparar"} onClick={() => fav(s, i)}><svg viewBox="0 0 24 24"><path d={on ? "M12 21C5 15.500 2 12 2 8.200A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 10 2.200C22 12 19 15.500 12 21" : "M12 21C5 15.500 2 12 2 8.200A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 10 2.200C22 12 19 15.500 12 21m0-2.600c5.400-4.300 8-7.300 8-10.200a3.200 3.200 0 0 0-6.300-1L12 10.500 10.300 7.200A3.200 3.200 0 0 0 4 8.200c0 2.900 2.600 5.900 8 10.200"} /></svg></button></div>
      </li>); })}</ul>
    {!only && <p style={{ textAlign: "center", marginTop: "2rem" }}><button className="bt" onClick={() => { const n = list.length; setRound(round + 1); local.set("round", round + 1); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`op-${n}`)?.focus())); }}>Ver mais 12 logos</button></p>}
    {!only && guardadosDeOutros}
    {/* Fica presa embaixo: guardar um logo não pode empurrar a lista debaixo do dedo. */}
    {favs.length > 0 && <section className="guardados" aria-label="Logos guardados">
      <p><strong>{favs.length === 1 ? "1 guardado." : `${favs.length} guardados.`}</strong> {favs.length < 2 ? "Guarde mais um para pedir a opinião dos amigos." : `Na dúvida? Os amigos votam por um link, sem conta${favs.length > 4 ? ". Vão os 4 últimos" : ""}.`}</p>
      <div><button className="bt mini" onClick={() => { setOnly(!only); scrollTo({ top: 0 }); }}>{only ? "Ver todos" : favs.length > 1 ? `Ver os ${favs.length}` : "Ver só ele"}</button>
        {favs.length > 1 && <button className="bt mini" aria-disabled={abrindo || undefined} onClick={perguntar}>{abrindo ? "Criando o link…" : "Perguntar para amigos"}</button>}</div>
      <p role="alert" className={erro ? "erro" : "sr"}>{erro}</p></section>}
  </div>;
}
