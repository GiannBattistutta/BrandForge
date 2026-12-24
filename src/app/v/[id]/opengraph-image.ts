import { FOLHA, folhaDeLogos } from "@/server/folha";
import { verVotacao } from "@/server/votos";

export const size = FOLHA;
export const contentType = "image/png";
export const alt = "Opções de logo para votar";
export default async function Imagem({ params }: { params: Promise<{ id: string }> }) {
  return folhaDeLogos(await verVotacao((await params).id).then((v) => v.opcoes, () => []));
}
