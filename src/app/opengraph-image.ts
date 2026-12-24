import { exemplosDe, tipoDeLogo } from "@/lib/tipos";
import { FOLHA, folhaDeLogos } from "@/server/folha";

export const size = FOLHA;
export const contentType = "image/png";
export const alt = "Quatro logos feitos no BrandForge";
/** Vale para toda página que não tem figura própria. */
export default function Imagem() {
  return folhaDeLogos(["confeitaria", "time-de-futebol", "cafeteria", "aplicativo"].map((s, i) => exemplosDe(tipoDeLogo(s)!, 0, 4)[i]));
}
