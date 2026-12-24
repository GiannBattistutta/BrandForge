import type { Metadata } from "next";
import Link from "next/link";
import { TIPOS } from "@/lib/tipos";
import { daLista } from "@/server/desenhos";

export const metadata: Metadata = { title: "Tipos de logo", description: "Barbearia, confeitaria, time, igreja, canal, casamento: veja exemplos e dicas para o seu tipo de logo e comece pelo nome.", alternates: { canonical: "/logo-para" } };
export default function Tipos() {
  return <div className="larga"><div className="cabeca"><h1>Para o que é o seu logo?</h1><p className="suave" style={{ maxWidth: "62ch" }}>Escolha o mais parecido para ver exemplos e dicas. Os nomes são inventados.</p>
    <div className="linha"><Link href="/criar" className="bt">Não achei o meu: criar do zero</Link></div></div>
    <div className="usos" style={{ marginTop: 0 }}>{TIPOS.map((t, i) => { const d = daLista(t); return <Link key={t.slug} href={`/logo-para/${t.slug}`}>
      <span className="quadro" style={{ background: d.bg }}><span className="logo"><img src={d.src} alt="" loading={i < 6 ? "eager" : "lazy"} /></span></span>
      <span className="txt"><h2 className="menor">{t.nome}</h2></span></Link>; })}</div></div>;
}
