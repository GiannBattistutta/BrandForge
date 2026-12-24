import Link from "next/link";
import { Pacotes, Pro } from "@/components/Precos";
import { FREE_PROJECTS } from "@/lib/plans";
export const metadata = { title: "Preços" };
export default function Planos() {
  return <div className="larga"><div className="cabeca"><h1>Quanto custa</h1><p className="suave">Criar, comparar e ajustar é grátis, com até {FREE_PROJECTS} logos guardados. Você paga por logo, uma vez só.</p>
    <p><Link href="/criar" className="bt forte">Criar logo</Link></p></div>
    <h2 className="sr">Pacotes</h2><Pacotes /><Pro />
    <section className="sec texto"><h2>Perguntas comuns</h2>
      <h3 style={{ marginTop: "1rem" }}>Posso vender com esse logo?</h3><p>Sim. O uso comercial está liberado e não vence, inclusive se você cancelar o Pro.</p>
      <h3 style={{ marginTop: "1rem" }}>O logo é exclusivo?</h3><p>A combinação de nome, letra, cor e montagem é sua. Os símbolos vêm de um acervo que todo mundo pode usar, então outra marca pode usar um desenho parecido. Para registrar no INPI, faça antes a busca de marcas.</p>
      <h3 style={{ marginTop: "1rem" }}>E se eu comprar o pacote menor e precisar de mais?</h3><p>Você paga só a diferença.</p>
      <h3 style={{ marginTop: "1rem" }}>Posso mudar o nome depois de comprar?</h3><p>Pode corrigir a grafia. Para outro nome, é uma nova compra.</p>
      <h3 style={{ marginTop: "1rem" }}>E se eu me arrepender?</h3><p>Você tem 7 dias para desistir e receber o dinheiro de volta. <Link href="/ajuda#devolucao">Ver como pedir</Link></p></section></div>;
}
