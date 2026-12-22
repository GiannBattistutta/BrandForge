import Link from "next/link";
import { Hero, Usos } from "@/components/Hero";
import { Pacotes } from "@/components/Precos";

export default function Home() {
  return <>
    <Hero />
    <section className="sec"><div className="larga duas">
      <div className="pilha"><h2>Não sabe o que quer? A gente pergunta.</h2>
        <p>Conte do seu jeito para o que é. A entrevista entende o que você já disse, pergunta só o que falta e mostra desenhos para você comparar, com o seu nome neles.</p>
        <p>Leva uns 2 minutos. Dá para responder “não sei” em tudo.</p>
        <p><Link href="/entrevista" className="bt forte">Começar a entrevista</Link></p></div>
      <div className="fala" aria-label="Exemplo de conversa">
        <p className="balao">Me conte com suas palavras: para o que é o logo?</p>
        <p className="balao eu">faço brigadeiro em casa, chama Doce Afeto, queria algo delicado</p>
        <p className="balao">Entendi: comida, Doce Afeto, sofisticação. Qual destes dois combina mais?</p>
      </div>
    </div></section>
    <section className="sec"><div className="larga"><h2>Um logo para cada coisa sua</h2><Usos /></div></section>
    <section className="sec"><div className="larga"><h2>Feito para usar, não só para olhar</h2>
      <div className="fatos">
        <div><h3>A gráfica aceita</h3><p>SVG e PDF com as letras em curvas já vêm no pacote mais barato. Abrem iguais em qualquer computador.</p></div>
        <div><h3>O preço está aqui</h3><p>Você vê quanto custa antes de começar. Sem assinatura escondida e sem cobrança na renovação de um logo.</p></div>
        <div><h3>Mudou de ideia?</h3><p>Troque cor, letra e símbolo quantas vezes quiser depois de comprar, e baixe de novo sem pagar.</p></div>
      </div></div></section>
    <section className="sec" id="precos"><div className="larga"><h2>Ver é grátis. Você paga só o que levar.</h2><Pacotes />
      <p style={{ marginTop: "1rem" }}>Faz logos para clientes ou tem vários projetos? <Link href="/planos">Veja o plano Pro</Link>.</p></div></section>
  </>;
}
