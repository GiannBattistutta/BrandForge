import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ComecoTipo } from "@/components/ComecoTipo";
import { brl, PACKAGES } from "@/lib/plans";
import { tipoDeLogo, TIPOS } from "@/lib/tipos";
import { naPratica, osExemplos } from "@/server/desenhos";

type P = { params: Promise<{ tipo: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => TIPOS.map((t) => ({ tipo: t.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = tipoDeLogo((await params).tipo);
  return t ? { title: `Logo para ${t.para}`, description: `${t.abre} Escreva o nome e veja 12 opções grátis. Arquivos a partir de ${brl(PACKAGES.logo.cents)}, pagos uma vez só.`, alternates: { canonical: `/logo-para/${t.slug}` } } : {};
}

/** Os desenhos já estão prontos no servidor: quem chega do Google vê os logos sem baixar letra nenhuma. */
export default async function Pagina({ params }: P) {
  const t = tipoDeLogo((await params).tipo);
  if (!t) notFound();
  const prontos = osExemplos(t).map(({ bg, src, fala }) => ({ bg, src, fala }));
  return <>
    <ComecoTipo para={t.para} purpose={t.purpose} about={t.about} abre={t.abre} exemplo={t.exemplos[0][0]} prontos={prontos} />
    <section className="sec"><div className="larga"><h2>O que funciona em logo para {t.para}</h2>
      <div className="fatos">{t.dicas.map(([titulo, texto]) => <div key={titulo}><h3>{titulo}</h3><p>{texto}</p></div>)}</div></div></section>
    <section className="sec"><div className="larga"><h2>Veja onde ele vai aparecer</h2>
      <p style={{ marginTop: ".75rem", maxWidth: "62ch" }}>Antes de pagar, você vê o seu logo na prática e um teste mede se dá para ler no cartão, no celular e na placa. Este é um exemplo com nome inventado.</p>
      <div className="fatos">{naPratica(t).map((d) => <figure key={d.nome} className="cena"><div className="quadro" style={{ background: d.bg }}><span className="logo"><img src={d.src} alt={d.fala} loading="lazy" /></span></div><figcaption>{d.titulo}</figcaption></figure>)}</div></div></section>
    <section className="sec"><div className="larga duas">
      <div className="pilha"><h2>Quanto custa</h2><p>Criar, mudar e testar é grátis. Os arquivos custam a partir de {brl(PACKAGES.logo.cents)}, uma vez só, e já servem para a gráfica.</p><p><Link href="/planos" className="bt">Ver o que vem em cada pacote</Link></p></div>
      <nav className="pilha" aria-labelledby="outros"><h2 id="outros" className="menor">Outros tipos de logo</h2><ul className="chips">{vizinhos(t.slug).map((o) => <li key={o.slug}><Link className="chip elo-chip" href={`/logo-para/${o.slug}`}>{o.nome}</Link></li>)}<li><Link className="chip elo-chip" href="/logo-para">Ver todos</Link></li></ul></nav>
    </div></section>
  </>;
}
/** Os da mesma família primeiro, depois os seguintes da lista. Assim toda página recebe link de outra. */
function vizinhos(slug: string) {
  const i = TIPOS.findIndex((t) => t.slug === slug), roda = [...TIPOS.slice(i + 1), ...TIPOS.slice(0, i)];
  return [...new Set([...roda.filter((o) => o.purpose === TIPOS[i].purpose), ...roda])].slice(0, 7);
}
