"use client";
export default function E({ reset }: { error: Error; reset: () => void }) { return <div className="larga cabeca"><div className="vazio-tela"><h1>Esta tela travou</h1><p>Seu rascunho continua guardado neste aparelho.</p><button className="bt forte" onClick={reset}>Tentar de novo</button></div></div>; }
