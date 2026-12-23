"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/Logo";
import { Passos } from "@/components/Passos";
import { explain } from "@/engine/interview";
import { propose, type Brief } from "@/engine/propose";
import { STYLES } from "@/engine/purposes";
import type { LogoSpec } from "@/engine/types";
import { local } from "@/lib/client";

const same = (a: LogoSpec, b: LogoSpec) => JSON.stringify(a) === JSON.stringify(b);
export default function Propostas() {
  const nav = useRouter();
  const [brief, setBrief] = useState<Brief | null>(null), [ready, setReady] = useState(false), [round, setRound] = useState(0), [favs, setFavs] = useState<LogoSpec[]>([]), [only, setOnly] = useState(false), [why, setWhy] = useState("");
  useEffect(() => {
    const b = local.get("brief"); setBrief(b?.name ? b : null); setRound(local.get("round") ?? 0);
    setFavs((local.get("favs") ?? []).filter((f) => f.name === b?.name));
    const a = local.get("answers"); if (a?.duels?.length && a.name === b?.name) setWhy(explain(a));
    setReady(true);
  }, []);
  const list = useMemo(() => (brief ? Array.from({ length: round + 1 }, (_, r) => propose(brief, 12, r)).flat() : []), [brief, round]);
  if (!ready) return null;
  if (!brief) return <div className="larga cabeca"><div className="vazio-tela"><h1>Falta só o nome</h1><p>Escreva o nome para ver as opções de logo.</p><Link href="/criar" className="bt forte">Criar logo</Link></div></div>;
  const fav = (s: LogoSpec) => { const n = favs.some((f) => same(f, s)) ? favs.filter((f) => !same(f, s)) : [...favs, s].slice(-24); setFavs(n); local.set("favs", n); if (!n.length) setOnly(false); };
  const pick = (s: LogoSpec) => { local.set("draft", s); nav.push("/editor"); };
  const show = only ? favs : list;
  return <div className="larga">
    <div className="cabeca"><Passos n={2} /><h1>Qual você mais gosta?</h1>
      <p className="suave" style={{ maxWidth: "70ch" }}>{why || "Não precisa estar perfeito."} Depois você muda cor, letra e símbolo.</p>
      <div className="linha"><Link href={why ? "/entrevista" : "/criar"} className="bt mini">{why ? "Mudar minhas respostas" : "Mudar nome ou estilo"}</Link>
        {favs.length > 0 && <button className="bt mini" aria-pressed={only} onClick={() => setOnly(!only)}>{only ? "Ver todos" : `Ver só os guardados (${favs.length})`}</button>}</div></div>
    <ul className="grade dois">{show.map((s, i) => { const on = favs.some((f) => same(f, s)); return (
      <li key={`${only}${i}`} className="prop">
        <button className="abrir" aria-label={`Escolher logo ${i + 1}, ${STYLES[s.style].label}`} onClick={() => pick(s)}><span className="quadro" style={{ display: "block", background: s.colors.bg }}><Logo spec={s} decor /></span></button>
        <div className="pe"><button className="bt mini" tabIndex={-1} aria-hidden="true" onClick={() => pick(s)}>Escolher</button>
          <button className="icone" aria-pressed={on} aria-label={on ? "Tirar dos guardados" : "Guardar para comparar"} onClick={() => fav(s)}><svg viewBox="0 0 24 24"><path d={on ? "M12 21C5 15.500 2 12 2 8.200A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 10 2.200C22 12 19 15.500 12 21" : "M12 21C5 15.500 2 12 2 8.200A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 10 2.200C22 12 19 15.500 12 21m0-2.600c5.400-4.300 8-7.300 8-10.200a3.200 3.200 0 0 0-6.300-1L12 10.500 10.300 7.200A3.200 3.200 0 0 0 4 8.200c0 2.900 2.600 5.900 8 10.200"} /></svg></button></div>
      </li>); })}</ul>
    {!only && <p style={{ textAlign: "center", marginTop: "2rem" }}><button className="bt" onClick={() => { setRound(round + 1); local.set("round", round + 1); }}>Ver mais 12 logos</button></p>}
  </div>;
}
