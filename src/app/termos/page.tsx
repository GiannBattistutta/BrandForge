import Link from "next/link";
export const metadata = { title: "Termos de uso" };
export default function T() { return <article className="estreita texto" style={{ paddingBlock: "2rem" }}><h1>Termos de uso</h1><p className="aviso">Rascunho. Precisa de revisão jurídica e dos dados da empresa antes da abertura das vendas.</p>
  <h2>O serviço</h2><p>O BrandForge monta logos a partir das suas escolhas. Criar e visualizar é grátis. Os arquivos finais são vendidos por logo ou pela assinatura Pro.</p>
  <h2>Uso do logo</h2><p>Os arquivos comprados podem ser usados comercialmente, sem prazo, mesmo depois do fim de uma assinatura. As letras e parte dos símbolos vêm de acervos com licença aberta. Os outros símbolos foram desenhados por nós, e você pode usar no seu logo do mesmo jeito. Não garantimos exclusividade do desenho nem disponibilidade do nome ou registro no INPI.</p>
  <h2>O que a compra cobre</h2><p>Cada compra vale para um logo, com o nome que estava nele. Você pode mudar cor, letra, símbolo e montagem, corrigir a grafia do nome e baixar de novo.</p>
  <h2>Desistência</h2><p>Você pode desistir da compra em até 7 dias, como prevê o art. 49 do Código de Defesa do Consumidor. Não precisa dizer o motivo: em <Link href="/conta">Conta</Link>, toque em “Pedir devolução”. O passo a passo está em <Link href="/ajuda#devolucao">Ajuda</Link>.</p>
  <h2>Assinatura Pro</h2><p>Renova sozinha a cada período. Cancele quando quiser em Conta; o acesso segue até o fim do período pago.</p>
  <h2>Seu conteúdo</h2><p>Você responde pelo nome e textos que escreve. Não use marcas de outras pessoas nem conteúdo ilegal.</p></article>; }
