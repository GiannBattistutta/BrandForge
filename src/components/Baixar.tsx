"use client";
import { useEffect, useRef, useState } from "react";
import type { LogoSpec } from "@/engine/types";
import { covers, type PackageId, type Tier } from "@/lib/plans";
import { api, download, useMe } from "@/lib/client";
import { ARQUIVOS } from "@/lib/files-list";
import { Pacotes } from "./Precos";

export function Baixar({ spec, id, tier, ensure, onClose }: { spec: LogoSpec; id: string | null; tier: Tier; ensure: () => Promise<string | null>; onClose: () => void }) {
  const me = useMe(), ref = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [dom, setDom] = useState<{ nome: string; status: string }[] | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const job = async (k: string, f: () => Promise<unknown>) => { setBusy(k); setErr(""); try { await f(); } catch (e) { setErr((e as Error).message); } setBusy(""); };
  const file = (f: string, n: string) => job(f, async () => { const pid = await ensure(); if (pid) await download(`/api/projetos/${pid}/arquivos?f=${f}`, n); });
  const buy = (pacote: PackageId) => job(pacote, async () => { const pid = await ensure(); if (pid) location.href = (await api<{ url: string }>(`/api/projetos/${pid}/comprar`, "POST", { pacote })).url; });
  const paid = tier !== "gratis";
  return <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="bx">
    <div className="dlg"><div className="dlg-t"><h2 id="bx">{paid ? "Seus arquivos" : `Baixar ${spec.name}`}</h2><button className="bt mini leve" onClick={() => ref.current?.close()}>Fechar</button></div>
      {err && <p className="erro" role="alert">{err}</p>}
      {paid && <><button className="bt forte toda" disabled={!!busy} onClick={() => file("zip", "logo.zip")}>{busy === "zip" ? "Preparando tudo…" : "Baixar tudo (ZIP)"}</button>
        <ul className="arqs">{ARQUIVOS.filter((f) => covers(tier, f.need)).map((f) => <li key={f.id}><a href="#" role="button" onClick={(e) => { e.preventDefault(); if (!busy) void file(f.id, f.id); }}>{busy === f.id ? "Preparando…" : f.label}</a></li>)}</ul></>}
      {!covers(tier, "kit") && <>{paid && <h3>Precisa de mais?</h3>}<Pacotes tier={tier} onBuy={buy} busy={(busy as PackageId) || null} /></>}
      {!paid && <div className="linha"><button className="bt mini" disabled={!!busy} onClick={() => job("am", () => download("/api/amostra", "amostra.png", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(spec) }))}>{busy === "am" ? "Preparando…" : "Baixar amostra grátis"}</button><span className="suave pequeno">PNG pequeno, para mostrar a alguém antes de decidir.</span></div>}
      <div className="linha">{dom ? <ul>{dom.map((d) => <li key={d.nome}><strong>{d.nome}</strong>: {{ livre: "parece livre", ocupado: "já tem dono", "nao-verificado": "não deu para verificar" }[d.status]}</li>)}</ul> : <button className="bt mini leve" disabled={!!busy} onClick={() => job("dom", async () => setDom((await api<{ dominios: { nome: string; status: string }[] }>(`/api/dominio?nome=${encodeURIComponent(spec.name)}`)).dominios))}>{busy === "dom" ? "Consultando…" : "Ver se o endereço do site está livre"}</button>}</div>
      <p className="suave pequeno">Uso comercial liberado, sem prazo.{me !== null ? "" : " Para comprar, você entra ou cria a conta; o logo continua aqui."}</p>
    </div></dialog>;
}
