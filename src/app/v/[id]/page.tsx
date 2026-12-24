import type { Metadata } from "next";
import Link from "next/link";
import { descreve } from "@/engine/descreve";
import { toSvg } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { serverKit } from "@/engine/server-kit";
import { Fail } from "@/server/http";
import { verVotacao } from "@/server/votos";
import { Votacao } from "./Votacao";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Qual logo você prefere?", description: "Toque no que mais gostar. Leva um segundo e não precisa de conta.", robots: { index: false, follow: false } };

/** Os logos chegam desenhados do servidor: quem abre pelo WhatsApp não baixa letra nem desenho nenhum. */
export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let v: Awaited<ReturnType<typeof verVotacao>>;
  try { v = await verVotacao(id); }
  catch (e) {
    if (!(e instanceof Fail)) throw e;
    return <div className="larga cabeca"><div className="vazio-tela"><h1>Esta votação terminou</h1><p>O link vale por 30 dias, e quem criou pode apagar antes.</p><Link href="/criar" className="bt forte">Criar um logo</Link></div></div>;
  }
  const opcoes = v.opcoes.map((spec) => ({ spec, svg: toSvg(renderLogo(spec, serverKit(), { pad: 0 }), ' aria-hidden="true"'), fala: descreve(spec) }));
  return <Votacao id={id} opcoes={opcoes} votos={v.votos} ate={v.ate} />;
}
