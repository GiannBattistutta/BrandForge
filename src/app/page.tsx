import Link from "next/link";
import { Hero, Usos } from "@/components/Hero";
import { Pacotes } from "@/components/Precos";

export default function Home() {
  return <>
    <Hero />
    <section className="sec"><div className="larga"><h2>Como funciona</h2>
      <ol className="como">
        <li><b aria-hidden="true">1</b><div><h3>Conte para o que é</h3><p>Escreva o nome, ou responda umas perguntas fáceis.</p></div></li>
        <li><b aria-hidden="true">2</b><div><h3>Escolha o que gostou</h3><p>Aparecem 12 logos prontos com o seu nome. Quer mais? É só pedir.</p></div></li>
        <li><b aria-hidden="true">3</b><div><h3>Mude e baixe</h3><p>Troque cor, letra e símbolo com um toque. Você só paga para baixar.</p></div></li>
      </ol></div></section>
    <section className="sec"><div className="larga duas">
      <div className="pilha"><h2>Não sabe o que quer? A gente pergunta.</h2>
        <p>Conte do seu jeito para o que é. A entrevista entende o que você já disse, pergunta só o que falta e mostra desenhos para você comparar, com o seu nome neles.</p>
        <p>Leva uns 2 minutos. Dá para responder “não sei” em tudo.</p>
        <p><Link href="/entrevista" className="bt">Começar a entrevista</Link></p></div>
      <div className="fala" aria-label="Exemplo de conversa">
        <p className="balao">Para o que é o logo? Conte do seu jeito.</p>
        <p className="balao eu">faço brigadeiro em casa, chama Doce Afeto, queria algo delicado</p>
        <p className="balao">Entendi: comida, Doce Afeto, sofisticação. Qual destes dois combina mais?</p>
      </div>
    </div></section>
    <section className="sec"><div className="larga"><h2>Um logo para cada coisa sua</h2><Usos />
      <p style={{ marginTop: "1.25rem" }}><Link href="/logo-para" className="bt">Ver dicas por tipo de logo</Link></p></div></section>
    <section className="sec"><div className="larga duas">
      <div className="pilha"><h2>Seu logo é testado antes de você pagar</h2>
        <p>Um logo bonito na tela pode sumir no cartão, na placa ou na camisa bordada. Aqui a gente mede o seu, com o seu nome e a sua frase.</p>
        <p>Se algo não passa, aparece um botão que arruma.</p></div>
      <ul className="lista provas">{["A menor letra ainda se lê num cartão de visita", "O nome aparece no topo do site, no celular", "A que distância a placa se lê, em metros", "As letras têm tamanho para bordar", "Quem é daltônico também enxerga"].map((t) => <li key={t}>{t}</li>)}</ul>
    </div></section>
    <section className="sec"><div className="larga duas">
      <div className="pilha"><h2>Na dúvida, pergunte para os amigos</h2>
        <p>Guarde até quatro logos e mande um link no WhatsApp. Cada pessoa toca no preferido, sem baixar nada e sem criar conta. Você vê os votos chegando.</p></div>
      <div className="fala" aria-label="Exemplo de mensagem">
        <p className="balao eu">Me ajuda a escolher o logo de Doce Afeto? É só tocar no preferido.</p>
        <p className="balao">Votei no segundo!</p>
      </div>
    </div></section>
    <section className="sec"><div className="larga"><h2>Feito para usar, não só para olhar</h2>
      <div className="fatos">
        <div><h3>A gráfica aceita</h3><p>Os arquivos para imprimir já vêm no pacote mais barato e abrem iguais em qualquer computador.</p></div>
        <div><h3>O preço está aqui</h3><p>Você vê quanto custa antes de começar. Sem assinatura escondida e sem cobrança na renovação de um logo.</p></div>
        <div><h3>Mudou de ideia?</h3><p>Troque cor, letra e símbolo quantas vezes quiser depois de comprar, e baixe de novo sem pagar.</p></div>
      </div></div></section>
    <section className="sec" id="precos"><div className="larga"><h2>Ver é grátis. Você paga só o que levar.</h2><Pacotes />
      <p style={{ marginTop: "1rem" }}>Faz logos para clientes ou tem vários projetos? <Link href="/planos">Veja o plano Pro</Link>.</p></div></section>
  </>;
}
