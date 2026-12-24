"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LogoSpec } from "@/engine/types";
import { somePapel } from "@/engine/teste";
import { covers, type PackageId, type Tier } from "@/lib/plans";
import { api, download, useMe } from "@/lib/client";
import { ARQUIVOS, GRUPOS } from "@/lib/files-list";
import { Pacotes } from "./Precos";
import { useTeste } from "./Teste";

export function Baixar({ spec, id, tier, ensure, aviso, aoTestar, onClose }: { spec: LogoSpec; id: string | null; tier: Tier; ensure: () => Promise<string | null>; aviso?: string; aoTestar: () => void; onClose: () => void }) {
  const me = useMe(), ref = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [feito, setFeito] = useState("");
  const teste = useTeste(spec);
  useEffect(() => { ref.current?.showModal(); }, []);
  const job = async (k: string, f: () => Promise<Awaited<ReturnType<typeof download>> | void>) => { if (busy) return; setBusy(k); setErr(""); setFeito(""); try { const r = await f(); if (r) setFeito({ baixado: "Arquivo pronto. Veja nos downloads do aparelho.", compartilhado: "Pronto.", cancelado: "" }[r]); } catch (e) { setErr((e as Error).message); } setBusy(""); };
  const file = (f: string, n: string) => job(f, async () => { const pid = await ensure(); if (pid) return download(`/api/projetos/${pid}/arquivos?f=${f}`, n); });
  const buy = (pacote: PackageId) => job(pacote, async () => { const pid = await ensure(); if (pid) location.href = (await api<{ url: string }>(`/api/projetos/${pid}/comprar`, "POST", { pacote })).url; });
  const paid = tier !== "gratis";
  return <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="bx">
    <div className="dlg"><div className="dlg-t"><h2 id="bx">{paid ? "Seus arquivos" : "Baixar seu logo"}</h2><button className="bt mini leve" onClick={() => ref.current?.close()}>Fechar</button></div>
      <p role="alert" className={err ? "erro" : "sr"}>{err}</p>
      <p role="status" className={busy || !(feito || aviso) ? "sr" : "aviso"}>{busy ? "Preparando…" : feito || aviso}</p>
      {!paid && teste && teste.passou < teste.lista.length && <p className="pequeno">Seu logo passou em {teste.passou} de {teste.lista.length} testes de uso. <button type="button" className="elo" onClick={aoTestar}>Ver o que melhorar</button></p>}
      {paid && <><button className="bt forte toda" aria-disabled={!!busy || undefined} onClick={() => file("zip", "logo.zip")}>{busy === "zip" ? "Preparando tudo…" : "Baixar tudo (ZIP)"}</button>
        <p className="suave pequeno so-celular">Está no celular? Baixe um por um: fica mais fácil de achar.</p>
        <div>{GRUPOS.map((g) => { const fs = g.ids.map((x) => ARQUIVOS.find((f) => f.id === x)!).filter((f) => covers(tier, f.need) && (!f.frase || !!spec.tagline)); return fs.length > 0 && <section key={g.titulo} className="grupo"><h3>{g.titulo}</h3><p className="suave pequeno">{g.dica}</p>
          <ul className="arqs">{fs.map((f) => <li key={f.id}><button type="button" className="arq" aria-disabled={!!busy || undefined} onClick={() => file(f.id, f.id)}>{busy === f.id ? "Preparando…" : f.label}</button></li>)}</ul></section>; })}</div></>}
      {!paid && <div className="ajuda"><p><strong>Quer só mostrar para alguém?</strong> A imagem pequena é grátis.</p><button className="bt mini" aria-disabled={!!busy || undefined} onClick={() => job("am", () => download("/api/amostra", "amostra.png", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(spec) }))}>{busy === "am" ? "Preparando…" : "Baixar imagem grátis"}</button></div>}
      {somePapel(spec) && <p className="aviso">As letras deste logo são brancas e somem em papel branco. {covers(tier, "identidade") ? "Para imprimir, mande o “Logo para outro fundo (PDF)”." : "O pacote Identidade traz também a versão para fundo claro. No pacote Logo, troque o fundo para claro e baixe de novo, sem pagar outra vez."}</p>}
      {!covers(tier, "kit") && <><h3>{paid ? "Precisa de mais?" : "Para usar de verdade, escolha um pacote"}</h3><Pacotes tier={tier} onBuy={buy} busy={(busy as PackageId) || null} /></>}
      <p className="suave pequeno">Você paga uma vez e pode usar no seu negócio para sempre.{me !== null ? "" : " Para comprar, você entra ou cria a conta; o logo continua aqui."} <Link href="/ajuda">Tirar uma dúvida</Link></p>
    </div></dialog>;
}
