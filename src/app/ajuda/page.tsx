import Link from "next/link";
import { DIAS_PARA_RESPONDER } from "@/lib/devolucao";
import { brl, FREE_PROJECTS, PACKAGES } from "@/lib/plans";
import { contato } from "@/server/avisos";
export const metadata = { title: "Ajuda", description: "Como fazer, baixar e imprimir o seu logo, pagar, pedir devolução e falar com a gente." };
const P = ({ t, children }: { t: string; children: React.ReactNode }) => <details className="dobra pergunta"><summary>{t}</summary><div>{children}</div></details>;
export default function Ajuda() {
  const email = contato();
  return <article className="estreita ajudas">
    <div className="cabeca"><h1>Ajuda</h1><p>Toque na sua dúvida para ver a resposta.</p></div>
    <section><h2>Fazer o logo</h2>
      <P t="Não sei o que eu quero. Por onde começo?"><p>Pela <Link href="/entrevista">entrevista</Link>. São perguntas fáceis, uma de cada vez, e no fim você recebe opções prontas.</p></P>
      <P t="O logo é feito por IA?"><p>O desenho, não. Quando a IA está ligada, ela lê o que você escreve e dá ideias de nome e de frase. Quem monta o logo são regras fixas, com letras e símbolos prontos. Por isso ele sai nítido em qualquer tamanho.</p><p>Sem ela, tudo continua funcionando. O que ela recebe está em <Link href="/privacidade">Privacidade</Link>.</p></P>
      <P t="Quanto custa?"><p>Criar, comparar e testar o logo é grátis, sem precisar de conta. Os arquivos para usar de verdade custam a partir de {brl(PACKAGES.logo.cents)}, uma vez por logo. <Link href="/planos">Ver os preços</Link></p></P>
      <P t="Fiz um logo e ele sumiu. Onde está?"><p>Sem conta, o logo fica só no aparelho e no navegador em que você fez. Abra o BrandForge no mesmo lugar e toque em <Link href="/marcas">Meus logos</Link>.</p><p>Para ver em qualquer aparelho, abra o logo e toque em Guardar. Dá para guardar até {FREE_PROJECTS} de graça.</p></P>
      <P t="Posso mudar o logo depois de comprar?"><p>Pode. Troque cor, letra, símbolo e formato e baixe de novo, sem pagar outra vez. Também dá para corrigir a grafia do nome. Para outro nome, é uma nova compra.</p></P>
    </section>
    <section><h2>Baixar e usar</h2>
      <P t="Baixei no celular e não acho o arquivo"><p>No iPhone, procure em Fotos ou no app Arquivos, na pasta Downloads. No Android, procure no app Arquivos, em Downloads.</p><p>No celular é mais fácil baixar um arquivo por vez do que o ZIP com tudo.</p></P>
      <P t="Qual arquivo eu mando para a gráfica?"><p>O “Logo para gráfica (PDF)”. Se pedirem SVG ou “arquivo em curvas”, mande o “Logo para gráfica (SVG)”. Os dois estão em todos os pacotes.</p><p>Para cartão, adesivo e etiqueta, o Kit completo já traz o arquivo no tamanho certo.</p></P>
      <P t="O logo ficou com um quadrado branco em volta"><p>Você usou o arquivo com fundo. Baixe o “Logo em imagem (PNG)”, que vem sem fundo.</p></P>
      <P t="Perdi os arquivos que comprei"><p>Entre na sua conta, abra o logo em <Link href="/marcas">Meus logos</Link> e baixe de novo. Não precisa pagar outra vez.</p></P>
      <P t="Posso registrar o logo como marca?"><p>O registro é feito no INPI, e nós não cuidamos dele nem garantimos que será aceito. Antes de pedir, faça a <a href="https://busca.inpi.gov.br" target="_blank" rel="noopener">busca de marcas</a>: outra empresa pode já usar o nome ou um desenho parecido.</p></P>
    </section>
    <section><h2>Pagamento</h2>
      <P t="Paguei e os arquivos não liberaram"><p>O Pix pode levar alguns minutos para o banco confirmar. Espere um pouco e abra o logo de novo em <Link href="/marcas">Meus logos</Link>.</p><p>Se passar de uma hora, não pague outra vez.{email ? <> Escreva para <a href={`mailto:${email}`}>{email}</a> com o e-mail da sua conta e o nome do logo.</> : " Fale com a gente pelo contato no fim desta página."}</p></P>
      <P t="Como cancelo o Pro?"><p>Em <Link href="/conta">Conta</Link>, toque em “Cancelar ou trocar cartão”. Você usa até o fim do período que já pagou.</p></P>
    </section>
    <section id="devolucao" className="caixa-ceu"><h2>Desistir da compra</h2>
      <p>Você tem 7 dias para desistir e receber o dinheiro de volta. Não precisa dizer o motivo.</p>
      <ol><li>Abra <Link href="/conta">Conta</Link> e entre, se for preciso.</li><li>Em Compras, toque em “Pedir devolução”.</li><li>Você recebe a confirmação por e-mail, e a resposta em até {DIAS_PARA_RESPONDER} dias.</li></ol>
      <p>O dinheiro volta pelo mesmo meio do pagamento. O pacote sai do logo, e o logo continua salvo.</p>
      {email && <p>Assinou o Pro e quer desistir em até 7 dias? Cancele em Conta e escreva para <a href={`mailto:${email}`}>{email}</a>.</p>}
    </section>
    <section><h2>Conta</h2>
      <P t="Esqueci a senha"><p>Em <Link href="/entrar">Entrar</Link>, toque em “Esqueci a senha”. O link chega no seu e-mail e vale por 1 hora. Se não chegar, olhe a caixa de spam.</p></P>
      <P t="Quero apagar minha conta"><p>Em <Link href="/conta">Conta</Link>, no fim da página. Baixe antes os arquivos que comprou, porque não dá para recuperar depois.</p><p>Quer o dinheiro de uma compra de volta? Peça a devolução e espere a resposta antes de apagar.</p></P>
    </section>
    <section id="contato"><h2>Não achou a sua dúvida?</h2>
      {email ? <><p>Escreva para <strong>{email}</strong>. Se for sobre uma compra, mande também o número do pedido, que está no e-mail da compra.</p><p><a className="bt" href={`mailto:${email}?subject=${encodeURIComponent("Ajuda com o BrandForge")}`}>Escrever e-mail</a></p></>
        : <p>O atendimento por e-mail abre junto com as vendas. O endereço vai aparecer aqui.</p>}
    </section>
  </article>;
}
