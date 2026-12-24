import { notFound } from "next/navigation";
import { exemplosDe, tipoDeLogo, TIPOS } from "@/lib/tipos";
import { FOLHA, folhaDeLogos } from "@/server/folha";

export const size = FOLHA;
export const contentType = "image/png";
export const alt = "Exemplos de logo feitos no BrandForge";
export const generateStaticParams = () => TIPOS.map((t) => ({ tipo: t.slug }));
export default async function Imagem({ params }: { params: Promise<{ tipo: string }> }) {
  const t = tipoDeLogo((await params).tipo);
  return t ? folhaDeLogos(exemplosDe(t, 0, 4)) : notFound();
}
