"use client";
import Link from "next/link";
import { useTravou } from "@/components/Travou";
export default function E({ error, reset }: { error: Error; reset: () => void }) {
  useTravou(error);
  return <div className="larga cabeca"><div className="vazio-tela"><h1>Esta tela travou</h1><p>Seu logo continua guardado neste aparelho.</p><div className="linha"><button className="bt forte" onClick={reset}>Tentar de novo</button><Link className="bt" href="/ajuda">Ver a ajuda</Link></div></div></div>;
}
