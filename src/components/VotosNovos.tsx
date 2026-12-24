"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError, local } from "@/lib/client";

type Novo = { id: string; nome: string; novos: number; total: number };
export const votosEm = (n: number) => (n === 0 ? "Nenhum voto" : n === 1 ? "1 voto" : `${n} votos`);
export const novosEm = (n: number) => (n === 1 ? "1 voto novo" : `${n} votos novos`);
/** Quem criou já viu este tanto de votos: o aviso só volta quando passar disso. Só sobe: o voltar do celular traz a página com a contagem antiga. */
export const jaVistos = (id: string) => local.get("abertas")?.find((x) => x.id === id)?.vistos ?? 0;
export const vistos = (id: string, total: number) => { const xs = local.get("abertas"); if (xs?.some((x) => x.id === id && total > (x.vistos ?? 0))) local.set("abertas", xs.map((x) => (x.id === id ? { ...x, vistos: total } : x))); };

/** Pergunta pelos votos das votações abertas neste aparelho, ou só de uma. Sem votação aberta, não chama o servidor. */
export function useVotosNovos(ligado: boolean, chave: string, so?: string): Novo | null {
  const [novo, setNovo] = useState<Novo | null>(null);
  useEffect(() => {
    setNovo(null);
    if (!ligado) return;
    let on = true;
    const ver = async () => {
      if (document.visibilityState === "hidden") return;
      const abertas = (local.get("abertas") ?? []).filter((x) => x.ate > Date.now() && (!so || x.id === so)).slice(-3).reverse();
      let falhou = false;
      for (const x of abertas) {
        try {
          const { votos } = await api<{ votos: number[] }>(`/api/votos/${x.id}`), total = votos.reduce((a, b) => a + b, 0);
          if (!on) return;
          if (total > (x.vistos ?? 0)) { setNovo({ id: x.id, nome: x.nome, novos: total - (x.vistos ?? 0), total }); return; }
        } catch (e) { if ((e as ApiError).status === 404) local.set("abertas", (local.get("abertas") ?? []).filter((y) => y.id !== x.id)); else falhou = true; }
      }
      if (on && !falhou) setNovo(null); // Sem resposta, o aviso que já estava na tela continua valendo.
    };
    void ver();
    // Quem mandou o link no WhatsApp volta para cá: é nessa hora que o aviso interessa.
    document.addEventListener("visibilitychange", ver); addEventListener("online", ver);
    return () => { on = false; document.removeEventListener("visibilitychange", ver); removeEventListener("online", ver); };
  }, [ligado, chave, so]);
  return novo;
}

/** Aviso preso embaixo da tela: aparece sem empurrar o que a pessoa ia tocar. */
export function VotosNovos() {
  const path = usePathname(), novo = useVotosNovos(["/", "/marcas", "/conta"].includes(path), path), [fechado, setFechado] = useState("");
  const chave = novo ? `${novo.id}${novo.total}` : "", mostra = !!novo && fechado !== chave;
  return <div role="status" className={mostra ? "novos" : "sr"}>{mostra && <><p><strong>{novo.novos === 1 ? "Chegou 1 voto" : `Chegaram ${novo.novos} votos`}</strong> para {novo.nome}.</p>
    <Link href={`/v/${novo.id}`} className="bt mini">Ver votos</Link><button className="bt mini leve" onClick={() => { vistos(novo.id, novo.total); setFechado(chave); document.getElementById("conteudo")?.focus({ preventScroll: true }); }}>Agora não</button></>}</div>;
}
