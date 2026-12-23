"use client";
import { useEffect, useRef, useState } from "react";
import type { LogoSpec } from "@/engine/types";
import { covers, type PackageId, type Tier } from "@/lib/plans";
import { api, download, useMe } from "@/lib/client";
import { ARQUIVOS, GRUPOS } from "@/lib/files-list";
import { Pacotes } from "./Precos";

export function Baixar({ spec, id, tier, ensure, onClose }: { spec: LogoSpec; id: string | null; tier: Tier; ensure: () => Promise<string | null>; onClose: () => void }) {
  const me = useMe(), ref = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  useEffect(() => { ref.current?.showModal(); }, []);
  const job = async (k: string, f: () => Promise<unknown>) => { setBusy(k); setErr(""); try { await f(); } catch (e) { setErr((e as Error).message); } setBusy(""); };
  const file = (f: string, n: string) => job(f, async () => { const pid = await ensure(); if (pid) await download(`/api/projetos/${pid}/arquivos?f=${f}`, n); });
  const buy = (pacote: PackageId) => job(pacote, async () => { const pid = await ensure(); if (pid) location.href = (await api<{ url: string }>(`/api/projetos/${pid}/comprar`, "POST", { pacote })).url; });
  const paid = tier !== "gratis";
  return <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="bx">
    <div className="dlg"><div className="dlg-t"><h2 id="bx">{paid ? "Seus arquivos" : "Baixar seu logo"}</h2><button className="bt mini leve" onClick={() => ref.current?.close()}>Fechar</button></div>
      {err && <p className="erro" role="alert">{err}</p>}
      {paid && <><button className="bt forte toda" disabled={!!busy} onClick={() => file("zip", "logo.zip")}>{busy === "zip" ? "Preparando tudo…" : "Baixar tudo (ZIP)"}</button>
        <p className="suave pequeno so-celular">Está no celular? Baixe um por um: fica mais fácil de achar.</p>
        <div>{GRUPOS.map((g) => { const fs = g.ids.map((x) => ARQUIVOS.find((f) => f.id === x)!).filter((f) => covers(tier, f.need)); return fs.length > 0 && <section key={g.titulo} className="grupo"><h3>{g.titulo}</h3><p className="suave pequeno">{g.dica}</p>
          <ul className="arqs">{fs.map((f) => <li key={f.id}><button type="button" className="arq" disabled={!!busy} onClick={() => file(f.id, f.id)}>{busy === f.id ? "Preparando…" : f.label}</button></li>)}</ul></section>; })}</div></>}
      {!paid && <div className="ajuda"><p><strong>Quer só mostrar para alguém?</strong> A imagem pequena é grátis.</p><button className="bt mini" disabled={!!busy} onClick={() => job("am", () => download("/api/amostra", "amostra.png", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(spec) }))}>{busy === "am" ? "Preparando…" : "Baixar imagem grátis"}</button></div>}
      {!covers(tier, "kit") && <><h3>{paid ? "Precisa de mais?" : "Para usar de verdade, escolha um pacote"}</h3><Pacotes tier={tier} onBuy={buy} busy={(busy as PackageId) || null} /></>}
      <p className="suave pequeno">Você paga uma vez e pode usar no seu negócio para sempre.{me !== null ? "" : " Para comprar, você entra ou cria a conta; o logo continua aqui."}</p>
    </div></dialog>;
}
