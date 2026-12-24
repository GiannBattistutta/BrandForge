"use client";
import { useEffect, useRef, useState } from "react";
import { api, useIA } from "@/lib/client";

/** Ninguém lê e escolhe em meio segundo: um toque logo que elas aparecem era para o que estava ali antes. */
const MEIO_SEGUNDO = 500;
type Props = { tipo: "nome" | "frase"; uso: string; sobre?: string; nome?: string; palavra?: string; /** Muda quando a pessoa pede outras. */ vez?: number; /** As que já estão na tela, para a IA não repetir. */ outras: string[]; escolhida: string; aoEscolher: (t: string) => void };
/** Ideias feitas a partir do que a pessoa contou. Chegam depois, embaixo das que já estão na tela.
 *  Sem IA, ou se ela falhar, não aparece nada: as ideias das regras já estão ali. */
export function IdeiasDaIA({ tipo, uso, sobre = "", nome = "", palavra = "", vez = 0, outras, escolhida, aoEscolher }: Props) {
  const pal = palavra.trim(), chegou = useRef(0), pediu = useRef(false);
  const ia = useIA(), [ideias, setIdeias] = useState<string[]>([]), [pensando, setPensando] = useState(false), ja = useRef<string[]>([]), naTela = useRef(outras);
  useEffect(() => { naTela.current = outras; });
  useEffect(() => {
    if (!ia) return;
    let on = true; setPensando(true); setIdeias([]);
    // Cada pedido custa: espera a pessoa parar de digitar ou de tocar em "Outras ideias".
    const t = setTimeout(async () => {
      pediu.current = true;
      const r = await api<{ ideias: string[] }>("/api/ia/ideias", "POST", { tipo, uso, sobre, nome, palavra: pal, ja: [...naTela.current, ...ja.current.slice(-50)].slice(0, 60) }).catch(() => ({ ideias: [] as string[] }));
      if (!on) return;
      ja.current.push(...r.ideias); chegou.current = Date.now(); setIdeias(r.ideias); setPensando(false);
    }, pediu.current ? 900 : 0);
    return () => { on = false; clearTimeout(t); };
  }, [ia, tipo, uso, sobre, nome, pal, vez]);
  if (!ia) return null;
  return <div className="pilha" style={{ gap: ".5rem" }}>
    <p className="suave pequeno" role="status">{pensando ? "A IA está pensando em mais ideias…" : ideias.length ? "Feitas pela IA para o que você contou:" : ""}</p>
    {ideias.length > 0 && <div className="chips" role="group" aria-label="Ideias da IA">{ideias.map((t) => <button key={t} type="button" className="chip" aria-pressed={escolhida === t} onClick={() => { if (Date.now() - chegou.current > MEIO_SEGUNDO) aoEscolher(t); }}>{t}</button>)}</div>}
  </div>;
}
