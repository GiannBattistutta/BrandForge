"use client";
import { useEffect, useRef } from "react";
import { descreve } from "@/engine/descreve";
import type { LogoSpec } from "@/engine/types";
import { Logo } from "./Logo";

/** Depois de muitos toques, ninguém lembra como o logo era. Lado a lado, a escolha fica fácil. */
export function Comparar({ antes, agora, aoVoltar, onClose }: { antes: LogoSpec; agora: LogoSpec; aoVoltar: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), fecha = () => ref.current?.close();
  useEffect(() => { ref.current?.showModal(); }, []);
  const lados = [["No começo", "Voltar para este", antes, () => { aoVoltar(); fecha(); }], ["Agora", "Ficar com este", agora, fecha]] as const;
  return <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) fecha(); }} aria-labelledby="cp">
    <div className="dlg"><div className="dlg-t"><h2 id="cp">Qual ficou melhor?</h2><button className="bt mini leve" onClick={fecha}>Fechar</button></div>
      <ul className="grade dois lado">{lados.map(([titulo, acao, s, f]) => <li key={titulo}><h3>{titulo}</h3><div className="prop">
        <button className="abrir" aria-label={`${acao}: ${descreve(s)}`} onClick={f}><span className="quadro" style={{ display: "block", background: s.colors.bg }}><Logo spec={s} decor /></span></button>
        <div className="pe"><button className="bt mini" tabIndex={-1} aria-hidden="true" onClick={f}>{acao}</button></div></div></li>)}</ul>
      <p className="suave pequeno">Se voltar e mudar de ideia, é só tocar em Desfazer.</p>
    </div></dialog>;
}
